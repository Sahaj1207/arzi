// Home headline at 375 px in every language: at most 3 lines, no English subtitle.
// Needs a built client and Chromium. Run: node scripts/headline-check.mjs (exit 1 on failure)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-headline-'));
const { createApp } = await import('../server/src/app.js');
const { findChromium } = await import('../server/src/pdf/render.js');
const { ALL_LANGUAGES } = await import('../shared/src/languages.js');
const puppeteer = (await import('puppeteer-core')).default;

const server = createApp().listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://localhost:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: findChromium(), headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(base, { waitUntil: 'networkidle0' });
let bad = 0;
for (const { code } of ALL_LANGUAGES) {
  await page.evaluate((l) => { localStorage.setItem('arzi.language', l); localStorage.setItem('arzi.walkthroughSeen', '1'); localStorage.setItem('arzi.aiChoice', 'no'); }, code);
  await page.reload({ waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 150));
  const r = await page.$eval('h1.tagline', (h) => {
    const cs = getComputedStyle(h);
    return { lines: Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)), size: parseFloat(cs.fontSize), en: !!document.querySelector('.tagline-en') };
  });
  const ok = r.lines <= 3 && !r.en;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${code.padEnd(4)} ${r.lines} lines  ${r.size}px${r.en ? '  (English subtitle!)' : ''}`);
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
