// Arzi's own speech route (/api/speech/local) passes audio to indic-asr in memory and
// answers 503 when no local speech service is running.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-speech-'));
let got = null;
const asr = http.createServer((req, res) => {
  if (req.url === '/health') return res.end(JSON.stringify({ languages: ['en', 'hi', 'kn'] }));
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    got = { url: req.url, bytes: Buffer.concat(chunks).length };
    res.end(JSON.stringify({ text: got.url.endsWith('=kn') ? 'ಬೆಂ\u0ccdಗಳೂರು' : 'mera naam Priya hai' }));
  });
});
await new Promise((r) => asr.listen(0, '127.0.0.1', r));
process.env.INDIC_ASR_URL = `http://127.0.0.1:${asr.address().port}`;
const { createApp } = await import('../src/app.js');
const { CLIENT_ROUTES } = await import('../src/app.js');

test('local speech: config lists languages, audio is passed through, bad input refused', async () => {
  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  try {
    let cfg;
    for (let i = 0; i < 20; i++) {
      cfg = await fetch(`${base}/api/config`).then((r) => r.json());
      if (cfg.localSpeech) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.deepEqual(cfg.localSpeech.languages, ['en', 'hi', 'kn']);
    const post = (q, body) => fetch(`${base}/api/speech/local?${q}`, { method: 'POST', headers: { 'Content-Type': 'audio/webm', Origin: base }, body });
    const r = await post('lang=hi', Buffer.alloc(4000, 1));
    assert.equal(r.status, 200);
    assert.equal((await r.json()).text, 'mera naam Priya hai');
    assert.deepEqual(got, { url: '/transcribe?lang=hi', bytes: 4000 });
    assert.equal((await (await post('lang=kn', Buffer.alloc(4000, 1))).json()).text, 'ಬೆಂಗಳೂರು');
    assert.equal((await post('lang=ta', Buffer.alloc(4000, 1))).status, 400); // not offered
    assert.equal((await post('lang=hi', Buffer.alloc(10))).status, 400); // no audio
    assert.equal((await post('lang=../x', Buffer.alloc(4000))).status, 400);
  } finally {
    server.close();
    asr.close();
  }
});

test('the draft preview page is a known route', () => {
  assert.ok(CLIENT_ROUTES.some((r) => r.test('/draft/0f8c2a4e-1b2c-4d5e-8f90-123456789abc')));
  assert.ok(!CLIENT_ROUTES.some((r) => r.test('/draft/../etc')));
});
