// My documents: deleting one document (the "⋯" menu and Select mode).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';

const s = setupServer();
const json = { 'Content-Type': 'application/json' };
const FIELDS = {
  lenderName: { text: 'Amit Verma' },
  lenderAddress: { text: 'Flat 7, Green Park Society, Baner, Pune 411045' },
  borrowerName: { text: 'Suresh Patil' },
  borrowerAddress: { text: '22 MG Road, Camp, Pune 411001' },
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'none' },
  paymentMode: { mode: 'upi' },
};
const make = (userId) =>
  fetch(`${s.base}/documents`, { method: 'POST', headers: json, body: JSON.stringify({ userId, lang: 'en', kind: 'loan', fields: FIELDS }) }).then((r) => r.json());
const del = (id, userId) => fetch(`${s.base}/documents/${id}?userId=${userId}`, { method: 'DELETE' });
const list = (userId) => fetch(`${s.base}/documents?userId=${userId}`).then((r) => r.json());

test('one document is deleted; the other documents stay', async () => {
  const user = 'delete-one-user-01';
  const a = await make(user);
  const b = await make(user);
  const r = await del(a.id, user);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).deleted.documents, 1);
  const left = await list(user);
  assert.deepEqual(left.map((d) => d.id), [b.id]);
  assert.equal((await fetch(`${s.base}/documents/${a.id}?userId=${user}`)).status, 404);
});

test("someone else's document cannot be deleted, and looks the same as a missing one", async () => {
  const owner = 'delete-one-owner-1';
  const doc = await make(owner);
  assert.equal((await del(doc.id, 'delete-one-other-1')).status, 404);
  assert.equal((await del('no-such-document', owner)).status, 404);
  assert.equal((await del(doc.id, 'x')).status, 400);
  assert.equal((await list(owner)).length, 1);
});
