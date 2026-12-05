// Starts the real app on a free port with a throwaway data folder.
// Call setupServer() at the top of a test file (before any app import).
import { before, after } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FIELDS_OK } from './fixtures.js';

export function setupServer(env = {}) {
  const ctx = { base: null };
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-t-'));
  Object.assign(process.env, { ARZI_IGNORE_DOTENV: '1', DATA_DIR: dataDir, ...env });
  let server;

  before(async () => {
    const { createApp } = await import('../src/app.js');
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    ctx.base = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    server?.close();
    const { closePdfBrowser } = await import('../src/pdf/render.js');
    await closePdfBrowser();
    const { db } = await import('../src/db.js');
    db.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  // A document that the advocate has approved (and optionally consented).
  ctx.approvedDocument = async ({ userId = 'files-user-0001', lang = 'hi', fields = FIELDS_OK, consent = false } = {}) => {
    const json = { 'Content-Type': 'application/json' };
    const doc = await fetch(`${ctx.base}/documents`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ userId, lang, fields }),
    }).then((r) => r.json());
    await ctx.review(doc.id, 'approve');
    if (consent) {
      await fetch(`${ctx.base}/documents/${doc.id}/consent?userId=${userId}&method=voice&transcript=haan`, {
        method: 'POST',
        headers: { 'Content-Type': 'audio/webm' },
        body: Buffer.from('audio'),
      });
    }
    return { ...doc, userId };
  };

  // A signed-in reviewer (demo accounts; see server/src/auth/accounts.js).
  //   const adv = await s.signIn('DEMO/0001/2026');  adv.get('/queue'), adv.post('/items/x/claim')
  // get/post return { status, body } and talk to /api/advocate.
  const sessions = new Map();
  ctx.signIn = async (number = 'DEMO/0001/2026') => {
    if (sessions.has(number)) return sessions.get(number);
    const password = `arzi-demo-${number.split('/')[1]}`;
    const r = await fetch(`${ctx.base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number, password }),
    });
    if (r.status !== 200) throw new Error(`sign-in failed for ${number}: ${r.status}`);
    const cookie = r.headers.get('set-cookie').split(';')[0];
    const call = async (method, path, body) => {
      const res = await fetch(`${ctx.base}/advocate${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: res.status, body: await res.json().catch(() => null) };
    };
    const who = { number, cookie, get: (p) => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
    sessions.set(number, who);
    return who;
  };

  // Claims a case with the first demo account allowed to take it, then approves it or
  // requests changes. Returns { status, body, reviewer } of the decision.
  ctx.review = async (id, action = 'approve', body = {}) => {
    for (const number of ['DEMO/0001/2026', 'DEMO/0002/2026', 'DEMO/0003/2026']) {
      const r = await ctx.signIn(number);
      const c = await r.post(`/items/${id}/claim`);
      if (c.status !== 200) continue;
      const out = await r.post(`/items/${id}/${action}`, { version: c.body.version?.no, ...body });
      return { ...out, reviewer: r };
    }
    throw new Error(`no demo reviewer could claim ${id}`);
  };
  return ctx;
}
