// EWS income-and-assets self-declaration affidavit (shared/src/families/ews-affidavit.js),
// added for the finale (2026-12-12). Generic format only: no thresholds, scheme rules or laws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyFor, isValidFieldValue, detectIntent, t } from '@arzi/shared';
import { setupServer } from './helpers.js';

const s = setupServer();
const fam = familyFor('ewsAffidavit');
const json = { 'Content-Type': 'application/json' };
const post = (p, body) => fetch(s.base + p, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, data: await r.json() }));
const FIVE = ['en', 'hi', 'mr', 'te', 'kn'];

test('EWS data file is complete in en/hi/mr/te/kn; samples are valid', () => {
  for (const l of FIVE) {
    for (const f of fam.fields) assert.ok(f.question[l] && f.label[l], `${f.id} ${l}`);
    assert.equal(fam.summary[l].length, 5, l);
    assert.equal(fam.affidavit[l].declarations.length, 5, l);
    assert.ok(fam.nextSteps[l].self.length >= 3, l);
    assert.ok(fam.formatNote[l] && fam.label[l] && fam.confirm[l] && fam.sampleLabel[l], l);
    for (const f of fam.fields) assert.ok(isValidFieldValue(f, fam.sample[l].fields[f.id]), `sample ${l} ${f.id}`);
  }
  // Other languages fall back to English.
  assert.equal(t('ta', 'kind_ewsAffidavit'), fam.label.en);
});

test('routing in 5 languages: EWS → EWS affidavit; income and caste certificates stay lane 2', () => {
  const ews = ['I need an EWS certificate for college', 'मुझे EWS प्रमाणपत्र चाहिए', 'मला ईडब्ल्यूएस दाखला हवा आहे', 'నాకు ఈడబ్ల్యూఎస్ అఫిడవిట్ కావాలి', 'ನನಗೆ ಇಡಬ್ಲ್ಯೂಎಸ್ ಪ್ರಮಾಣಪತ್ರ ಬೇಕು'];
  for (const text of ews) assert.deepEqual(detectIntent(text), { intent: 'ewsAffidavit' }, text);
  for (const l of FIVE) assert.equal(detectIntent(fam.script[l][0]).intent, 'ewsAffidavit', `script ${l}`);
  for (const text of ['I need an income certificate', 'जाति प्रमाण पत्र चाहिए', 'उत्पन्नाचा दाखला हवा']) {
    assert.deepEqual(detectIntent(text), { intent: 'other', category: 'certificate' }, text);
  }
  // A name affidavit is still a name affidavit.
  assert.equal(detectIntent('I need a notary affidavit').intent, 'nameAffidavit');
});

test('the affidavit in each language: income in figures and words, no thresholds, no laws', async () => {
  for (const lang of FIVE) {
    const { status, data } = await post('/documents', { userId: 'ews-user-01', lang, kind: 'ewsAffidavit', fields: fam.sample[lang].fields });
    assert.equal(status, 201, lang);
    assert.equal(data.kind, 'affidavit_ews');
    assert.equal(data.docType, 'affidavit');
    const text = data.version.notice;
    assert.ok(text.startsWith(fam.affidavit[lang].title), lang);
    assert.match(text, /₹3,60,000 \(/, lang);
    assert.doesNotMatch(text, /\{\w+\}/, lang);
    assert.doesNotMatch(text, /Section|Act,|\bAct\b|\bIPC\b|\bBNS\b|8,00,000|8 lakh|1000 sq|5 acre|acres|sq\.? ?ft|square|hectare/i, `no thresholds or laws (${lang})`);
    const points = data.version.summary.split('\n');
    assert.equal(points.length, 5, lang);
    if (lang !== 'en') assert.ok(points.every((p) => p.includes(' ‖ ')), lang);
    assert.ok(points[3].includes(fam.formatNote[lang].replace(/\.$/, '')), `format note read back (${lang})`);
  }
  const en = (await post('/documents', { userId: 'ews-user-01', lang: 'en', kind: 'ewsAffidavit', fields: fam.sample.en.fields })).data.version.notice;
  assert.match(en, /₹3,60,000 \(Rupees Three Lakh Sixty Thousand only\)/);
  assert.match(en, /\(a\) agricultural land, \(b\) a residential flat, \(c\) a residential plot/);
});

test('no ID numbers: Aadhaar or PAN anywhere is refused', async () => {
  const aadhaar = { ...fam.sample.en.fields, purpose: { text: 'EWS application, Aadhaar 1234 5678 9012' } };
  assert.equal((await post('/documents', { userId: 'ews-user-02', lang: 'en', kind: 'ewsAffidavit', fields: aadhaar })).status, 400);
  const pan = { ...fam.sample.en.fields, address: { text: 'House 4, ABCDE1234F, Latur 413512' } };
  assert.equal((await post('/documents', { userId: 'ews-user-02', lang: 'en', kind: 'ewsAffidavit', fields: pan })).status, 400);
  // And no question asks for one.
  for (const f of fam.fields) assert.doesNotMatch(f.question.en, /aadhaar|pan |number of your|id number/i, f.id);
});

test('reviewed by the notary on the desk; PDF and print page carry both notes, only on page 2', async () => {
  const user = 'ews-user-03';
  const { data: doc } = await post('/documents', { userId: user, lang: 'hi', kind: 'ewsAffidavit', fields: fam.sample.hi.fields });
  const adv = await s.signIn('DEMO/0001/2026');
  assert.equal((await adv.post(`/items/${doc.id}/claim`)).status, 403); // advocates do not review affidavits
  const notary = await s.signIn('DEMO/0003/2026');
  const row = (await notary.get('/queue')).body.open.find((d) => d.id === doc.id);
  assert.deepEqual([row.type, row.noticeKind, row.amount], ['affidavit', 'ewsAffidavit', null]);
  assert.equal((await s.review(doc.id, 'approve')).status, 200);

  const page = await fetch(`${s.base}/documents/${doc.id}/print?userId=${user}`).then((r) => r.text());
  assert.match(page, /class="stamp-space"/);
  assert.match(page, /Template not yet reviewed by a notary\. Prototype only\./);
  assert.match(page, /Formats differ by state and authority; check with the issuing office\./);
  assert.match(page, /प्रारूप हर राज्य और कार्यालय में अलग होते हैं/);
  const page2 = page.indexOf('class="page2"');
  assert.ok(page.indexOf('Formats differ by state') > page2, 'not on the stamp-paper page');

  // PDF (or the printable page when Chromium is missing) renders.
  const pdf = await fetch(`${s.base}/documents/${doc.id}/pdf?userId=${user}`);
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /pdf|html/);
  const word = await fetch(`${s.base}/documents/${doc.id}/docx?userId=${user}`);
  assert.equal(word.status, 200);
});

test('sample case: "Try an EWS affidavit sample" works and is auto-approved', async () => {
  const { status, data } = await post('/demo/sample', { userId: 'ews-user-04', lang: 'kn', kind: 'ewsAffidavit' });
  assert.equal(status, 201);
  assert.equal(data.kind, 'affidavit_ews');
});

// PDF layout (2026-12-12): the last declaration, the signature lines, the verification and
// the notary's seal box are one unbreakable block, so none of them lands alone on a page.
test('affidavit PDF: closing block (last declaration → signature → verification → seal) kept together', async () => {
  const { buildAffidavit } = await import('../../shared/src/drafting/family.js');
  const { affidavitHtml } = await import('../src/pdf/affidavitHtml.js');
  for (const kind of ['nameAffidavit', 'ewsAffidavit']) {
    for (const lang of ['en', 'hi']) {
      const fam = familyFor(kind);
      const fields = fam.sample[lang].fields;
      const html = affidavitHtml({
        id: 'layout-check', kind: fam.docKind, language: lang, documentLanguage: fields.affidavitLanguage.code,
        version: { no: 1, notice: buildAffidavit(fam, fields), summary: '' },
      });
      const a = fam.affidavit[fields.affidavitLanguage.code];
      const blocks = html.match(/<div class="keep tail">[\s\S]*?<\/div><\/div>\n/g);
      assert.equal(blocks?.length, 1, `${kind} ${lang}: one closing block`);
      const block = blocks[0];
      assert.match(block, /class="decl"/, 'starts with the last declaration');
      assert.ok(block.includes(a.verificationTitle), 'has the verification');
      assert.match(block, /class="sign-row"><div class="seal">/, 'seal box beside the last signature');
      assert.equal((html.match(/class="seal"/g) ?? []).length, 1, 'one seal box');
      assert.match(html, /\.keep \{ break-inside: avoid/);
    }
  }
});
