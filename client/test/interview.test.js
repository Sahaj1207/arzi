import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInterview, runCorrection } from '../src/conversation/interview.js';

const today = new Date(2026, 10, 27);

// A fake user: answers come from a script, in order. Records what Arzi said.
function fakeIo(answers, lang = 'en') {
  const queue = [...answers];
  const io = {
    lang,
    said: [],
    asked: [],
    updates: [],
    getLang: () => io.lang,
    setLang: (l) => (io.lang = l),
    say: async (text) => io.said.push(text),
    update: (patch) => io.updates.push(patch),
    ask: async ({ prompt, parse, keyboard }) => {
      io.asked.push({ prompt, keyboard });
      // Like the real UI: keep "asking" until the parse succeeds.
      for (;;) {
        if (queue.length === 0) return { status: 'aborted' };
        const text = queue.shift();
        const value = await parse(text);
        if (value !== null) return { status: 'answer', text, value, via: keyboard ? 'keyboard' : 'voice' };
      }
    },
  };
  return io;
}

const HAPPY_EN = [
  'My landlord has not returned my security deposit',
  'yes',
  'my name is Ramesh Kumar', 'yes',
  '12 MG Road, Kothrud, Pune', 'yes',
  'Suresh Sharma', 'yes',
  'same', 'yes',
  'twenty thousand', 'yes',
  '15 March 2026', 'yes',
  'three months', 'yes',
  'yes', // everything correct
];

test('happy path in English collects all 7 fields', async () => {
  const io = fakeIo(HAPPY_EN);
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.lang, 'en');
  assert.deepEqual(r.fields.tenantName, { text: 'Ramesh Kumar' });
  assert.deepEqual(r.fields.landlordAddress, { text: '12 MG Road, Kothrud, Pune', same: true });
  assert.deepEqual(r.fields.depositAmount, { amount: 20000 });
  assert.deepEqual(r.fields.movedOutDate, { iso: '2026-03-15', precision: 'day' });
  assert.equal(r.fields.dueDate.kind, 'duration');
  assert.equal(r.transcript[0].a, HAPPY_EN[0]);
  // The amount was read back digit by digit.
  assert.ok(io.asked.some((a) => /two zero zero zero zero/.test(a.prompt)));
});

test('happy path in Hindi', async () => {
  const io = fakeIo(
    [
      'मकान मालिक ने मेरा डिपॉज़िट वापस नहीं किया', 'हाँ',
      'मेरा नाम रमेश कुमार है', 'हाँ',
      '45 शिवाजी नगर पुणे', 'हाँ',
      'सुरेश शर्मा', 'हाँ',
      'वही', 'हाँ',
      'बीस हज़ार', 'हाँ',
      '15 मार्च', 'हाँ',
      'तीन महीने से', 'हाँ',
      'हाँ सब सही है',
    ],
    'hi',
  );
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.fields.tenantName.text, 'रमेश कुमार');
  assert.equal(r.fields.depositAmount.amount, 20000);
  assert.match(io.asked[1].prompt, /डिपॉज़िट वापस नहीं किया/);
});

test('"no" to a read-back asks again; after 2 no’s it asks to type', async () => {
  const answers = [...HAPPY_EN];
  // amount: misheard twice, then typed
  const i = answers.indexOf('twenty thousand');
  answers.splice(i, 2, 'twenty thousand', 'no', 'thirty thousand', 'no', '25000', 'yes');
  const io = fakeIo(answers);
  const r = await runInterview(io, { today });
  assert.equal(r.fields.depositAmount.amount, 25000);
  const amountAsks = io.asked.filter((a) => /How much security deposit/.test(a.prompt));
  assert.equal(amountAsks.length, 3);
  assert.match(amountAsks[1].prompt, /^Okay, please say it again/);
  assert.equal(amountAsks[2].keyboard, true);
  assert.match(amountAsks[2].prompt, /^Please type it/);
});

test('correct one field from the summary by voice', async () => {
  const answers = [...HAPPY_EN];
  answers.splice(answers.length - 1, 1, 'no, change the amount', '25000', 'yes', 'yes');
  const r = await runInterview(fakeIo(answers), { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.fields.depositAmount.amount, 25000);
  assert.equal(r.fields.tenantName.text, 'Ramesh Kumar'); // others unchanged
});

test('"no" in the summary without a field asks which one', async () => {
  const answers = [...HAPPY_EN];
  answers.splice(answers.length - 1, 1, 'no', 'landlord name', 'Mahesh Sharma', 'yes', 'yes');
  const io = fakeIo(answers);
  const r = await runInterview(io, { today });
  assert.equal(r.fields.landlordName.text, 'Mahesh Sharma');
  assert.ok(io.asked.some((a) => /Which detail should I change/.test(a.prompt)));
});

test('emergency words stop the interview at any point', async () => {
  const answers = HAPPY_EN.slice(0, 4).concat(['he hit me when I asked']);
  const io = fakeIo(answers);
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'emergency');
  assert.ok(io.updates.some((u) => u.emergency));
  assert.match(io.said.at(-1), /112/);
});

test('emergency in the first description', async () => {
  const r = await runInterview(fakeIo(['मालिक ने मुझे मारा']), { today });
  assert.equal(r.outcome, 'emergency');
});

test('lane 2: a problem that needs a lawyer becomes a consultation request (no draft)', async () => {
  const io = fakeIo(['My employer fired me without any notice', 'yes']);
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'consult');
  assert.equal(r.category, 'employment');
  assert.equal(r.send, true);
  assert.match(io.said[0], /needs a lawyer’s advice, so Arzi will not draft a document/);
  assert.deepEqual(r.fields, {});
});

test('lane 2: saying no to the consultation saves nothing', async () => {
  const r = await runInterview(fakeIo(['my uncle took over our land', 'no']), { today });
  assert.deepEqual([r.outcome, r.category, r.send], ['consult', 'property', false]);
});

test('lane 3: threats stop at once (helplines); cyber fraud too', async () => {
  const io = fakeIo(['my neighbour is threatening to hurt me']);
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'emergency');
  assert.ok(io.updates.some((u) => u.emergency === 'emergency'));
  const io2 = fakeIo(['someone took 20000 from my account with an OTP fraud']);
  const r2 = await runInterview(io2, { today });
  assert.equal(r2.outcome, 'cyber');
  assert.match(io2.said[0], /1930/);
});

test('lane 1: money lent and not returned asks the 8 loan questions', async () => {
  const answers = [
    'I lent my friend Suresh 50000 rupees', 'yes',
    'my name is Amit Verma', 'yes',
    'Flat 7, Green Park Society, Pune', 'yes',
    'Suresh Patil', 'yes',
    'same', 'yes',
    '50000', 'yes',
    '10 June 2026', 'yes',
    'no date', 'yes',
    'cash', 'yes',
    'change his name', 'Suresh Patil', 'yes',
    'yes',
  ];
  const io = fakeIo(answers);
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.kind, 'loan');
  assert.deepEqual(r.fields.promisedDate, { kind: 'none' });
  assert.deepEqual(r.fields.paymentMode, { mode: 'cash' });
  assert.equal(r.fields.borrowerAddress.same, true);
  assert.ok(io.asked.some((q) => q.prompt === 'How did you give the money: cash, UPI, or bank transfer?'));
  assert.ok(io.asked.some((q) => /^What is the full name of the person you lent the money to\?/.test(q.prompt)));
});

test('lane 1: money owed (college fee refund) runs the family from its data file, in all four languages', async () => {
  const { familyFor } = await import('@arzi/shared');
  const owed = familyFor('owed');
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const io = fakeIo(owed.script[lang], lang);
    const r = await runInterview(io, { today, lang });
    assert.equal(r.outcome, 'ready', lang);
    assert.equal(r.kind, 'owed', lang);
    assert.equal(r.fields.owedAmount.amount, 100000, lang);
    assert.equal(r.fields.owedDate.iso, '2026-08-31', lang);
    assert.deepEqual(r.fields.paymentMode, { mode: 'bank' }, lang);
    assert.equal(r.fields.owedPromise.kind, 'text', lang);
    assert.ok(r.fields.partyName.text.length > 5, lang);
  }
  const en = await runInterview(fakeIo(owed.script.en), { today });
  assert.equal(en.fields.partyName.text, 'Sunrise College of Engineering');
});

test('money owed: "no" to the promise question, and "for my work" as the payment', async () => {
  const answers = [
    'My employer has not paid my salary for two months', 'yes',
    'my name is Ravi Kumar', 'yes',
    '12 Shivaji Nagar, Pune 411005',
    'Sai Packaging Private Limited', 'yes',
    'Plot 9, MIDC Bhosari, Pune 411026',
    '36000', 'yes',
    'my salary for August and September',
    '30 September 2026', 'yes',
    'no',
    'for my work',
    // Only names, amounts and dates are checked at once; the reason is fixed in the summary.
    'change the reason', 'my unpaid salary for August and September 2026',
    'yes',
  ];
  const r = await runInterview(fakeIo(answers), { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.kind, 'owed');
  assert.deepEqual(r.fields.owedPromise, { kind: 'none' });
  assert.deepEqual(r.fields.paymentMode, { mode: 'work' });
  assert.equal(r.fields.owedReason.text, 'my unpaid salary for August and September 2026');
});

test('affidavit: the name affidavit runs from its data file in all four languages', async () => {
  const { familyFor } = await import('@arzi/shared');
  const fam = familyFor('nameAffidavit');
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const io = fakeIo(fam.script[lang], lang);
    const r = await runInterview(io, { today, lang });
    assert.equal(r.outcome, 'ready', lang);
    assert.equal(r.kind, 'nameAffidavit', lang);
    // Not asked any more (fewer questions): English, blank place, no other variants.
    assert.deepEqual(r.fields.affidavitLanguage, { code: 'en' }, lang);
    assert.deepEqual(r.fields.correctDocument, { doc: 'aadhaar' }, lang);
    assert.deepEqual(r.fields.variantDocument, { doc: 'marksheet' }, lang);
    assert.deepEqual(r.fields.moreVariants, { kind: 'none' }, lang);
    assert.equal(r.fields.relative.relation, 'father', lang);
    assert.deepEqual(r.fields.age, { years: 19 }, lang);
    assert.equal(r.fields.place.text, '_______________', lang);
  }
});

test('affidavit: an ID number said aloud is never kept; a Hindi affidavit can be chosen from English', async () => {
  const { familyFor } = await import('@arzi/shared');
  const script = [...familyFor('nameAffidavit').script.en];
  const i = script.indexOf('a passport application');
  script[i] = 'passport application, my Aadhaar number is 1234 5678 9012';
  // The language is not asked; it is changed in the final summary.
  script.splice(script.length - 1, 1, 'change the language', 'Hindi', 'yes');
  const r = await runInterview(fakeIo(script), { today });
  assert.equal(r.outcome, 'ready');
  assert.deepEqual(r.fields.affidavitLanguage, { code: 'hi' });
  assert.doesNotMatch(r.fields.purpose.text, /\d{4}/);
});

test('"no" to the deposit confirmation lets the user describe again', async () => {
  const answers = ['my deposit', 'no', 'landlord kept my security deposit', 'yes', ...HAPPY_EN.slice(2)];
  const r = await runInterview(fakeIo(answers), { today });
  assert.equal(r.outcome, 'ready');
  assert.match(r.problem, /kept my security deposit/);
});

test('"Speak in Marathi" switches language and repeats the question', async () => {
  const answers = [...HAPPY_EN];
  answers.splice(2, 0, 'Speak in Marathi');
  answers[answers.indexOf('my name is Ramesh Kumar')] = 'माझे नाव रमेश कुमार आहे';
  const io = fakeIo(answers);
  const r = await runInterview(io, { today });
  assert.equal(r.lang, 'mr');
  assert.equal(r.fields.tenantName.text, 'रमेश कुमार');
  assert.ok(io.said.includes('ठीक आहे, आता संभाषण मराठीत होईल.'));
  assert.ok(io.asked.some((a) => a.prompt === 'तुमचे पूर्ण नाव काय आहे?'));
});

test('correction after "request changes": reads the note, fixes one field, keeps the rest', async () => {
  const done = await runInterview(fakeIo(HAPPY_EN), { today });
  const io = fakeIo(['change the amount', 'twenty five thousand', 'yes', 'yes']);
  const r = await runCorrection(io, { fields: done.fields, note: 'Please confirm the deposit amount', today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.fields.depositAmount.amount, 25000);
  assert.deepEqual(r.fields.tenantName, done.fields.tenantName);
  assert.match(io.said[0], /The advocate wrote: Please confirm the deposit amount/);
  assert.equal(r.transcript[0].a, 'change the amount');
});

test('correction: emergency still stops everything', async () => {
  const done = await runInterview(fakeIo(HAPPY_EN), { today });
  const r = await runCorrection(fakeIo(['he beat me']), { fields: done.fields, today });
  assert.equal(r.outcome, 'emergency');
});

test('unparseable answers are retried, never guessed', async () => {
  const answers = [...HAPPY_EN];
  const i = answers.indexOf('twenty thousand');
  answers.splice(i, 0, 'pata nahi', 'kuch kuch');
  const r = await runInterview(fakeIo(answers), { today });
  assert.equal(r.fields.depositAmount.amount, 20000);
});
