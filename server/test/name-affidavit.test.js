// "Affidavit": the name affidavit family (shared/src/families/name-affidavit.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyFor, LANGUAGES, isValidFieldValue } from '@arzi/shared';
import { setupServer } from './helpers.js';

const s = setupServer();
const fam = familyFor('nameAffidavit');
const json = { 'Content-Type': 'application/json' };
const post = (p, body, headers = json) => fetch(s.base + p, { method: 'POST', headers, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, data: await r.json() }));
const PIN = { ...json, 'X-Advocate-Pin': '1234' };

test('the data file is complete in all four languages', () => {
  for (const l of LANGUAGES.map((x) => x.code)) {
    for (const f of fam.fields) assert.ok(f.question[l] && f.label[l], `${f.id} ${l}`);
    assert.equal(fam.summary[l].length, 5, l);
    assert.ok(fam.affidavit[l].declarations.length >= 5, l);
    assert.ok(fam.nextSteps[l].self.length >= 3 && fam.nextSteps[l].partner.length >= 3, l);
    for (const f of fam.fields) assert.ok(isValidFieldValue(f, fam.sample[l].fields[f.id]), `sample ${l} ${f.id}`);
  }
});

test('an affidavit in each language: fixed skeleton, verification, bilingual read-back, next step', async () => {
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const { status, data } = await post('/documents', { userId: 'affidavit-user-01', lang, kind: 'nameAffidavit', fields: fam.sample[lang].fields });
    assert.equal(status, 201, lang);
    assert.equal(data.kind, 'affidavit_name');
    assert.equal(data.docType, 'affidavit');
    assert.equal(data.documentLanguage, lang);
    const a = fam.affidavit[lang];
    const text = data.version.notice;
    assert.ok(text.startsWith(a.title), lang);
    assert.ok(text.includes(a.verificationTitle) && text.includes(a.date), lang);
    assert.doesNotMatch(text, /\{\w+\}/, lang);
    assert.doesNotMatch(text, /Section|Act,|\bIPC\b|\bBNS\b/, 'no statutory citations');
    const points = data.version.summary.split('\n');
    assert.equal(points.length, 5, lang);
    // Not English: each point is also given in English.
    if (lang !== 'en') assert.ok(points.every((p) => p.includes(' ‖ ')), lang);
    assert.match(points[4], lang === 'en' ? /stamp paper.*notary.*Arzi cannot notarise/ : /‖ Next step: print this on stamp paper/);
  }
});

test('the citizen picks the affidavit language: Hindi read-back, Marathi affidavit', async () => {
  const fields = { ...fam.sample.mr.fields };
  const { data } = await post('/documents', { userId: 'affidavit-user-02', lang: 'hi', kind: 'nameAffidavit', fields });
  assert.ok(data.version.notice.startsWith('प्रतिज्ञापत्र'));
  assert.match(data.version.summary.split('\n')[0], /^यह मराठी में नाम का शपथ पत्र है।.* ‖ हे मराठी भाषेतील/);
});

test('ID numbers are refused', async () => {
  const fields = { ...fam.sample.en.fields, purpose: { text: 'passport, Aadhaar 1234 5678 9012' } };
  const r = await post('/documents', { userId: 'affidavit-user-03', lang: 'en', kind: 'nameAffidavit', fields });
  assert.equal(r.status, 400);
  const pan = await post('/documents', { userId: 'affidavit-user-03', lang: 'en', kind: 'nameAffidavit', fields: { ...fam.sample.en.fields, variantName: { text: 'ABCDE1234F' } } });
  assert.equal(pan.status, 400);
});

test('approved affidavit: notary review on the same desk, stamp-paper print page, Word file; no advocate line inside', async () => {
  const user = 'affidavit-user-04';
  const { data: doc } = await post('/documents', { userId: user, lang: 'hi', kind: 'nameAffidavit', fields: fam.sample.hi.fields });
  // Affidavits go to notaries only.
  const adv = await s.signIn('DEMO/0001/2026');
  assert.ok(!(await adv.get('/queue')).body.open.some((d) => d.id === doc.id));
  assert.equal((await adv.post(`/items/${doc.id}/claim`)).status, 403);
  const notary = await s.signIn('DEMO/0003/2026');
  const row = (await notary.get('/queue')).body.open.find((d) => d.id === doc.id);
  assert.deepEqual([row.type, row.noticeKind, row.amount], ['affidavit', 'nameAffidavit', null]);

  const ok = await s.review(doc.id, 'approve');
  assert.equal(ok.status, 200);
  assert.equal(ok.reviewer.number, 'DEMO/0003/2026');
  const approved = await fetch(`${s.base}/documents/${doc.id}?userId=${user}`).then((r) => r.json());
  assert.doesNotMatch(approved.version.notice, /Reviewed by Advocate/);
  assert.equal(approved.reviewer.role, 'notary');
  assert.match(approved.reviewer.name, /\(demo\)/);

  const page = await fetch(`${s.base}/documents/${doc.id}/print?userId=${user}`).then((r) => r.text());
  assert.match(page, /class="stamp-space"/);
  assert.match(page, /class="sign"/);
  assert.match(page, /नोटरी की मुहर और हस्ताक्षर के लिए स्थान/);
  assert.match(page, /do not print this page on stamp paper|स्टांप पेपर पर न छापें/);

  const word = await fetch(`${s.base}/documents/${doc.id}/docx?userId=${user}`);
  assert.equal(word.status, 200);
  assert.match(word.headers.get('content-type'), /wordprocessingml/);
  const bytes = Buffer.from(await word.arrayBuffer());
  assert.equal(bytes.subarray(0, 2).toString(), 'PK'); // a .docx is a zip file
  // Not for notices.
  const { data: notice } = await post('/documents', { userId: user, lang: 'en', kind: 'owed', fields: familyFor('owed').sample.en.fields });
  await s.review(notice.id, 'approve');
  assert.equal((await fetch(`${s.base}/documents/${notice.id}/docx?userId=${user}`)).status, 404);
});

test('shown as a normal document type: no "beta" label; the template note is on the PDF', async () => {
  for (const l of ['en', 'hi', 'mr', 'te']) {
    assert.doesNotMatch(`${fam.label[l]} ${fam.sampleLabel[l]} ${fam.confirm[l]}`, /beta|बीटा|బీటా/i, l);
  }
  const user = 'affidavit-user-05';
  const { data: doc } = await post('/demo/sample', { userId: user, lang: 'en', kind: 'nameAffidavit' });
  const page = await fetch(`${s.base}/documents/${doc.id}/print?userId=${user}`).then((r) => r.text());
  assert.match(page, /Template not yet reviewed by a notary\. Prototype only\./);
  // Never on the stamp-paper page (page 1), only on page 2.
  assert.ok(page.indexOf('Template not yet reviewed') > page.indexOf('class="page2"'));
});
