// Advocate desk: the summary row counts and the "Approved" filter (includes consented).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';

const s = setupServer();
const json = { 'Content-Type': 'application/json' };
const PIN = { ...json, 'X-Advocate-Pin': '1234' };
const FIELDS = {
  lenderName: { text: 'Amit Verma' },
  lenderAddress: { text: 'Flat 7, Green Park Society, Baner, Pune 411045' },
  borrowerName: { text: 'Suresh Patil' },
  borrowerAddress: { text: '22 MG Road, Camp, Pune 411001' },
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'none' },
  paymentMode: { mode: 'cash' },
};
const user = 'desk-test-user-01';
const make = () =>
  fetch(`${s.base}/documents`, { method: 'POST', headers: json, body: JSON.stringify({ userId: user, lang: 'hi', kind: 'loan', fields: FIELDS }) }).then((r) => r.json());
const adv = (p, opts = {}) => fetch(`${s.base}/advocate${p}`, { headers: PIN, ...opts }).then((r) => r.json());

test('summary counts follow the documents; Approved includes notices the citizen agreed to', async () => {
  const before = await adv('/summary');
  for (const key of ['pending_review', 'changes_requested', 'approved', 'consult']) assert.equal(typeof before[key], 'number');

  const a = await make();
  const b = await make();
  const c = await make();
  await adv(`/documents/${b.id}/request-changes`, { method: 'POST', body: JSON.stringify({ note: 'Add the pincode.' }) });
  await adv(`/documents/${c.id}/approve`, { method: 'POST', body: '{}' });
  await fetch(`${s.base}/documents/${c.id}/consent?userId=${user}&method=button`, { method: 'POST' });

  const after = await adv('/summary');
  assert.equal(after.pending_review - before.pending_review, 1);
  assert.equal(after.changes_requested - before.changes_requested, 1);
  assert.equal(after.approved - before.approved, 1); // consented counts as approved

  const approved = await adv('/documents?status=approved');
  const row = approved.find((d) => d.id === c.id);
  assert.equal(row.status, 'consented');
  assert.ok(!approved.some((d) => d.id === a.id));
  // Each row carries what the list shows: type, amount, language, times.
  assert.equal(row.noticeKind, 'loan');
  assert.equal(row.amount, 50000);
  assert.equal(row.language, 'hi');
  assert.ok(row.updatedAt && row.createdAt);
});

test('the summary needs the PIN', async () => {
  const r = await fetch(`${s.base}/advocate/summary`);
  assert.equal(r.status, 401);
});
