// Screenshots of the reviewer desk (login, queue, review screen) at 375 px and
// 1280 px. Needs a running server (default http://localhost:3000) and Chrome.
// Seeds a few drafts for a demo user and deletes them afterwards.
//   node scripts/advocate-screens.mjs [outDir] [baseUrl]
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { findChromium } from '../server/src/pdf/render.js';
import { review as reviewAs } from './reviewer.mjs';

const out = process.argv[2] ?? 'screens';
const base = process.argv[3] ?? 'http://localhost:3000';
fs.mkdirSync(out, { recursive: true });
const user = `adv-shots-${Date.now()}`;
const json = { 'Content-Type': 'application/json' };
const api = (p, opts = {}) => fetch(`${base}/api${p}`, opts).then((r) => r.json());

const LOAN = {
  lenderName: { text: 'अमित वर्मा' },
  lenderAddress: { text: 'फ़्लैट 7, ग्रीन पार्क सोसाइटी, बाणेर, पुणे 411045' },
  borrowerName: { text: 'सुरेश पाटिल' },
  borrowerAddress: { text: '22 एमजी रोड, कैंप, पुणे 411001' },
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'date', iso: '2026-08-10', precision: 'day' },
  paymentMode: { mode: 'upi' },
};
const DEPOSIT = {
  tenantName: { text: 'Priya Sharma' },
  tenantAddress: { text: 'Room 12, Shanti PG, Kothrud, Pune 411038' },
  landlordName: { text: 'Rajesh Gupta' },
  landlordAddress: { text: '8 Paud Road, Kothrud, Pune 411038' },
  depositAmount: { amount: 25000 },
  movedOutDate: { iso: '2026-09-15', precision: 'day' },
  dueDate: { kind: 'date', iso: '2026-09-30', precision: 'day' },
};
const make = (body) => api('/documents', { method: 'POST', headers: json, body: JSON.stringify({ userId: user, ...body }) });

const review = await make({
  lang: 'hi',
  kind: 'loan',
  fields: LOAN,
  problem: 'मैंने जून में अपने दोस्त सुरेश को पचास हज़ार रुपये UPI से दिए थे। उसने अगस्त तक लौटाने का वादा किया था, पर अब फ़ोन नहीं उठाता।',
  transcript: [
    { q: 'आपका पूरा नाम क्या है?', a: 'अमित वर्मा' },
    { q: 'आपने कितने रुपये दिए थे?', a: 'पचास हज़ार' },
    { q: 'पैसे कैसे दिए थे?', a: 'यूपीआई से' },
    { q: 'उसने कब तक लौटाने का वादा किया था?', a: 'दस अगस्त तक' },
  ],
});
const changes = await make({ lang: 'en', kind: 'deposit', fields: { ...DEPOSIT, landlordName: { text: 'Meena Joshi' } } });
await reviewAs(base, changes.id, 'request-changes', { note: 'Please add the pincode.' });
const approved = await make({ lang: 'mr', kind: 'deposit', fields: { ...DEPOSIT, depositAmount: { amount: 40000 } } });
await reviewAs(base, approved.id, 'approve');
if (!review?.id) throw new Error(`seeding failed: ${JSON.stringify(review)}`);

const browser = await puppeteer.launch({ executablePath: findChromium(), headless: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shots = [];
for (const width of [375, 1280]) {
  const context = await browser.createBrowserContext(); // fresh cookies: sign in again at each width
  const p = await context.newPage();
  await p.setViewport({ width, height: width < 600 ? 812 : 900, deviceScaleFactor: width < 600 ? 2 : 1, isMobile: width < 600, hasTouch: width < 600 });
  const shot = async (name, full = false) => {
    await wait(500);
    const file = path.join(out, `${width}-${name}.png`);
    await p.screenshot({ path: file, fullPage: full });
    shots.push(file);
  };
  // Sign in with the first demo account (Hindi + English) through the login page.
  await p.goto(`${base}/advocate/login`, { waitUntil: 'networkidle0' });
  await shot('0-login', true);
  await p.evaluate(() => document.querySelector('.demo-account')?.click());
  await p.click('.pin-form button[type=submit]');
  await p.waitForSelector('.adv-tiles');
  await shot('1-queue', true);
  await p.goto(`${base}/advocate/case/${review.id}`, { waitUntil: 'networkidle0' });
  await shot('2-claim');
  await p.evaluate(() => document.querySelector('.claim-card button')?.click());
  await p.waitForSelector('.review-grid');
  await shot('3-review');
  await p.evaluate(() => document.querySelector('.decide')?.scrollIntoView({ block: 'center' }));
  await shot('4-note');
  await context.close();
}
await browser.close();
await fetch(`${base}/api/documents?userId=${user}`, { method: 'DELETE' });
console.log(shots.join('\n'));
