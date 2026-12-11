// "Can I get free legal aid?" (finale, 2026-12-12): information only. Opens from the
// footer, and sits on the consultation (lawyer summary) screen. Real Chromium against the
// built app; skipped when Chromium or client/dist is missing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { t } from '@arzi/shared';

process.env.ARZI_IGNORE_DOTENV = '1';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-aid-'));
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
const skip = !chromium || !built || !puppeteer ? 'needs Chromium, puppeteer-core and a built client' : false;
const GROUPS = ['aidWomen', 'aidChildren', 'aidScSt', 'aidDisability', 'aidWorkers', 'aidVictims', 'aidCustody', 'aidLowIncome'];

test('legal aid strings: en/hi/mr/te/kn have their own text, others English; no eligibility promise', () => {
  for (const l of ['hi', 'mr', 'te', 'kn']) {
    for (const k of ['aidTitle', 'aidIntro', 'aidDecide', 'aidCall', 'aidLink', ...GROUPS]) assert.notEqual(t(l, k), t('en', k), `${l}.${k}`);
    assert.match(t(l, 'aidCall'), /15100/);
    assert.match(t(l, 'aidCall'), /DLSA/);
  }
  assert.equal(t('ta', 'aidTitle'), 'Can I get free legal aid?');
  assert.match(t('en', 'aidDecide'), /decided by the Legal Services Authority, not by Arzi/);
  assert.match(t('en', 'aidIntro'), /Section 12/);
});

test('footer opens the card; the consultation screen shows it', { skip }, async () => {
  const { createApp } = await import('../src/app.js');
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: chromium, headless: true, args: ['--no-sandbox'] });
  try {
    for (const lang of ['en', 'kn']) {
      const page = await browser.newPage();
      await page.setViewport({ width: 375, height: 812 });
      await page.goto(base, { waitUntil: 'networkidle0' });
      await page.evaluate((l) => {
        localStorage.setItem('arzi.language', l);
        localStorage.setItem('arzi.walkthroughSeen', '1');
        localStorage.setItem('arzi.aiChoice', 'no');
      }, lang);
      await page.reload({ waitUntil: 'networkidle0' });
      await (await page.waitForSelector('[data-aid-link]')).click();
      const text = await page.$eval('.sheet-aid', (s) => s.textContent);
      for (const k of ['aidTitle', 'aidDecide', ...GROUPS]) assert.ok(text.includes(t(lang, k)), `${lang}: ${k}`);
      assert.ok(await page.$('.sheet-aid a[href="tel:15100"]'), 'tap to call 15100');
      await page.close();
    }

    // Consultation: a property dispute (lane 2), typed.
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => {
      const synth = window.speechSynthesis;
      if (synth) synth.speak = (u) => setTimeout(() => { u.onstart?.(new Event('start')); u.onend?.(new Event('end')); }, 5);
    });
    await page.goto(base, { waitUntil: 'networkidle0' });
    await page.evaluate(() => {
      localStorage.setItem('arzi.language', 'en');
      localStorage.setItem('arzi.walkthroughSeen', '1');
      localStorage.setItem('arzi.aiChoice', 'no');
    });
    await page.reload({ waitUntil: 'networkidle0' });
    await (await page.waitForSelector('.mic')).click();
    const type = async (s) => {
      const box = await page.waitForSelector('textarea', { timeout: 15_000 });
      await box.type(s);
      await (await page.waitForSelector('form button[type="submit"]')).click();
    };
    await type('My brother has taken my share of our father’s land and will not give it back');
    // "Save a summary for an advocate?" → Yes (button or typed).
    const yes = await page.waitForSelector('.answer-yes, textarea', { timeout: 15_000 });
    if (await yes.evaluate((e) => e.tagName === 'TEXTAREA')) await type('yes');
    else await yes.click();
    await page.waitForSelector('.card.legal-aid', { timeout: 30_000 });
    const card = await page.$eval('.card.legal-aid', (c) => c.textContent);
    assert.match(card, /Can I get free legal aid\?/);
    assert.match(card, /not by Arzi/);
  } finally {
    await browser.close();
    server.close();
  }
});

// Home "Draft an affidavit (for notary)" asks which one (2026-12-12).
test('home: "Draft an affidavit" offers Name correction / EWS income declaration; EWS starts the EWS questions', { skip }, async () => {
  const { familyFor } = await import('@arzi/shared');
  const { createApp } = await import('../src/app.js');
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: chromium, headless: true, args: ['--no-sandbox'] });
  try {
    for (const lang of ['en', 'hi']) {
      const page = await browser.newPage();
      await page.setViewport({ width: 375, height: 812 });
      await page.evaluateOnNewDocument(() => {
        const synth = window.speechSynthesis;
        if (synth) synth.speak = (u) => setTimeout(() => { u.onstart?.(new Event('start')); u.onend?.(new Event('end')); }, 5);
      });
      await page.goto(base, { waitUntil: 'networkidle0' });
      await page.evaluate((l) => {
        localStorage.setItem('arzi.language', l);
        localStorage.setItem('arzi.walkthroughSeen', '1');
        localStorage.setItem('arzi.aiChoice', 'no');
      }, lang);
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await page.$('[data-choice="affidavit:ews"]'), null, 'options hidden until the tap');
      await (await page.waitForSelector('[data-choice="affidavit"]')).click();
      const options = await page.$$eval('.doc-choice-sub-options [data-choice]', (b) => b.map((x) => x.textContent));
      assert.equal(options.length, 2);
      assert.ok(options[0].includes(t(lang, 'choiceAffName')) && options[1].includes(t(lang, 'choiceAffEws')), lang);
      await (await page.waitForSelector('[data-choice="affidavit:ews"]')).click();
      const want = familyFor('ewsAffidavit').fields.find((f) => f.id === 'fullName').question[lang];
      await page.waitForFunction((q) => document.body.innerText.includes(q), { timeout: 20_000 }, want);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
