// Gate 3 data boundary: a full interview in the default mode ("Better accuracy" off)
// must not contact any host but Arzi's own. Runs a real Chromium against the built app,
// types every answer (no microphone), previews "What the advocate will see", sends it,
// and fails on any request to another host. A fake Sarvam / Groq server is configured
// (so the app *could* use them) and must receive no calls at all.
// Skipped when Chromium or the built client (client/dist) is missing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-privacy-'));

// Fake outside services: count every call.
let outsideCalls = 0;
const fake = http.createServer((req, res) => {
  outsideCalls++;
  res.writeHead(500, { 'Content-Type': 'application/json' }).end('{"error":"should not be called"}');
});
await new Promise((r) => fake.listen(0, '127.0.0.1', r));
const fakeUrl = `http://127.0.0.1:${fake.address().port}`;
process.env.SARVAM_API_KEY = 'fake-key';
process.env.SARVAM_BASE_URL = fakeUrl;
process.env.GROQ_API_KEY = 'fake-key';
process.env.GROQ_BASE_URL = fakeUrl;

const { REPO_ROOT } = await import('../src/config.js');
const { findChromium } = await import('../src/pdf/render.js');
const chromium = findChromium();
const built = fs.existsSync(path.join(REPO_ROOT, 'client', 'dist', 'index.html'));
let puppeteer = null;
try {
  puppeteer = (await import('puppeteer-core')).default;
} catch {
  /* not installed */
}
const skip = !chromium || !built || !puppeteer ? 'needs Chromium, puppeteer-core and a built client (npm run build)' : false;

// Typed answers, picked by the question on screen.
const ANSWERS_EN = [
  [/is that right|is everything correct|say yes or no/i, 'yes'],
  [/in your own words|describe|your problem|what happened/i, 'My landlord has not returned my security deposit of 25000 rupees after I moved out of the PG.'],
  [/your full name/i, 'Priya Sharma'],
  [/address of the house or PG/i, 'Room 12, Shanti PG, Kothrud, Pune 411038'],
  [/name of your landlord/i, 'Rajesh Gupta'],
  [/landlord.s address/i, '8 Paud Road, Kothrud, Pune 411038'],
  [/how much security deposit/i, '25000'],
  [/date did you move out/i, '15 September 2026'],
  [/supposed to be returned|pending/i, '30 September 2026'],
];
// Kannada (Gate 5): questions in Kannada; the amount uses the keypad and dates the
// date picker (yyyy-mm-dd is set on the <input type="date">).
const ANSWERS_KN = [
  [/ಇದು ಸರಿಯೇ|ಸರಿಯಿದೆಯೇ|ಹೌದು ಅಥವಾ ಇಲ್ಲ/, 'ಹೌದು'],
  [/ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ/, 'ನಾನು ಪಿಜಿ ಖಾಲಿ ಮಾಡಿದೆ ಆದರೆ ಮಾಲೀಕರು ನನ್ನ ಸೆಕ್ಯುರಿಟಿ ಡೆಪಾಸಿಟ್ ಹಿಂದಿರುಗಿಸಿಲ್ಲ'],
  [/ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರೇನು/, 'ಪ್ರಿಯಾ ಶರ್ಮಾ'],
  [/ಮನೆ ಅಥವಾ PG ಯ ಪೂರ್ಣ ವಿಳಾಸ/, 'ರೂಮ್ 12, ಶಾಂತಿ ಪಿಜಿ, ಜಯನಗರ, ಬೆಂಗಳೂರು 560041'],
  [/ಮಾಲೀಕರ ಪೂರ್ಣ ಹೆಸರೇನು/, 'ರಾಜೇಶ್ ಗುಪ್ತಾ'],
  [/ಮಾಲೀಕರ ವಿಳಾಸ ಏನು/, 'ಅದೇ'],
  [/ಡೆಪಾಸಿಟ್ ಕೊಟ್ಟಿದ್ದೀರಿ/, '25000'],
  [/ಖಾಲಿ ಮಾಡಿದಿರಿ/, '2026-09-15'],
  [/ಹಿಂದಿರುಗಬೇಕಿತ್ತು/, '2026-09-30'],
];
const log = (...a) => process.env.DEBUG_E2E && console.error('[e2e]', ...a);

const RUNS = [
  { lang: 'en', answers: ANSWERS_EN, fallback: 'yes', names: [/Priya Sharma/, /Rajesh Gupta/] },
  { lang: 'kn', answers: ANSWERS_KN, fallback: 'ಹೌದು', names: [/ಪ್ರಿಯಾ ಶರ್ಮಾ|Priya/, /ರಾಜೇಶ್ ಗುಪ್ತಾ|Rajesh/, /₹25,000/] },
];

for (const run of RUNS)
test(`default mode (${run.lang}): a whole interview talks only to Arzi itself`, { skip, timeout: 300_000 }, async () => {
  const answerFor = (q) => run.answers.find(([re]) => re.test(q))?.[1] ?? run.fallback;
  outsideCalls = 0;
  const { createApp } = await import('../src/app.js');
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: chromium, headless: true, args: ['--no-sandbox'] });
  const outside = [];
  try {
    const page = await browser.newPage();
    // Headless Chromium has no voices; end every spoken line at once (speed only).
    await page.evaluateOnNewDocument(() => {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.speak = (u) => setTimeout(() => { u.onstart?.(new Event('start')); u.onend?.(new Event('end')); }, 5);
    });
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (!['http:', 'https:', 'ws:', 'wss:'].includes(u.protocol)) return; // data:, blob:
      if (u.hostname !== 'localhost') outside.push(req.url());
    });
    await page.goto(base, { waitUntil: 'networkidle0' });
    await page.evaluate((lang) => {
      localStorage.setItem('arzi.language', lang);
      localStorage.setItem('arzi.walkthroughSeen', '1');
      // No speech in headless Chromium: the interview falls back to typing.
      window.speechSynthesis?.cancel();
    }, run.lang);
    await page.reload({ waitUntil: 'networkidle0' });

    // No Arzi speech service here (like the live link): the first visit asks once in
    // "Before you start" (2026-12-11). "Use without AI" → typing, nothing sent anywhere.
    const decline = await page.waitForSelector('.sheet-consent [data-consent="decline"]', { timeout: 15_000 });
    assert.match(await page.$eval('.sheet-consent', (s) => s.textContent), /Google|Sarvam|Groq/, 'the sheet names the outside services');
    await decline.click();
    await page.waitForSelector('.sheet-consent', { hidden: true, timeout: 5_000 });

    // "Draft a legal notice" → no second "type vs voice" sheet, straight into typing.
    await page.click('.doc-choice-row');
    assert.equal(await page.waitForSelector('[data-choice="private"]', { timeout: 3_000 }).then(() => true).catch(() => false), false, 'no separate speech-choice sheet');
    await page.$('.sheet-mic .btn-primary').then((b) => b?.click()); // mic note, when shown

    // Answer every question by typing until the preview page opens.
    for (let i = 0; i < 40 && !page.url().includes('/draft/'); i++) {
      const box = await page.waitForSelector('#kb-answer', { timeout: 20_000 }).catch(() => null);
      if (!box) {
        log('no box', page.url(), (await page.$eval('main', (m) => m.innerText).catch(() => '')).slice(0, 300));
        const micNote = await page.$('.sheet-mic .btn-primary');
        if (micNote) await micNote.click();
        continue;
      }
      const q = await page.$eval('.question p', (p) => p.textContent).catch(() => '');
      log(i, q, '→', answerFor(q));
      const kind = await box.evaluate((b) => b.type);
      if (kind === 'date') {
        // Date picker: set the value the way a pick does, then press Send.
        await box.evaluate((b, v) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(b, v);
          b.dispatchEvent(new Event('input', { bubbles: true }));
        }, answerFor(q));
        await page.click('.keyboard button[type="submit"]');
      } else {
        await box.click({ clickCount: 3 });
        await page.keyboard.press('Backspace');
        await box.type(answerFor(q));
        if (kind === 'textarea') await page.keyboard.press('Enter');
        else await page.click('.keyboard button[type="submit"]');
      }
      await page.waitForFunction((old) => document.querySelector('.question p')?.textContent !== old || location.pathname.startsWith('/draft/'), { timeout: 20_000 }, q).catch(() => {});
    }
    assert.match(page.url(), /\/draft\//, 'the interview should end on "What the advocate will see"');

    // Nothing has reached the server yet: the draft is on the phone only.
    const before = await fetch(`${base}/api/documents?userId=${await page.evaluate(() => localStorage.getItem('arzi.userId'))}`).then((r) => r.json());
    assert.equal(before.length, 0, 'no document on the server before "Send for review"');

    const preview = await page.$eval('main', (m) => m.innerText);
    for (const re of run.names) assert.match(preview, re);

    await page.click('.send-review-btn');
    await page.waitForFunction(() => location.pathname.startsWith('/documents/'), { timeout: 20_000 });
    const docId = page.url().split('/documents/')[1].replace(/\/$/, '');
    const userId = await page.evaluate(() => localStorage.getItem('arzi.userId'));
    const doc = await fetch(`${base}/api/documents/${docId}?userId=${userId}`).then((r) => r.json());
    // The stored notice is exactly what the preview showed.
    const line = doc.version?.notice?.split('\n').find((l) => run.names[1].test(l));
    assert.ok(line && preview.includes(line.trim()), 'the stored notice is the one previewed');
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(outside, [], `requests to other hosts: ${outside.join(', ')}`);
  assert.equal(outsideCalls, 0, 'the fake Sarvam / Groq server must get no calls');
});

test.after(() => fake.close());
