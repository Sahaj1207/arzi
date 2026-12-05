// A claim runs out after CLAIM_TTL seconds (2 s here) while it is the reviewer's turn,
// and the case goes back to the queue. While the citizen fixes details the clock stops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';
import { FIELDS_OK } from './fixtures.js';

const s = setupServer({ CLAIM_TTL: '2' });
const J = { 'Content-Type': 'application/json' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const newDoc = (userId) =>
  fetch(`${s.base}/documents`, { method: 'POST', headers: J, body: JSON.stringify({ userId, lang: 'en', fields: FIELDS_OK }) }).then((r) => r.json());

test('an expired claim returns the case to the queue; the old holder can no longer act on it', async () => {
  const doc = await newDoc('expiry-user-0001');
  const a = await s.signIn('DEMO/0001/2026');
  assert.equal((await a.post(`/items/${doc.id}/claim`)).status, 200);
  assert.ok(!(await a.get('/queue')).body.open.some((i) => i.id === doc.id));
  await wait(3100);
  const q = (await a.get('/queue')).body;
  assert.ok(q.open.some((i) => i.id === doc.id), 'back in the open queue');
  assert.ok(!q.mine.some((i) => i.id === doc.id));
  assert.equal((await a.post(`/items/${doc.id}/approve`, { version: 1 })).status, 403);
  // Anyone eligible may claim it again (here the same advocate).
  assert.equal((await a.post(`/items/${doc.id}/claim`)).status, 200);
  assert.equal((await a.post(`/items/${doc.id}/approve`, { version: 1 })).status, 200);
});

test('the clock stops while the citizen fixes details and restarts when the fix arrives', async () => {
  const doc = await newDoc('expiry-user-0002');
  const a = await s.signIn('DEMO/0001/2026');
  await a.post(`/items/${doc.id}/claim`);
  await a.post(`/items/${doc.id}/request-changes`, { note: 'Check the amount.', version: 1 });
  await wait(3100); // longer than the TTL, but it is the citizen's turn
  assert.ok((await a.get('/queue')).body.waiting.some((i) => i.id === doc.id));
  await fetch(`${s.base}/documents/${doc.id}/revise`, {
    method: 'POST',
    headers: J,
    body: JSON.stringify({ userId: 'expiry-user-0002', fields: { ...FIELDS_OK, depositAmount: { amount: 90000 } } }),
  });
  const q = (await a.get('/queue')).body;
  const mine = q.mine.find((i) => i.id === doc.id);
  assert.ok(mine, 'still with the same advocate after the fix');
  assert.ok(Date.parse(mine.claimExpiresAt) > Date.now(), 'a fresh clock');
  assert.equal((await a.post(`/items/${doc.id}/approve`, { version: 2 })).status, 200);
});
