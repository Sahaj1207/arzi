// Live site: indic-asr as a private hosted service (Hugging Face Space). The shared
// secret and the HF token are sent on every request; a sleeping service is still
// offered (from INDIC_ASR_LANGS) and a slow answer times out so the phone falls back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-hosted-'));
const seen = [];
let mode = 'asleep'; // 'asleep' (no answer) | 'awake'
const asr = http.createServer((req, res) => {
  seen.push({ url: req.url, key: req.headers['x-arzi-key'], auth: req.headers.authorization });
  if (req.headers['x-arzi-key'] !== 'test-secret') return res.writeHead(401).end('{"error":"unauthorised"}');
  req.resume();
  if (mode === 'asleep') return; // never answers
  if (req.url === '/health') return res.end(JSON.stringify({ languages: ['en', 'hi'] }));
  req.on('end', () => res.end(JSON.stringify({ text: 'hello' })));
});
await new Promise((r) => asr.listen(0, '127.0.0.1', r));
Object.assign(process.env, {
  INDIC_ASR_URL: `http://127.0.0.1:${asr.address().port}`,
  INDIC_ASR_KEY: 'test-secret',
  INDIC_ASR_HF_TOKEN: 'hf_test_token',
  INDIC_ASR_LANGS: 'en,hi,kn,mr,te',
  INDIC_ASR_TIMEOUT_MS: '400',
});
const { createApp } = await import('../src/app.js');

test('hosted speech: asleep → still offered, times out quietly (504); awake → key + token sent', async () => {
  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  const post = (p) => fetch(`${base}/api/speech/${p}`, { method: 'POST', headers: { 'Content-Type': 'audio/webm', Origin: base }, body: Buffer.alloc(4000, 1) });
  try {
    const cfg = await fetch(`${base}/api/config`).then((r) => r.json());
    assert.deepEqual(cfg.localSpeech, { languages: ['en', 'hi', 'kn', 'mr', 'te'], waking: true });
    const t0 = Date.now();
    assert.equal((await post('local?lang=hi')).status, 504);
    assert.ok(Date.now() - t0 < 3000, 'gives up quickly');
    assert.equal((await post('warm?lang=kn')).status, 202);

    mode = 'awake';
    const r = await post('local?lang=en');
    assert.equal(r.status, 200);
    assert.equal((await r.json()).text, 'hello');
    const last = seen.filter((x) => x.url.startsWith('/transcribe')).at(-1);
    assert.equal(last.key, 'test-secret');
    assert.equal(last.auth, 'Bearer hf_test_token');
    // The key never reaches the browser.
    assert.ok(!JSON.stringify(cfg).includes('test-secret') && !JSON.stringify(cfg).includes('hf_test'));
  } finally {
    server.close();
    asr.close();
  }
});
