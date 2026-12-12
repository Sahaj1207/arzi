// Phone-size check in a real browser (2026-12-12). Speech synthesis is replaced by a voice
// that never finishes and never reports that it was stopped (the worst phone): one tap on
// Yes / No must still be the answer. Then: "Change a detail" before sending, My documents
// at 360 px, the advocate's script banner, the approved wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setupServer } from './helpers.js';

const s = setupServer();
const { REPO_ROOT } = await import('../src/config.js');
const { findChromium } = await import('../src/pdf/render.js');
const { documentHtml } = await import('../src/pdf/noticeHtml.js');
const chromium = findChromium();
const built = fs.existsSync(path.join(REPO_ROOT, 'client', 'dist', 'index.html'));
let puppeteer = null;
try {
  puppeteer = (await import('puppeteer-core')).default;
} catch {
  /* not installed */
}
const skip = !chromium || !built || !puppeteer ? 'needs Chromium, puppeteer-core and a built client' : false;
const SHOTS = process.env.CHECK_SCREENS; // folder for screenshots (optional)

async function withPage({ lang = 'en', width = 360, stuckVoice = false }, fn) {
  const origin = s.base.replace('/api', '').replace('127.0.0.1', 'localhost');
  const browser = await puppeteer.launch({ executablePath: chromium, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 740 });
    await page.evaluateOnNewDocument((stuck) => {
      const fake = {
        speaking: false,
        pending: false,
        getVoices: () => ['en-IN', 'hi-IN'].map((l) => ({ lang: l, name: l, localService: true })),
        speak(u) {
          if (stuck) this.speaking = true; // speaks for ever
          else setTimeout(() => u.onend?.({}), 2);
        },
        cancel() {}, // no event: as on some Android phones
        pause() {},
        resume() {},
        addEventListener() {},
        removeEventListener() {},
      };
      Object.defineProperty(window, 'speechSynthesis', { value: fake });
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
    }, stuckVoice);
    await page.goto(origin, { waitUntil: 'networkidle0' });
    await page.evaluate((l) => {
      localStorage.setItem('arzi.language', l);
      localStorage.setItem('arzi.walkthroughSeen', '1');
      localStorage.setItem('arzi.aiChoice', 'no');
    }, lang);
    await page.reload({ waitUntil: 'networkidle0' });
    const h = {
      origin,
      question: (text) =>
        page
          .waitForFunction((x) => document.querySelector('.question')?.textContent.includes(x), { timeout: 15_000 }, text)
          .catch(async () => assert.fail(`waited for “${text}”, on screen: ${await page.evaluate(() => document.querySelector('.question, main')?.textContent.slice(0, 300))}`)),
      click: async (sel) => (await page.waitForSelector(sel, { timeout: 15_000 })).evaluate((e) => e.click()),
      type: async (text) => {
        const box = await page.waitForSelector('textarea', { timeout: 15_000 });
        await box.type(text);
        await h.click('form button[type="submit"]');
      },
      // Arzi "stops talking" (mic tap) so that the text box opens.
      skipVoice: () => h.click('.interview .mic:not([disabled])'),
      shot: (name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: !name.startsWith('summary') }),
    };
    await fn(page, h);
  } finally {
    await browser.close();
  }
}

test('one tap answers while Arzi is speaking; the summary too; then "Change a detail" before sending', { skip }, async () => {
  await withPage({ stuckVoice: true }, async (page, h) => {
    const posts = [];
    page.on('request', (r) => r.method() === 'POST' && /\/api\/documents$/.test(r.url()) && posts.push(r.url()));
    const answer = async (question, text) => {
      await h.question(question);
      await h.skipVoice();
      await h.type(text);
    };
    const tap = async (question, key) => {
      await h.question(question);
      assert.ok(await page.$('.question.is-speaking'), `Arzi is still speaking (${question})`);
      await h.click(`.answer-${key}`);
    };
    await h.click('.mic');
    await answer('What happened?', 'My landlord has not returned my security deposit');
    await tap('Is that right?', 'yes');
    await answer('your full name', 'Venkatanarasimharajuvaripeta Subramaniam');
    await tap('Venkatanarasimharajuvaripeta', 'yes');
    await answer('address', '12 MG Road, Kothrud, Pune 411038');
    await answer('landlord', 'Sunrise Paying Guest Accommodation Private Limited');
    await tap('Sunrise Paying Guest', 'yes');
    await answer('address', '4 FC Road, Pune 411004');
    await answer('How much security deposit', '600000');
    await tap('6,00,000', 'yes');
    await tap('large amount', 'no'); // the large-amount check: one tap on No asks again
    await answer('type it again', '400000');
    await tap('4,00,000', 'yes');
    await answer('did you move out', '15 March 2026');
    await tap('15 March 2026', 'yes');
    await answer('supposed to be returned', '1 February 2026');
    await tap('1 February 2026', 'yes');
    await tap('before you moved out', 'no');
    await answer('supposed to be returned', '15 April 2026');
    await tap('15 April 2026', 'yes');
    await h.question('Is everything correct?');
    const buttons = await page.$$eval('.answer-buttons .answer-btn', (b) => b.map((e) => e.getBoundingClientRect().toJSON()));
    assert.equal(buttons.length, 3);
    for (const b of buttons) assert.ok(b.left >= 0 && b.right <= 360 && b.top >= 0 && b.bottom <= 740, 'Yes / No / Change all on screen at 360 px');
    await h.shot('summary-while-speaking');
    await tap('4 FC Road', 'yes'); // the details are still being read

    // The last line ("all set") is only said; the mic tap skips it. Then the preview opens.
    await page.waitForFunction(() => !document.querySelector('.question')?.textContent.includes('Is everything correct?'));
    if (!(await page.$('.send-review'))) await h.skipVoice();
    await page.waitForSelector('.send-review', { timeout: 15_000 });
    assert.match(page.url(), /\/draft\//);
    const amount = () => page.$eval('.send-review .answer-amount', (e) => e.textContent);
    assert.match(await amount(), /₹4,00,000/);
    await h.shot('preview');

    // Tap the amount → asked again → back on this page with a new preview.
    await h.click('[data-field="depositAmount"]');
    await answer('How much security deposit', '30000');
    await tap('30,000', 'yes');
    await tap('Is everything correct?', 'yes');
    await page.waitForSelector('.send-review', { timeout: 15_000 });
    assert.match(await amount(), /₹30,000/);
    assert.match(await page.$eval('.preview-notice', (e) => e.textContent), /₹30,000 \(Rupees Thirty Thousand only\)/);
    // The button asks which detail; "Back" changes nothing.
    await h.click('.change-detail-btn');
    await h.question('Which detail');
    await h.shot('change-a-detail');
    await h.click('.edit-draft > .btn-link');
    await page.waitForSelector('.send-review');
    assert.deepEqual(posts, [], 'nothing is sent before "Send for review"');

    // My documents, the same long names, as a draft and as a sent document.
    const layout = async (selector, name) => {
      await page.goto(`${h.origin}/history`, { waitUntil: 'networkidle0' });
      await page.waitForSelector(selector);
      for (const width of [360, 375]) {
        await page.setViewport({ width, height: 740 });
        const m = await page.$eval(selector, (row) => {
          const box = (q) => row.querySelector(q).getBoundingClientRect().toJSON();
          const names = row.querySelector('.doc-row-names');
          return {
            row: row.getBoundingClientRect().toJSON(),
            amount: box('.doc-row-amount'),
            more: box('.doc-row-more'),
            cut: names.scrollWidth > names.clientWidth,
            text: row.querySelector('.doc-row-amount').textContent,
            page: document.documentElement.scrollWidth,
          };
        });
        assert.equal(m.text, '₹30,000');
        assert.ok(m.cut, 'long names end in an ellipsis');
        assert.ok(m.amount.right <= m.more.left + 0.5, `amount clear of the ⋯ button at ${width}`);
        assert.ok(m.more.right <= m.row.right + 0.5 && m.row.right <= width, `⋯ visible at ${width}`);
        assert.ok(m.page <= width, 'no sideways scrolling');
      }
      await page.setViewport({ width: 360, height: 740 });
      await h.shot(`history-360-${name}`);
    };
    await layout('.draft-list .doc-row', 'draft');
    await h.click('.draft-list .doc-row-main');
    await h.click('.send-review-btn');
    await page.waitForFunction(() => location.pathname.startsWith('/documents/'), { timeout: 15_000 });
    assert.equal(posts.length, 1);
    await layout('.doc-list:not(.draft-list) .doc-row', 'sent');
  });
});

// Side by side (each about 30 s). Another language: SAMPLE_LANG=hi.
test('every "Try a sample case" runs by itself to the read-back', { skip }, async () => {
  const run = (i) =>
    withPage({ lang: process.env.SAMPLE_LANG ?? 'en' }, async (page, h) => {
      const count = await page.$$eval('.sample-actions button', (b) => b.length);
      assert.equal(count, 6); // deposit, loan, owed, name affidavit, EWS, "skip to an approved document"
      await h.click(`.sample-actions button:nth-child(${i})`);
      await page.waitForSelector('.readback .unlock-hint', { timeout: 150_000 }).catch(() => assert.fail(`sample ${i} stopped at ${page.url()}`));
      assert.doesNotMatch(await page.$eval('.readback-points', (e) => e.textContent), /has checked this notice|जाँच लिया है/, 'a sample claims no review');
    });
  await Promise.all([1, 2, 3, 4, 5].map(run));
});

test('Hindi: the footer line and "How it works" are in Hindi only', { skip }, async () => {
  await withPage({ lang: 'hi' }, async (page, h) => {
    assert.equal(await page.$eval('.status-line', (e) => e.textContent.trim()), 'आवाज़: टाइपिंग, कुछ नहीं भेजा जाता');
    assert.doesNotMatch(await page.$eval('.how', (e) => e.textContent), /[A-Za-z]{4,}/);
    await h.shot('home-hi');
  });
});

test('advocate desk: banner and highlighted fields for names in another script; "typed" badge', { skip }, async () => {
  const fields = {
    tenantName: { text: 'रमेश कुमार' },
    tenantAddress: { text: '12 MG Road, Pune 411038' },
    landlordName: { text: 'Suresh Sharma' },
    landlordAddress: { text: '4 एफसी रोड, पुणे 411004' },
    depositAmount: { amount: 20000 },
    movedOutDate: { iso: '2026-03-15', precision: 'day' },
    dueDate: { kind: 'date', iso: '2026-04-15', precision: 'day' },
  };
  const doc = await fetch(`${s.base}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'script-user-0001', lang: 'hi', fields, transcript: [{ q: 'How much?', a: 'twenty thousand rupees', via: 'keyboard' }] }),
  }).then((r) => r.json());
  await withPage({ width: 1100 }, async (page, h) => {
    await page.goto(`${h.origin}/advocate/login`, { waitUntil: 'networkidle0' });
    const signedIn = await page.evaluate(() =>
      fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: 'DEMO/0001/2026', password: 'arzi-demo-0001' }),
      }).then((r) => r.status),
    );
    assert.equal(signedIn, 200);
    await page.goto(`${h.origin}/advocate/case/${doc.id}`, { waitUntil: 'networkidle0' });
    await h.click('.claim-card .btn-primary');
    const banner = await page.waitForSelector('.script-banner', { timeout: 10_000 });
    assert.equal((await banner.evaluate((e) => e.textContent)).trim(), 'Names or addresses are in Devanagari. Write them in English letters before approving.');
    assert.equal((await page.$$('.needs-english')).length, 2);
    assert.match(await page.$eval('.source-a', (e) => e.textContent), /twenty thousand rupees\s+typed/);
    assert.ok(await page.$('.typed-badge[aria-label]'));
    await h.shot('desk-banner');
    // Written in English letters → the banner goes away.
    await page.$eval('.editor-notice', (e) => {
      const text = e.value.replaceAll('रमेश कुमार', 'Ramesh Kumar').replaceAll('4 एफसी रोड, पुणे 411004', '4 FC Road, Pune 411004');
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(e, text);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() => !document.querySelector('.script-banner'));
  });
});

test('approved: summary, read-back text and PDF say "has checked"; one "Consent" heading in English', async () => {
  const before = 'An advocate checks this notice before it is final.';
  const after = 'An advocate has checked this notice.';
  const draft = await s.approvedDocument({ userId: 'checked-user-1', lang: 'en', consent: true });
  assert.ok(draft.version.summary.includes(before), 'before approval: the old line');
  const doc = await fetch(`${s.base}/documents/${draft.id}?userId=checked-user-1`).then((r) => r.json());
  assert.ok(doc.version.summary.includes(after) && !doc.version.summary.includes(before));
  const print = documentHtml(doc, { print: true });
  assert.ok(print.includes(after) && !print.includes(before));
  assert.match(print, /<h2>Consent<\/h2>/);
  assert.doesNotMatch(print, /Consent \/ Consent/);
  assert.match(documentHtml({ ...doc, language: 'hi' }), /<h2>सहमति \/ Consent<\/h2>/);
});
