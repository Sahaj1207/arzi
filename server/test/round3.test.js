// Round 3: money-lent notice, consultation requests (lane 2), "Delete my
// documents", the advocate's factual details. Demo mode (no keys).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setupServer } from './helpers.js';

const s = setupServer();
const PIN = { 'X-Advocate-Pin': '1234' };
const json = { 'Content-Type': 'application/json' };
const post = (p, body, headers = json) => fetch(s.base + p, { method: 'POST', headers, body: JSON.stringify(body) });

const LOAN_FIELDS = {
  lenderName: { text: 'Amit Verma' },
  lenderAddress: { text: 'Flat 7, Green Park Society, Baner, Pune 411045' },
  borrowerName: { text: 'Suresh Patil' },
  borrowerAddress: { text: '22 MG Road, Camp, Pune 411001' },
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'none' },
  paymentMode: { mode: 'cash' },
};

test('money lent: the notice, the Hindi summary, the advocate desk and history all handle it', async () => {
  const user = 'loan-user-0001';
  const doc = await post('/documents', { userId: user, lang: 'hi', kind: 'loan', fields: LOAN_FIELDS }).then((r) => r.json());
  assert.equal(doc.kind, 'loan_notice');
  assert.equal(doc.noticeKind, 'loan');
  assert.match(doc.version.notice, /^LEGAL NOTICE\nDemand for repayment of money lent/);
  assert.match(doc.version.notice, /lent you a sum of ₹50,000 \(Rupees Fifty Thousand only\) on 10 June 2026, in cash/);
  assert.match(doc.version.notice, /No date was fixed for repayment, and the said amount is therefore repayable to me on demand/);
  assert.match(doc.version.notice, /within 15 \(fifteen\) days/);
  assert.match(doc.version.notice, /\(Lender\)$/);
  const points = doc.version.summary.split('\n');
  assert.equal(points.length, 5);
  assert.match(points[1], /नकद ₹50,000 उधार दिए थे, लौटाने की कोई तारीख तय नहीं हुई थी/);

  // A deposit field list is not accepted for a loan notice.
  const bad = await post('/documents', { userId: user, lang: 'en', kind: 'loan', fields: { tenantName: { text: 'X Y' } } });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, 'invalid_field:lenderName');

  const adv = await s.signIn('DEMO/0001/2026');
  assert.ok((await adv.get('/queue')).body.open.some((d) => d.id === doc.id && d.noticeKind === 'loan' && d.amount === 50000));
  const desk = (await adv.post(`/items/${doc.id}/claim`)).body;
  assert.deepEqual(desk.fieldOrder, Object.keys(LOAN_FIELDS));
  assert.equal(desk.fields.borrowerName.text, 'Suresh Patil');
  const mine = await fetch(`${s.base}/documents?userId=${user}`).then((r) => r.json());
  assert.equal(mine[0].noticeKind, 'loan');
});

test('consultation request (lane 2, demo): summary in both languages, documents to bring, on the advocate desk', async () => {
  const r = await post('/consultations', {
    userId: 'consult-user-0001',
    lang: 'hi',
    category: 'property',
    problem: 'मेरे चाचा ने हमारी ज़मीन पर कब्ज़ा कर लिया है। हमने 2 लाख रुपये दिए थे।',
  });
  assert.equal(r.status, 201);
  const { id, category, summary } = await r.json();
  assert.equal(category, 'property');
  assert.equal(summary.mode, 'demo');
  assert.match(summary.local.facts[0], /ज़मीन/);
  assert.match(summary.en.facts[0], /^In the citizen’s words \(Hindi, not translated\)/);
  assert.deepEqual(summary.local.amounts, ['₹2,00,000']);
  assert.ok(summary.en.documents.includes('Sale deed or title papers'));
  assert.ok(summary.local.documents.includes('पहचान पत्र'));

  const adv = await s.signIn('DEMO/0001/2026');
  assert.ok((await adv.get('/queue')).body.open.some((x) => x.id === id && x.type === 'consultation' && x.category === 'property'));
  const c = (await adv.post(`/items/${id}/claim`)).body;
  assert.equal(c.consultation.category, 'property');
  assert.equal(c.consultation.en.documents[0], 'Sale deed or title papers');

  const unknown = await post('/consultations', { userId: 'consult-user-0001', lang: 'en', category: 'astrology', problem: 'x' });
  assert.equal((await unknown.json()).category, 'other');
});

test('"Delete my documents" removes the notices, consultations, recordings and usage of that user only', async () => {
  const user = 'erase-user-0001';
  const other = 'keep-user-00001';
  const doc = await post('/documents', { userId: user, lang: 'en', kind: 'loan', fields: LOAN_FIELDS }).then((r) => r.json());
  await s.review(doc.id, 'approve');
  await fetch(`${s.base}/documents/${doc.id}/consent?userId=${user}&method=voice&transcript=yes`, {
    method: 'POST',
    headers: { 'Content-Type': 'audio/webm' },
    body: Buffer.from('audio'),
  });
  await post('/consultations', { userId: user, lang: 'en', category: 'family', problem: 'my husband left' });
  const keep = await post('/documents', { userId: other, lang: 'en', kind: 'loan', fields: LOAN_FIELDS }).then((r) => r.json());
  const recordings = path.join(process.env.DATA_DIR, 'recordings');
  const before = fs.readdirSync(recordings).length;
  assert.ok(before >= 1);

  const bad = await fetch(`${s.base}/documents?userId=x`, { method: 'DELETE' });
  assert.equal(bad.status, 400);
  const r = await fetch(`${s.base}/documents?userId=${user}`, { method: 'DELETE' }).then((x) => x.json());
  assert.equal(r.deleted.documents, 2);
  assert.equal(r.deleted.files, 1);
  assert.equal(fs.readdirSync(recordings).length, before - 1);
  assert.deepEqual(await fetch(`${s.base}/documents?userId=${user}`).then((x) => x.json()), []);
  assert.equal((await fetch(`${s.base}/documents/${doc.id}?userId=${user}`)).status, 404);
  const { db } = await import('../src/db.js');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM documents WHERE user_id = ?").get(user).n, 0);
  // someone else's document is untouched
  assert.equal((await fetch(`${s.base}/documents/${keep.id}?userId=${other}`)).status, 200);
});

test('the reviewing advocate is shown with factual details only (demo number clearly marked)', async () => {
  const doc = await post('/documents', { userId: 'facts-user-0001', lang: 'en', kind: 'loan', fields: LOAN_FIELDS }).then((r) => r.json());
  await s.review(doc.id, 'approve');
  const seen = await fetch(`${s.base}/documents/${doc.id}?userId=facts-user-0001`).then((r) => r.json());
  assert.deepEqual(Object.keys(seen.reviewer).sort(), ['name', 'number', 'practice', 'role']);
  assert.match(seen.reviewer.number, /^DEMO\//);
  assert.match(seen.reviewer.name, /\(demo\)/);
  const cfg = await fetch(`${s.base}/config`).then((r) => r.json());
  assert.doesNotMatch(JSON.stringify({ cfg, r: seen.reviewer }), /rating|top|best|success/i);
});

test('consultation summary lists are plain text, even when the AI returns objects', async () => {
  const { list } = await import('../src/routes/consultations.js');
  assert.deepEqual(list([{ date: 'March 2025', event: 'started work' }, 'plain line', null, { amount: '₹36,000', for: { what: 'salary' } }]), [
    'March 2025 — started work',
    'plain line',
    '₹36,000 — salary',
  ]);
});

test('a certificate request (EWS) becomes a consultation summary with its own documents list', async () => {
  const r = await post('/consultations', { userId: 'consult-user-0002', lang: 'mr', category: 'certificate', problem: 'मला EWS दाखल्यासाठी नोटरी हवा आहे.' });
  assert.equal(r.status, 201);
  const { category, summary } = await r.json();
  assert.equal(category, 'certificate');
  assert.ok(summary.en.documents.some((d) => /Proof of income/.test(d)));
  assert.ok(summary.local.documents.some((d) => /रेशन कार्ड/.test(d)));
});
