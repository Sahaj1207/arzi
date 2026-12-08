// Finale checks: Origin check (also behind Render's proxy), the 404 allowlist and old
// share links, the sample auto-approval in the audit trail, "waiting for a reviewer",
// and document recovery links (/me/<token>).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';
import { FIELDS_OK } from './fixtures.js';

const s = setupServer();
const J = { 'Content-Type': 'application/json' };
const newDoc = (userId, lang = 'en', headers = {}) =>
  fetch(`${s.base}/documents`, { method: 'POST', headers: { ...J, ...headers }, body: JSON.stringify({ userId, lang, fields: FIELDS_OK }) });
const site = () => s.base.replace(/\/api$/, '');

// ---------- Origin check ----------
test('state-changing requests from another site are refused (403); same site and no-Origin clients pass', async () => {
  assert.equal((await newDoc('origin-user-001', 'en', { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await newDoc('origin-user-001', 'en', { Origin: 'null' })).status, 403);
  assert.equal((await newDoc('origin-user-001', 'en', { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await newDoc('origin-user-001', 'en', { Origin: site() })).status, 201);
  assert.equal((await newDoc('origin-user-001')).status, 201); // curl, tests: no Origin
  // Sign-in is protected too.
  const r = await fetch(`${s.base}/auth/login`, {
    method: 'POST',
    headers: { ...J, Origin: 'https://evil.example' },
    body: JSON.stringify({ number: 'DEMO/0001/2026', password: 'arzi-demo-0001' }),
  });
  assert.equal(r.status, 403);
  // GET is never blocked.
  assert.equal((await fetch(`${s.base}/config`, { headers: { Origin: 'https://evil.example' } })).status, 200);
});

test('behind the proxy the public host comes from X-Forwarded-Host (the live Render site works)', async () => {
  const live = { 'X-Forwarded-Host': 'arzi-2p1d.onrender.com', 'X-Forwarded-Proto': 'https' };
  assert.equal((await newDoc('origin-user-002', 'en', { ...live, Origin: 'https://arzi-2p1d.onrender.com' })).status, 201);
  assert.equal((await newDoc('origin-user-002', 'en', { ...live, Origin: 'https://evil.example' })).status, 403);
  // Without the forwarded host the Render origin does not match this server.
  assert.equal((await newDoc('origin-user-002', 'en', { Origin: 'https://arzi-2p1d.onrender.com' })).status, 403);
});

// ---------- 404 allowlist ----------
test('every app page is served; unknown pages get 404; unknown API paths get JSON 404', async () => {
  const token = 'a'.repeat(43);
  for (const p of ['/', '/history', '/documents/abc-123', '/advocate', '/advocate/login', '/advocate/case/abc-123', '/advocate/abc-123', `/me/${token}`, '/lab/ondevice']) {
    assert.equal((await fetch(site() + p)).status, 200, p);
  }
  for (const p of ['/nope', '/documents', '/documents/a/b', '/advocate/case/a/b', '/me/short', '/wp-login.php', '/lab/other']) {
    assert.equal((await fetch(site() + p)).status, 404, p);
  }
  const api = await fetch(`${s.base}/nope`);
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { error: 'not_found' });
  // The recovery page is kept out of search engines.
  assert.match((await fetch(`${site()}/me/${token}`)).headers.get('x-robots-tag'), /noindex/);
});

test('an old WhatsApp share link and the printable page still work', async () => {
  const doc = await s.approvedDocument({ userId: 'share-user-0001', lang: 'en', consent: true });
  const share = await fetch(`${s.base}/documents/${doc.id}/share?userId=share-user-0001`, { method: 'POST', headers: J }).then((r) => r.json());
  const r = await fetch(site() + share.path);
  assert.equal(r.status, 200);
  const print = await fetch(`${s.base}/documents/${doc.id}/print?userId=share-user-0001`);
  assert.equal(print.status, 200);
});

// ---------- sample auto-approval, waiting for a reviewer ----------
test('a sample is approved by the system account: audited as automatic, never "Reviewed by Advocate"', async () => {
  const doc = await fetch(`${s.base}/demo/sample`, { method: 'POST', headers: J, body: JSON.stringify({ userId: 'sample-user-0001', lang: 'te' }) }).then((r) => r.json());
  assert.equal(doc.status, 'approved');
  assert.equal(doc.autoApproved, true);
  assert.doesNotMatch(doc.version.notice, /Reviewed by Advocate/);
  const { db } = await import('../src/db.js');
  const rows = db.prepare('SELECT a.action, a.actor, r.role FROM audit a JOIN reviewers r ON r.id = a.reviewer_id WHERE a.document_id = ?').all(doc.id);
  assert.deepEqual(rows, [{ action: 'auto_approved', actor: 'Arzi demo (automatic)', role: 'system' }]);
  // The sample line exists in all four languages for the status page.
  const { t } = await import('@arzi/shared');
  for (const l of ['en', 'hi', 'mr', 'te']) assert.ok(t(l, 'sampleAutoApproved') && t(l, 'sampleAutoApproved') !== 'sampleAutoApproved', l);
});

test('with no reviewer for the language, the citizen is told honestly it is waiting for a reviewer', async () => {
  const { db } = await import('../src/db.js');
  const doc = await newDoc('noreviewer-user-1', 'te').then((r) => r.json());
  assert.equal(doc.waitingForReviewer, false); // DEMO/0002 reviews Telugu
  db.prepare("UPDATE reviewers SET languages = 'mr' WHERE number = 'DEMO/0002/2026'").run();
  try {
    const seen = await fetch(`${s.base}/documents/${doc.id}?userId=noreviewer-user-1`).then((r) => r.json());
    assert.equal(seen.waitingForReviewer, true);
  } finally {
    db.prepare("UPDATE reviewers SET languages = 'mr,te' WHERE number = 'DEMO/0002/2026'").run();
  }
});

// ---------- document recovery ----------
const link = (userId) => fetch(`${s.base}/recovery/link`, { method: 'POST', headers: J, body: JSON.stringify({ userId }) });
const restore = (token, userId) => fetch(`${s.base}/recovery/restore`, { method: 'POST', headers: J, body: JSON.stringify({ token, userId }) });
const mine = (userId) => fetch(`${s.base}/documents?userId=${userId}`).then((r) => r.json());

test('recovery link: made only for someone with documents; a long random token, stored only as a hash', async () => {
  assert.equal((await link('nobody-recover-01')).status, 404);
  await newDoc('recover-user-0001');
  const r = await link('recover-user-0001');
  assert.equal(r.status, 201);
  const { token } = await r.json();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  const { db } = await import('../src/db.js');
  const stored = db.prepare('SELECT token_hash FROM recovery_tokens WHERE user_id = ?').all('recover-user-0001');
  assert.equal(stored.length, 1);
  assert.notEqual(stored[0].token_hash, token);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM recovery_tokens').all()).includes(token));
});

test('restore on a fresh browser: the link gives back the same documents', async () => {
  const doc = await newDoc('recover-user-0002').then((r) => r.json());
  const { token } = await link('recover-user-0002').then((r) => r.json());
  const r = await restore(token, 'fresh-browser-0002'); // a new phone with its own empty ID
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-robots-tag'), /noindex/);
  const out = await r.json();
  assert.equal(out.userId, 'recover-user-0002');
  assert.ok((await mine(out.userId)).some((d) => d.id === doc.id));
});

test('restore merges documents already in that browser under one ID', async () => {
  const a = await newDoc('recover-user-0003').then((r) => r.json());
  const b = await newDoc('other-browser-003').then((r) => r.json());
  const { token } = await link('recover-user-0003').then((r) => r.json());
  const out = await restore(token, 'other-browser-003').then((r) => r.json());
  assert.equal(out.merged, 1);
  const ids = (await mine('recover-user-0003')).map((d) => d.id);
  assert.ok(ids.includes(a.id) && ids.includes(b.id));
  assert.deepEqual(await mine('other-browser-003'), []);
});

test('"Make a new link" revokes the old one; bad tokens are refused', async () => {
  await newDoc('recover-user-0004');
  const first = (await link('recover-user-0004').then((r) => r.json())).token;
  const second = (await link('recover-user-0004').then((r) => r.json())).token;
  assert.notEqual(first, second);
  assert.equal((await restore(first, 'x-browser-00004')).status, 404);
  assert.equal((await restore(second, 'x-browser-00004')).status, 200);
  assert.equal((await restore('short', 'x-browser-00004')).status, 400);
  assert.equal((await restore('b'.repeat(43), 'x-browser-00004')).status, 404);
});

test('"Delete my documents" also deletes the documents link', async () => {
  await newDoc('recover-user-0005');
  const { token } = await link('recover-user-0005').then((r) => r.json());
  await fetch(`${s.base}/documents?userId=recover-user-0005`, { method: 'DELETE' });
  assert.equal((await restore(token, 'x-browser-00005')).status, 404);
});

test('the token never appears in the request log', async () => {
  const { redactPath } = await import('../src/app.js');
  const token = 'Zx9_'.repeat(11);
  assert.equal(redactPath(`/me/${token}`), '/me/[redacted]');
  assert.equal(redactPath(`/me/${token}?utm=1`), '/me/[redacted]?utm=1');
  // The log itself (LOG_REQUESTS): open the page and restore, then look at what was printed.
  const { createApp } = await import('../src/app.js');
  process.env.LOG_REQUESTS = '1';
  const lines = [];
  const orig = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  const server = createApp().listen(0);
  try {
    await new Promise((r) => server.once('listening', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    await fetch(`${base}/me/${token}`);
    await fetch(`${base}/api/recovery/restore`, { method: 'POST', headers: J, body: JSON.stringify({ token, userId: 'log-browser-0001' }) });
  } finally {
    server.close();
    console.log = orig;
    delete process.env.LOG_REQUESTS;
  }
  assert.ok(lines.some((l) => l.includes('/me/[redacted]')));
  assert.ok(lines.length >= 2);
  assert.ok(!lines.some((l) => l.includes(token)));
});
