// Gate 5: a Kannada (Beta) notice goes the whole way: saved in Kannada, claimed and
// approved by the demo advocate who reads Kannada, spoken consent, then the PDF
// (English notice + Kannada summary, Noto Sans Kannada embedded) when Chromium exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setupServer } from './helpers.js';

const s = setupServer({ PDF_ENGINE: 'auto' });
const USER = 'citizen-kn-0001';

test('Kannada notice: saved, reviewed by a Kannada-reading advocate, consent, PDF', { timeout: 120_000 }, async () => {
  const { SAMPLE } = await import('../src/demo/sample.js');
  const { findChromium } = await import('../src/pdf/render.js');
  const post = (url, body) =>
    fetch(s.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  const created = await post('/documents', { userId: USER, lang: 'kn', problem: SAMPLE.kn.problem, fields: SAMPLE.kn.fields });
  assert.equal(created.status, 201);
  const doc = await created.json();
  assert.equal(doc.language, 'kn');
  assert.equal(doc.waitingForReviewer, false, 'a demo advocate reads Kannada');
  assert.match(doc.version.summary, /ಲೀಗಲ್ ನೋಟಿಸ್/);
  assert.match(doc.version.notice, /15 days|fifteen/i);

  // Only DEMO/0002 (mr, te, kn) may take it; DEMO/0001 (hi, en) may not.
  const hiEn = await s.signIn('DEMO/0001/2026');
  assert.equal((await hiEn.post(`/items/${doc.id}/claim`)).status, 403);
  const out = await s.review(doc.id, 'approve');
  assert.equal(out.status, 200);
  assert.equal(out.reviewer.number, 'DEMO/0002/2026');

  const consent = await fetch(`${s.base}/documents/${doc.id}/consent?userId=${USER}&method=voice&transcript=${encodeURIComponent('ಹೌದು, ನನಗೆ ಅರ್ಥವಾಯಿತು ಮತ್ತು ನಾನು ಒಪ್ಪುತ್ತೇನೆ')}`, {
    method: 'POST',
    headers: { 'Content-Type': 'audio/webm' },
    body: Buffer.from('audio'),
  });
  assert.equal(consent.status, 201);
  assert.equal((await consent.json()).status, 'consented');

  const pdf = await fetch(`${s.base}/documents/${doc.id}/pdf?userId=${USER}`);
  assert.equal(pdf.status, 200);
  if (!findChromium()) return; // printable page instead: checked by files.test.js
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  const bytes = Buffer.from(await pdf.arrayBuffer());
  if (process.env.KN_PDF_OUT) fs.writeFileSync(process.env.KN_PDF_OUT, bytes);
  // A font that has Kannada letters is embedded (Noto Sans Kannada in Docker; on a
  // developer's Windows machine Chromium may pick Nirmala UI or Tunga instead).
  const fonts = [...bytes.toString('latin1').matchAll(/\/BaseFont \/(?:[A-Z]{6}\+)?([\w-]+)/g)].map((m) => m[1]);
  assert.ok(fonts.some((f) => /Kannada|Nirmala|Tunga/i.test(f)), `fonts: ${fonts.join(', ')}`);
});
