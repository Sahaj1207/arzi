// Sarvam has a key but no credits (402): "Better accuracy" must work through Groq alone.
// Fake Sarvam and Groq servers; the real .env is never read.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

let sarvamCalls = 0;
let groqCalls = 0;
const sarvam = http.createServer((req, res) => {
  sarvamCalls++;
  req.resume();
  res.writeHead(402, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: { code: 'insufficient_quota_error', message: 'no credits' } }));
});
const groq = http.createServer((req, res) => {
  groqCalls++;
  req.resume();
  req.on('end', () => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ text: 'my deposit was twenty thousand' })));
});
await Promise.all([sarvam, groq].map((x) => new Promise((r) => x.listen(0, '127.0.0.1', r))));
after(() => [sarvam, groq].forEach((x) => x.close()));

const { setupServer } = await import('./helpers.js');
const s = setupServer({
  SARVAM_API_KEY: 'sk_test_sarvam',
  SARVAM_BASE_URL: `http://127.0.0.1:${sarvam.address().port}`,
  GROQ_API_KEY: 'gsk_test_fake',
  GROQ_BASE_URL: `http://127.0.0.1:${groq.address().port}`,
});

test('Sarvam answers 402 → Better accuracy runs on Groq alone, and Sarvam is not asked again', async () => {
  const { transliterate } = await import('../src/providers/sarvam.js');
  await assert.rejects(transliterate('a', 'hi-IN'), (e) => e.kind === 'quota'); // the startup check
  const cfg = await fetch(`${s.base}/config`).then((r) => r.json());
  assert.deepEqual(cfg.speechChain, ['groq']);
  assert.equal(cfg.speech, 'groq');
  assert.equal(cfg.tts, 'browser');
  assert.equal(cfg.mode, 'demo');
  assert.deepEqual(cfg.aiProviders, ['Groq']);

  const before = sarvamCalls;
  const r = await fetch(`${s.base}/ai/stt?userId=nocredit-user-01&lang=en&aiConsent=yes`, {
    method: 'POST',
    headers: { 'Content-Type': 'audio/webm' },
    body: Buffer.from('webm-audio'),
  });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).text, 'my deposit was twenty thousand');
  assert.equal(groqCalls, 1);
  assert.equal(sarvamCalls, before, 'Sarvam is skipped while it has no credits');
});
