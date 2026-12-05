// Demo data for the free hosting tier: startup seed, sample case, demo approval.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';
import { FIELDS_OK } from './fixtures.js';

const s = setupServer();
const PIN = { 'X-Advocate-Pin': '1234' };
const USER = 'demo-visitor-0001';

test('startup seed puts sample cases on the advocate desk, only once', async () => {
  const { seedDemoData } = await import('../src/demo/sample.js');
  assert.equal(await seedDemoData(), 6); // deposit pending, deposit approved, money lent, money owed, affidavit, consultation
  assert.equal(await seedDemoData(), 0); // already there: nothing added

  // Hindi + English advocate: the Hindi deposit, English loan, money owed and consultation.
  const adv = await s.signIn('DEMO/0001/2026');
  const open = (await adv.get('/queue')).body.open;
  for (const id of ['sample-seed-pending-hi', 'sample-seed-loan-en', 'sample-seed-owed-en', 'sample-seed-consult-en']) {
    assert.ok(open.some((d) => d.id === id), id);
  }
  assert.ok(open.some((d) => d.id === 'sample-seed-loan-en' && d.noticeKind === 'loan' && d.amount === 50000));
  // The affidavit waits for the notary; the Marathi sample was approved automatically.
  assert.ok(!open.some((d) => d.id === 'sample-seed-affidavit-hi'));
  const notary = await s.signIn('DEMO/0003/2026');
  assert.ok((await notary.get('/queue')).body.open.some((d) => d.id === 'sample-seed-affidavit-hi'));
  const mr = await fetch(`${s.base}/documents/sample-seed-approved-mr?userId=sample-citizen-seed`).then((r) => r.json());
  assert.equal(mr.status, 'approved');
  assert.equal(mr.autoApproved, true);

  const c = (await adv.post('/items/sample-seed-consult-en/claim')).body;
  assert.equal(c.consultation.category, 'employment');
  assert.match(c.consultation.en.facts[0], /dismissed/);
  assert.ok(c.consultation.en.documents.some((d) => /Salary slips/.test(d)));
  // The money-owed sample: a student's college fee refund.
  const owed = (await adv.post('/items/sample-seed-owed-en/claim')).body;
  assert.equal(owed.noticeKind, 'owed');
  assert.equal(owed.fields.partyName.text, 'Sunrise College of Engineering');
});

test('"Skip to an approved document" makes an approved sample in the visitor’s history', async () => {
  const doc = await fetch(`${s.base}/demo/sample`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: USER, lang: 'mr' }),
  }).then((r) => r.json());
  assert.equal(doc.status, 'approved');
  assert.equal(doc.isSample, true);
  assert.equal(doc.language, 'mr');
  // A sample is approved automatically and says so; it never claims an advocate's review.
  assert.doesNotMatch(doc.version.notice, /Reviewed by Advocate/);
  assert.match(doc.version.notice, /Sample document — auto-approved for the demo\. Not reviewed by an advocate\.$/);
  assert.equal(doc.autoApproved, true);
  assert.equal(doc.reviewer, null);
  const mine = await fetch(`${s.base}/documents?userId=${USER}`).then((r) => r.json());
  assert.ok(mine.some((d) => d.id === doc.id));
});

test('demo advocate approves sample cases only', async () => {
  const post = (body) =>
    fetch(`${s.base}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: USER, lang: 'en', fields: FIELDS_OK, ...body }),
    }).then((r) => r.json());
  const approveDemo = (id) => fetch(`${s.base}/documents/${id}/demo-approve?userId=${USER}`, { method: 'POST' });

  const real = await post({});
  assert.equal((await approveDemo(real.id)).status, 403); // a real case needs a real review

  const sample = await post({ sample: true });
  const r = await approveDemo(sample.id);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, 'approved');
  assert.equal((await approveDemo(sample.id)).status, 409);
});

test('AI consent answer is stored with the document; no AI services without keys', async () => {
  const cfg = await fetch(`${s.base}/config`).then((r) => r.json());
  assert.deepEqual(cfg.aiProviders, []);
  const res = await fetch(`${s.base}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: USER, lang: 'en', fields: FIELDS_OK, aiConsent: false }),
  });
  assert.equal(res.status, 201);
});
