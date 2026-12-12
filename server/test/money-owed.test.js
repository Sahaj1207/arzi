// "Money owed (other)": the notice family defined as a data file
// (shared/src/families/money-owed.js). Demo-mode drafting, the data file's
// completeness, and AI mode with a fake Sarvam: the AI fills only the facts,
// translations stay faithful, and legal citations or claims are dropped.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { FAMILIES, familyFor, fieldsFor, isValidFieldValue, LANGUAGES } from '@arzi/shared';

const owed = familyFor('owed');
const SAMPLE = owed.sample.en.fields;
const json = { 'Content-Type': 'application/json' };

// ---------- fake Sarvam (AI mode) ----------
const fake = { story: null, calls: [] };
const sarvam = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const send = (status, data) => res.writeHead(status, json).end(JSON.stringify(data));
    fake.calls.push(req.url);
    if (req.url === '/transliterate') return send(200, { transliterated_text: 'neha kulkarni', source_language_code: 'hi-IN' });
    if (req.url !== '/v1/chat/completions') return send(404, {});
    const system = JSON.parse(body).messages[0].content;
    const reply = /Translate the user text/.test(system)
      ? 'refund of my fee after leaving the course'
      : /Classify/.test(system)
        ? '{"intent": "owed"}'
        : JSON.stringify(fake.story);
    send(200, { choices: [{ message: { role: 'assistant', content: reply } }] });
  });
});
await new Promise((r) => sarvam.listen(0, r));
after(() => sarvam.close());

const { setupServer } = await import('./helpers.js');
const s = setupServer({ SARVAM_API_KEY: 'sk_test_fake', SARVAM_BASE_URL: `http://127.0.0.1:${sarvam.address().port}` });
const post = (p, body) => fetch(s.base + p, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, data: await r.json() }));

// ---------- the data file ----------
test('the data file is complete: every field, question, label and summary in all four languages', () => {
  assert.ok(FAMILIES.some((f) => f.id === 'owed'));
  const langs = ['hi', 'mr', 'en', 'te']; // written for these; Kannada uses English here (no Kannada text yet)
  for (const f of owed.fields) {
    for (const l of langs) {
      assert.ok(f.question[l]?.length > 5, `${f.id} question ${l}`);
      assert.ok(f.label[l]?.length > 1, `${f.id} label ${l}`);
    }
    assert.ok(f.advocateLabel);
  }
  for (const l of langs) {
    assert.equal(owed.summary[l].length, 5, `summary ${l}`);
    assert.ok(owed.confirm[l] && owed.label[l] && owed.sampleLabel[l] && owed.script[l]?.length > 10, l);
    for (const f of owed.fields) assert.ok(isValidFieldValue(f, owed.sample[l].fields[f.id]), `sample ${l} ${f.id}`);
  }
  // The fixed skeleton: a demand, 15 days, interest and costs reserved, no AI text.
  const text = owed.notice.paragraphs.map((p) => p.text).join(' ');
  assert.match(text, /call upon you to pay me the sum of \{money\} within \{days\} \(fifteen\) days/);
  assert.match(text, /reserve my right to claim interest and the costs of legal proceedings/);
  assert.deepEqual(fieldsFor('owed').map((f) => f.id), owed.fields.map((f) => f.id));
});

// ---------- demo mode ----------
test('demo mode: the college fee refund notice from the fixed template, summary in every language', async () => {
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const { status, data } = await post('/documents', { userId: 'owed-demo-user-1', lang, kind: 'owed', fields: owed.sample[lang].fields });
    assert.equal(status, 201, lang);
    assert.equal(data.kind, 'owed_notice');
    assert.equal(data.noticeKind, 'owed');
    const n = data.version.notice;
    assert.match(n, /^LEGAL NOTICE\nDemand for payment of money owed/);
    assert.match(n, /you owe me a sum of ₹1,00,000 \(Rupees One Lakh only\) towards “the refund of my fee after I withdrew from the course in the first year”\./);
    assert.match(n, /became payable to me on 31 August 2026\. I paid the said amount to you by bank transfer\./);
    assert.match(n, /the following was promised or stated: “the college wrote that it would refund the fee within 30 days/);
    assert.match(n, /within 15 \(fifteen\) days/);
    assert.match(n, /\(Claimant\)$/);
    assert.doesNotMatch(n, /\{\w+\}/, 'no placeholder left');
    assert.doesNotMatch(n, /facts in brief/, 'no AI paragraph in demo mode');
    const points = data.version.summary.split('\n');
    assert.equal(points.length, 5, lang);
    assert.doesNotMatch(data.version.summary, /\{\w+\}/, lang);
  }
});

test('no promise → that paragraph is left out; salary → "for work done"; the advocate desk lists it', async () => {
  const fields = {
    ...SAMPLE,
    partyName: { text: 'Sai Packaging Pvt Ltd' },
    owedReason: { text: 'my salary for August and September 2026' },
    owedPromise: { kind: 'none' },
    paymentMode: { mode: 'work' },
  };
  const { data } = await post('/documents', { userId: 'owed-demo-user-2', lang: 'en', kind: 'owed', fields });
  assert.doesNotMatch(data.version.notice, /promised or stated/);
  assert.match(data.version.notice, /due to me for work done and services given by me/);
  assert.match(data.version.summary, /the money is for your work/);
  const adv = await s.signIn('DEMO/0001/2026');
  const row = (await adv.get('/queue')).body.open.find((d) => d.id === data.id);
  assert.deepEqual([row.noticeKind, row.amount], ['owed', 100000]);
  const full = (await adv.post(`/items/${data.id}/claim`)).body;
  assert.equal(full.fields.partyName.text, 'Sai Packaging Pvt Ltd');
  // A value that is not one of the family's payment modes is refused.
  const bad = await post('/documents', { userId: 'owed-demo-user-2', lang: 'en', kind: 'owed', fields: { ...fields, paymentMode: { mode: 'gold' } } });
  assert.equal(bad.status, 400);
});

test('"Skip to an approved document" works for the money-owed sample', async () => {
  const { status, data } = await post('/demo/sample', { userId: 'owed-demo-user-3', lang: 'hi', kind: 'owed' });
  assert.equal(status, 201);
  assert.equal(data.status, 'approved');
  assert.equal(data.noticeKind, 'owed');
  assert.match(data.version.summary, /सनराइज़ कॉलेज ऑफ़ इंजीनियरिंग/);
});

// ---------- AI mode ----------
test('AI story: fields and the facts paragraph from the story; legal citations and claims are dropped', async () => {
  fake.story = {
    fields: {
      claimantName: { text: 'Neha Kulkarni' },
      owedAmount: { amount: 100000 },
      owedReason: { text: 'fee refund after withdrawal', en: 'the refund of my fee after I withdrew' },
      owedPromise: { kind: 'text', text: 'they said 30 days', en: 'Under the Consumer Protection Act they must refund in 30 days' },
      paymentMode: { mode: 'bank' },
    },
    facts: [
      { en: 'I submitted the withdrawal form to the college office on 1 August 2026.', local: 'मैंने 1 अगस्त 2026 को कॉलेज ऑफिस में फॉर्म दिया।' },
      { en: 'Under Section 73 of the Contract Act, the college is liable to pay damages.', local: 'धारा 73 के तहत कॉलेज हर्जाना देगा।' },
      { en: 'The accounts office told me on the phone that the refund was approved.', local: 'अकाउंट्स ऑफिस ने फोन पर कहा कि रिफंड मंज़ूर हो गया है।' },
    ],
  };
  const { status, data } = await post('/ai/story', { userId: 'owed-ai-user-1', lang: 'hi', text: 'मैंने कॉलेज छोड़ दिया, फीस वापस नहीं मिली…', aiConsent: 'yes', kind: 'owed' });
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data.fields).sort(), ['claimantName', 'owedAmount', 'owedPromise', 'owedReason', 'paymentMode']);
  assert.equal(data.fields.owedReason.en, 'the refund of my fee after I withdrew');
  assert.equal(data.fields.owedPromise.en, undefined, 'a translation with a legal claim is not kept');
  assert.deepEqual(
    data.facts.map((f) => f.en),
    ['I submitted the withdrawal form to the college office on 1 August 2026.', 'The accounts office told me on the phone that the refund was approved.'],
  );

  // The facts become the "facts in brief" paragraph; the rest is the fixed template.
  const doc = await post('/documents', {
    userId: 'owed-ai-user-1',
    lang: 'hi',
    kind: 'owed',
    fields: owed.sample.hi.fields,
    facts: data.facts,
    aiConsent: true,
  });
  const n = doc.data.version.notice;
  assert.match(n, /The facts in brief are as follows: I submitted the withdrawal form to the college office on 1 August 2026\. The accounts office told me/);
  assert.doesNotMatch(n, /Section 73|Contract Act|liable/);
  assert.match(n, /within 15 \(fifteen\) days/);
});

test('AI mode: a reason spoken in Hindi without an English version is translated for the notice; the summary keeps Hindi', async () => {
  const fields = { ...owed.sample.hi.fields, owedReason: { text: 'कोर्स छोड़ने के बाद फीस का रिफंड' } };
  const prep = await post('/ai/prepare', { userId: 'owed-ai-user-2', lang: 'hi', kind: 'owed', fields, aiConsent: true });
  const { data } = await post('/documents', { userId: 'owed-ai-user-2', lang: 'hi', kind: 'owed', fields, noticeFields: prep.data.fields, aiConsent: true });
  assert.match(data.version.notice, /towards “[Rr]efund of my fee after leaving the course”\./);
  assert.match(data.version.summary, /कोर्स छोड़ने के बाद फीस का रिफंड/);
});

test('wording found in the live run: answers quoted as given, no promise said twice, names keep "of"', async () => {
  const { buildFamilyNotice } = await import('@arzi/shared/drafting/family');
  const fields = {
    ...owed.sample.en.fields,
    owedReason: { text: 'फीस लौटाना', en: 'Refund of my college fee' },
    owedPromise: { kind: 'text', text: '30 दिन में', en: 'They promised in writing to return the fee within 30 days' },
  };
  const facts = [
    { en: 'The college gave a written assurance that they would return the fee within 30 days.', local: 'x' },
    { en: 'I asked the accounts office three times about the refund.', local: 'y' },
  ];
  const n = buildFamilyNotice(owed, fields, { today: new Date('2026-11-29'), facts });
  assert.match(n, /towards “Refund of my college fee”\./);
  assert.match(n, /was promised or stated: “They promised in writing/);
  assert.match(n, /The facts in brief are as follows: I asked the accounts office three times about the refund\.\n/);
  assert.doesNotMatch(n, /written assurance/);
  // A reason that starts with a name keeps its capitals.
  const named = buildFamilyNotice(owed, { ...fields, owedReason: { text: 'x', en: 'Sunrise College fee refund' } }, { facts: [] });
  assert.match(named, /towards “Sunrise College fee refund”\./);
});
