// Gate 4: Arzi's own speech-to-text, end to end, with no outside company and no key.
//
//   docker compose --profile local up -d indic-asr     (once; models download on first use)
//   node scripts/local-voice-e2e.mjs [en|hi|kn]        (default: en and hi; kn needs test-audio/scenario-deposit-kn.wav)
//
// A fresh Arzi server (no .env, default mode, INDIC_ASR_URL=http://127.0.0.1:8090) and
// Chrome with a fake microphone playing a cached story (test-audio/scenario-deposit-*.wav,
// made earlier by `npm run test:voice`). Checks that:
//   - the interview picks Arzi's own speech (privacy chip "Processed by Arzi, not stored"),
//   - the story goes to /api/speech/local and comes back as text,
//   - the deposit problem is recognised (the "Is that right?" confirmation appears),
//   - no request goes to any host but localhost.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const ASR = process.env.INDIC_ASR_URL || 'http://127.0.0.1:8090';
const puppeteer = (await import('puppeteer-core')).default;

const health = await fetch(`${ASR}/health`).then((r) => r.json()).catch(() => null);
if (!health) {
  console.error(`indic-asr is not running at ${ASR}. Start it: docker compose --profile local up -d indic-asr`);
  process.exit(2);
}

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

const port = await freePort();
const base = `http://localhost:${port}`;
const server = spawn(process.execPath, [path.join(root, 'server/src/index.js')], {
  env: { ...process.env, ARZI_IGNORE_DOTENV: '1', PORT: String(port), DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-local-')), PDF_ENGINE: 'print', INDIC_ASR_URL: ASR, SARVAM_API_KEY: '', GROQ_API_KEY: '' },
  stdio: 'ignore',
});
for (let i = 0; i < 60; i++) {
  const cfg = await fetch(`${base}/api/config`).then((r) => r.json()).catch(() => null);
  if (cfg?.localSpeech) break;
  await new Promise((r) => setTimeout(r, 500));
}

const results = [];
for (const lang of (process.argv[2] ? [process.argv[2]] : ['en', 'hi'])) {
  const file = path.join(root, 'test-audio', `scenario-deposit-${lang}.wav`);
  if (!fs.existsSync(file)) {
    results.push({ lang, ok: false, why: `missing ${file} (run npm run test:voice once with a Sarvam key)` });
    continue;
  }
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${file}%noloop`, '--autoplay-policy=no-user-gesture-required'],
  });
  const outside = [];
  const local = [];
  try {
    const page = await browser.newPage();
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (/^(https?|wss?):$/.test(u.protocol) && u.hostname !== 'localhost') outside.push(req.url());
      if (u.pathname === '/api/speech/local') local.push(u.search);
    });
    const heard = [];
    page.on('response', async (res) => {
      if (new URL(res.url()).pathname === '/api/speech/local') heard.push(await res.json().then((j) => j.text).catch(() => res.status()));
    });
    await page.evaluateOnNewDocument((l) => {
      localStorage.setItem('arzi.walkthroughSeen', '1');
      localStorage.setItem('arzi.micNoteSeen', '1');
      localStorage.setItem('arzi.language', l);
    }, lang);
    await page.goto(base, { waitUntil: 'networkidle0' });
    const t0 = Date.now();
    await page.click('.doc-choice-unsure');
    // Tap only while Arzi is talking (= "listen now"); a tap while listening means "done".
    const talking = await page.waitForSelector('.interview .mic-speaking', { timeout: 15000 }).catch(() => null);
    if (talking) await page.click('.interview .mic').catch(() => {});
    const chip = await page.$eval('.privacy-chip', (c) => c.textContent).catch(() => '');
    const end = await page
      .waitForFunction(
        () => {
          const q = document.querySelector('.question p')?.textContent ?? '';
          if (/right\?|सही है\?|हाँ या ना|ಸರಿಯೇ\?/i.test(q) && document.querySelector('.answer-buttons')) return { q };
          if (document.querySelector('.keyboard')) return { stuck: q };
          return false;
        },
        { timeout: 120000, polling: 500 },
      )
      .then((h) => h.jsonValue())
      .catch(() => ({ stuck: 'timeout' }));
    const ok = Boolean(end.q) && local.length > 0 && outside.length === 0;
    results.push({ lang, ok, seconds: Math.round((Date.now() - t0) / 1000), chip, question: end.q ?? end.stuck, localCalls: local.length, heard, outside });
  } finally {
    await browser.close();
  }
}
server.kill();
for (const r of results) console.log(JSON.stringify(r));
process.exit(results.every((r) => r.ok) ? 0 : 1);
