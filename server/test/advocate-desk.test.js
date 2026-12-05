// Reviewer desk: the queue buckets and their counts follow the cases.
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
  paymentMode: { mode: 'cash' },
};
const user = 'desk-test-user-01';
const make = () =>
  fetch(`${s.base}/documents`, { method: 'POST', headers: json, body: JSON.stringify({ userId: user, lang: 'hi', kind: 'loan', fields: FIELDS }) }).then((r) => r.json());

test('queue buckets: open → mine → waiting for citizen / done; counts match; consented stays done', async () => {
  const adv = await s.signIn('DEMO/0001/2026');
  const before = (await adv.get('/queue')).body.counts;
  for (const key of ['open', 'mine', 'waiting', 'done']) assert.equal(typeof before[key], 'number');

  const a = await make();
  const b = await make();
  const c = await make();
  assert.equal((await adv.get('/queue')).body.counts.open - before.open, 3);

  await adv.post(`/items/${a.id}/claim`);
  await adv.post(`/items/${b.id}/claim`);
  await adv.post(`/items/${b.id}/request-changes`, { note: 'Add the pincode.', version: 1 });
  await adv.post(`/items/${c.id}/claim`);
  await adv.post(`/items/${c.id}/approve`, { version: 1 });
  await fetch(`${s.base}/documents/${c.id}/consent?userId=${user}&method=button`, { method: 'POST' });

  const q = (await adv.get('/queue')).body;
  assert.equal(q.counts.open - before.open, 0);
  assert.equal(q.counts.mine - before.mine, 1);
  assert.equal(q.counts.waiting - before.waiting, 1);
  assert.equal(q.counts.done - before.done, 1);
  const done = q.done.find((d) => d.id === c.id);
  assert.equal(done.status, 'consented');
  // Each row carries what the list shows: type, amount, language, waiting time.
  assert.deepEqual([done.type, done.noticeKind, done.amount, done.language], ['notice', 'loan', 50000, 'hi']);
  const mine = q.mine.find((d) => d.id === a.id);
  assert.ok(Date.parse(mine.claimExpiresAt) > Date.now());

  // Another advocate does not see these cases at all.
  const other = await s.signIn('DEMO/0002/2026');
  const oq = (await other.get('/queue')).body;
  assert.ok(![...oq.open, ...oq.mine, ...oq.waiting, ...oq.done].some((d) => [a.id, b.id, c.id].includes(d.id)));
});

test('the queue needs a session', async () => {
  assert.equal((await fetch(`${s.base}/advocate/queue`)).status, 401);
});
