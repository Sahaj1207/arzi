// Screenshots of the My documents list and the document page at 375 px and 1280 px,
// for reviewing UI changes. Needs a running server (default http://localhost:3000)
// and Chrome. Seeds one document in each status for a fresh demo user.
//   node scripts/ux-screens.mjs [outDir] [baseUrl]
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { findChromium } from '../server/src/pdf/render.js';

// The sample cases' fields (not imported from server/src/demo: that opens the database).
const SAMPLE = {
  tenantName: { text: 'Priya Sharma' },
  tenantAddress: { text: 'Room 12, Shanti PG, Kothrud, Pune 411038' },
  landlordName: { text: 'Rajesh Gupta' },
  landlordAddress: { text: '8 Paud Road, Kothrud, Pune 411038' },
  depositAmount: { amount: 25000 },
  movedOutDate: { iso: '2026-09-15', precision: 'day' },
  dueDate: { kind: 'date', iso: '2026-09-30', precision: 'day' },
};
const LOAN_SAMPLE = {
  lenderName: { text: 'Amit Verma' },
  lenderAddress: { text: 'Flat 7, Green Park Society, Baner, Pune 411045' },
  borrowerName: { text: 'Suresh Patil' },
  borrowerAddress: { text: '22 MG Road, Camp, Pune 411001' },
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'date', iso: '2026-08-10', precision: 'day' },
  paymentMode: { mode: 'upi' },
};

const out = process.argv[2] ?? 'screens';
const base = process.argv[3] ?? 'http://localhost:3000';
fs.mkdirSync(out, { recursive: true });
const user = `ux-shots-${Date.now()}`;
const json = { 'Content-Type': 'application/json' };
const PIN = { ...json, 'X-Advocate-Pin': process.env.ADVOCATE_PIN || '1234' };
const api = (p, opts = {}) => fetch(`${base}/api${p}`, opts).then((r) => r.json());

async function make(kind, sample, overrides = {}) {
  const fields = { ...sample, ...overrides };
  return api('/documents', { method: 'POST', headers: json, body: JSON.stringify({ userId: user, lang: 'en', kind, fields }) });
}
const approve = (id) => api(`/advocate/documents/${id}/approve`, { method: 'POST', headers: PIN, body: '{}' });

// Oldest first, so the list (newest first) shows: ready, approved, changes, waiting.
const waiting = await make('deposit', SAMPLE);
const changes = await make('loan', LOAN_SAMPLE, { borrowerName: { text: 'Ravi Kulkarni' }, loanAmount: { amount: 18000 } });
await api(`/advocate/documents/${changes.id}/request-changes`, { method: 'POST', headers: PIN, body: JSON.stringify({ note: 'Please add the full address with the pincode.' }) });
const approved = await make('loan', LOAN_SAMPLE);
await approve(approved.id);
const ready = await make('deposit', SAMPLE, { landlordName: { text: 'Meena Joshi' }, depositAmount: { amount: 45000 } });
await approve(ready.id);
await fetch(`${base}/api/documents/${ready.id}/consent?userId=${user}&method=button`, { method: 'POST' });
const statuses = (await api(`/documents?userId=${user}`)).map((d) => d.status).sort().join(',');
if (statuses !== 'approved,changes_requested,consented,pending_review') throw new Error(`seeding failed: ${statuses}`);

const browser = await puppeteer.launch({ executablePath: findChromium(), headless: true });
const shots = [];
async function page(width, height = width < 600 ? 812 : 900) {
  const p = await browser.newPage();
  await p.setViewport({ width, height, deviceScaleFactor: width < 600 ? 2 : 1, isMobile: width < 600, hasTouch: width < 600 });
  await p.goto(base, { waitUntil: 'networkidle0' });
  await p.evaluate((u) => {
    localStorage.setItem('arzi.userId', u);
    localStorage.setItem('arzi.walkthroughSeen', '1');
    localStorage.setItem('arzi.aiChoice', 'no');
    localStorage.setItem('arzi.language', 'en');
  }, user);
  return p;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function shot(p, name, full = false) {
  await wait(400);
  const file = path.join(out, `${name}.png`);
  await p.screenshot({ path: file, fullPage: full });
  shots.push(file);
}
const go = async (p, url) => {
  await p.goto(base + url, { waitUntil: 'networkidle0' });
  await wait(300);
};
const clickText = (p, sel, text) =>
  p.evaluate(
    (s, tx) => [...document.querySelectorAll(s)].find((el) => el.textContent.trim().startsWith(tx))?.click(),
    sel,
    text,
  );

for (const width of [375, 1280]) {
  const tag = width;
  const p = await page(width);
  await go(p, '/history');
  await shot(p, `${tag}-1-documents`, true);
  await clickText(p, '.segmented button', 'Needs action');
  await shot(p, `${tag}-2-filter-needs-action`);
  await clickText(p, '.segmented button', 'All');
  // "⋯" on the approved (not yet agreed) document: Download and Share locked.
  await p.evaluate(() => document.querySelectorAll('.doc-row-more')[1].click());
  await shot(p, `${tag}-3-menu-locked`);
  await p.keyboard.press('Escape');
  await p.evaluate(() => document.querySelectorAll('.doc-row-more')[0].click());
  await shot(p, `${tag}-4-menu-ready`);
  await p.keyboard.press('Escape');
  // Select mode with two picked, then the confirmation, then the Undo toast.
  await clickText(p, '.head-action', 'Select');
  await p.evaluate(() => [...document.querySelectorAll('.doc-check')].slice(2, 4).forEach((c) => c.click()));
  await shot(p, `${tag}-5-select`);
  await clickText(p, '.select-bar button', 'Delete');
  await shot(p, `${tag}-6-confirm`);
  await clickText(p, '.sheet .btn-danger', 'Delete');
  await shot(p, `${tag}-7-undo-toast`);
  await clickText(p, '.toast-action', 'Undo');
  await wait(300);

  for (const [name, doc] of [['waiting', waiting], ['changes', changes], ['approved', approved], ['ready', ready]]) {
    await go(p, `/documents/${doc.id}`);
    await shot(p, `${tag}-doc-${name}`);
  }
  await p.close();
}

// The empty state, for a user with no documents.
const empty = await page(375);
await empty.evaluate(() => localStorage.setItem('arzi.userId', 'ux-shots-empty-user'));
await go(empty, '/history');
await shot(empty, '375-0-empty');

await browser.close();
// Leave nothing behind.
await fetch(`${base}/api/documents?userId=${user}`, { method: 'DELETE' });
console.log(shots.join('\n'));
