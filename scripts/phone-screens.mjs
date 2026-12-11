// Phone-sized screenshots (375×812) of the finale screens, into docs/screens/ (or the
// folder given). Starts the app in-process with a throwaway database and no keys.
// Needs a built client (npm run build) and Chromium. Run: node scripts/phone-screens.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-screens-'));
const { REPO_ROOT } = await import('../server/src/config.js');
const { createApp } = await import('../server/src/app.js');
const { findChromium } = await import('../server/src/pdf/render.js');
const puppeteer = (await import('puppeteer-core')).default;

const out = path.resolve(process.argv[2] ?? path.join(REPO_ROOT, 'docs', 'screens'));
fs.mkdirSync(out, { recursive: true });
const server = createApp().listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://localhost:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: findChromium(), headless: true, args: ['--no-sandbox'] });
const shot = async (page, name) => {
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log(`${name}.png`);
};
async function newPage(lang, { consent = 'no' } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => {
    const synth = window.speechSynthesis;
    if (synth) synth.speak = (u) => setTimeout(() => { u.onstart?.(new Event('start')); u.onend?.(new Event('end')); }, 5);
  });
  await page.goto(base, { waitUntil: 'networkidle0' });
  if (lang) {
    await page.evaluate((l, c) => { localStorage.setItem('arzi.language', l); localStorage.setItem('arzi.walkthroughSeen', '1'); if (c) localStorage.setItem('arzi.aiChoice', c); }, lang, consent);
    await page.reload({ waitUntil: 'networkidle0' });
  }
  return page;
}
const question = (page) => page.$eval('.question p', (p) => p.textContent).catch(() => '');

try {
  // 1. Language picker (first visit).
  let page = await newPage(null);
  await page.waitForSelector('.lang-list');
  await shot(page, '01-language-picker');
  await page.close();

  // 1b. "Before you start" (no Arzi speech service, like the live link).
  page = await newPage('en', { consent: null });
  await page.waitForSelector('.sheet-consent [data-consent="decline"]');
  await shot(page, '01b-before-you-start');
  await page.close();

  // 2. Home in a Beta language without its own interview (Tamil).
  page = await newPage('ta');
  await shot(page, '02-home-beta-tamil');
  await page.close();

  // 3–6. Kannada interview: privacy chip, keypad, date picker, "What the advocate will see".
  page = await newPage('kn');
  await page.click('.doc-choice-row');
  const priv = await page.waitForSelector('[data-choice="private"]', { timeout: 15_000 }).catch(() => null);
  if (priv) await priv.click();
  const answers = [
    [/ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ/, 'ನಾನು ಪಿಜಿ ಖಾಲಿ ಮಾಡಿದೆ ಆದರೆ ಮಾಲೀಕರು ನನ್ನ ಸೆಕ್ಯುರಿಟಿ ಡೆಪಾಸಿಟ್ ಹಿಂದಿರುಗಿಸಿಲ್ಲ'],
    [/ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರೇನು/, 'ಪ್ರಿಯಾ ಶರ್ಮಾ'],
    [/ಮನೆ ಅಥವಾ PG ಯ ಪೂರ್ಣ ವಿಳಾಸ/, 'ರೂಮ್ 12, ಶಾಂತಿ ಪಿಜಿ, ಜಯನಗರ, ಬೆಂಗಳೂರು 560041'],
    [/ಮಾಲೀಕರ ಪೂರ್ಣ ಹೆಸರೇನು/, 'ರಾಜೇಶ್ ಗುಪ್ತಾ'],
    [/ಮಾಲೀಕರ ವಿಳಾಸ ಏನು/, 'ಅದೇ'],
    [/ಡೆಪಾಸಿಟ್ ಕೊಟ್ಟಿದ್ದೀರಿ/, '25000'],
    [/ಖಾಲಿ ಮಾಡಿದಿರಿ/, '2026-09-15'],
    [/ಹಿಂದಿರುಗಬೇಕಿತ್ತು/, '2026-09-30'],
  ];
  const done = new Set();
  for (let i = 0; i < 40 && !page.url().includes('/draft/'); i++) {
    const box = await page.waitForSelector('#kb-answer', { timeout: 20_000 }).catch(() => null);
    if (!box) continue;
    const q = await question(page);
    const answer = answers.find(([re]) => re.test(q))?.[1] ?? 'ಹೌದು';
    const kind = await box.evaluate((b) => b.type);
    if (i === 0) await shot(page, '03-privacy-chip-kannada');
    if (kind === 'date') {
      await box.evaluate((b, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(b, v);
        b.dispatchEvent(new Event('input', { bubbles: true }));
      }, answer);
      if (!done.has('date')) { done.add('date'); await shot(page, '05-date-picker-kannada'); }
      await page.click('.keyboard button[type="submit"]');
    } else {
      await box.click({ clickCount: 3 });
      await page.keyboard.press('Backspace');
      await box.type(answer);
      if (kind === 'textarea') await page.keyboard.press('Enter');
      else {
        if (!done.has('amount')) { done.add('amount'); await shot(page, '04-keypad-kannada'); }
        await page.click('.keyboard button[type="submit"]');
      }
    }
    await page.waitForFunction((old) => document.querySelector('.question p')?.textContent !== old || location.pathname.startsWith('/draft/'), { timeout: 20_000 }, q).catch(() => {});
  }
  await page.waitForSelector('.send-review-btn', { timeout: 20_000 });
  await shot(page, '06-what-the-advocate-will-see');
  await page.close();

  // 7. Kannada read-back (sample, approved automatically).
  page = await newPage('kn');
  const userId = await page.evaluate(() => localStorage.getItem('arzi.userId'));
  const r = await page.evaluate(async (u) => (await fetch('/api/demo/sample', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: u, lang: 'kn', kind: 'deposit' }) })).json(), userId);
  await page.goto(`${base}/documents/${r.id}`, { waitUntil: 'networkidle0' });
  const listen = await page.$('.btn-primary.btn-big, .listen-btn');
  if (listen) await listen.click();
  await new Promise((res) => setTimeout(res, 1500));
  await shot(page, '07-readback-kannada');
} finally {
  await browser.close();
  server.close();
}
