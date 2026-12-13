// The three phrases testers reported getting a "can't" answer for, in both modes:
// "Use without AI" (keywords only) and AI mode (keywords first; the AI classifier
// only when the keywords find nothing). Plus the same in Hindi, Marathi, Telugu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectIntent, familyFor, t } from '@arzi/shared';
import { runInterview } from '../src/conversation/interview.js';

const today = new Date(2026, 10, 29);

function fakeIo(answers, lang = 'en') {
  const queue = [...answers];
  const io = {
    lang,
    said: [],
    asked: [],
    getLang: () => io.lang,
    setLang: (l) => (io.lang = l),
    say: async (text) => io.said.push(text),
    update: () => {},
    ask: async ({ prompt, parse }) => {
      io.asked.push(prompt);
      for (;;) {
        if (queue.length === 0) return { status: 'aborted' };
        const text = queue.shift();
        const value = await parse(text);
        if (value !== null) return { status: 'answer', text, value, via: 'voice' };
      }
    },
  };
  return io;
}

// AI mode: what the live classifier answers (checked on Render), plus a record of calls.
function fakeAi() {
  const calls = [];
  const answers = {
    'college fee not refunded': { intent: 'owed' },
    'I need a notary': { intent: 'nameAffidavit' },
    'notary for EWS certificate': { intent: 'ewsAffidavit' },
    'I need an income certificate': { intent: 'other', category: 'certificate' },
    'my college is not refunding my fees': { intent: 'owed' },
    'I need a notary affidavit': { intent: 'nameAffidavit' },
  };
  return { calls, aiIntent: async (text) => (calls.push(text), answers[text] ?? { intent: 'other', category: 'other' }) };
}

const MODES = [
  ['without AI', () => ({ opts: {}, calls: null })],
  ['AI mode', () => {
    const ai = fakeAi();
    return { opts: { aiIntent: ai.aiIntent }, calls: ai.calls };
  }],
];

test('keywords alone (Use without AI): the three phrases and their hi/mr/te versions', () => {
  const cases = [
    ['college fee not refunded', 'owed'],
    ['कॉलेज ने फीस वापस नहीं की', 'owed'],
    ['कॉलेजने फी परत दिली नाही', 'owed'],
    ['కాలేజీ ఫీజు రీఫండ్ ఇవ్వలేదు', 'owed'],
    ['I need a notary', 'nameAffidavit'],
    ['मुझे नोटरी चाहिए', 'nameAffidavit'],
    ['मला प्रतिज्ञापत्र हवे आहे', 'nameAffidavit'],
    ['నాకు నోటరీ కావాలి', 'nameAffidavit'],
    ['मुझे शपथपत्र चाहिए', 'nameAffidavit'],
  ];
  for (const [text, intent] of cases) assert.equal(detectIntent(text).intent, intent, text);
  // EWS (2026-12-12): its own affidavit, in all five languages; other certificates stay lane 2.
  for (const text of ['notary for EWS certificate', 'EWS प्रमाणपत्र के लिए नोटरी', 'मला EWS दाखला हवा आहे', 'ఈడబ్ల్యూఎస్ సర్టిఫికెట్ కోసం నోటరీ', 'ನನಗೆ ಇಡಬ್ಲ್ಯೂಎಸ್ ಅಫಿಡವಿಟ್ ಬೇಕು']) {
    assert.deepEqual(detectIntent(text), { intent: 'ewsAffidavit' }, text);
  }
  for (const text of ['I need an income certificate', 'उत्पन्न दाखला हवा आहे', 'जाति प्रमाण पत्र चाहिए', 'కుల సర్టిఫికెట్ కావాలి']) {
    assert.deepEqual(detectIntent(text), { intent: 'other', category: 'certificate' }, text);
  }
});

for (const [mode, setup] of MODES) {
  test(`${mode}: "college fee not refunded" → the money-owed notice`, async () => {
    const { opts } = setup();
    const answers = ['college fee not refunded', 'yes', ...familyFor('owed').script.en.slice(2)];
    const r = await runInterview(fakeIo(answers), { today, ...opts });
    assert.equal(r.outcome, 'ready');
    assert.equal(r.kind, 'owed');
  });

  test(`${mode}: "I need a notary" → the name affidavit`, async () => {
    const { opts } = setup();
    const answers = ['I need a notary', 'yes', ...familyFor('nameAffidavit').script.en.slice(2)];
    const r = await runInterview(fakeIo(answers), { today, ...opts });
    assert.equal(r.outcome, 'ready');
    assert.equal(r.kind, 'nameAffidavit');
  });

  test(`${mode}: "notary for EWS certificate" → the EWS affidavit`, async () => {
    const { opts } = setup();
    const r = await runInterview(fakeIo(['notary for EWS certificate', 'yes', ...familyFor('ewsAffidavit').script.en.slice(2)]), { today, ...opts });
    assert.equal(r.outcome, 'ready');
    assert.equal(r.kind, 'ewsAffidavit');
  });

  test(`${mode}: "I need an income certificate" → explained, name affidavit offered, consultation summary`, async () => {
    const { opts, calls } = setup();
    const io = fakeIo(['I need an income certificate', 'no', 'yes']);
    const r = await runInterview(io, { today, ...opts });
    assert.equal(r.outcome, 'consult');
    assert.equal(r.category, 'certificate');
    assert.equal(r.send, true);
    assert.ok(io.said.some((s) => /cannot issue certificates. Income, caste/.test(s)));
    assert.ok(io.asked.some((p) => /name affidavit/.test(p)));
    assert.ok(!io.said.some((s) => /needs a lawyer’s advice/.test(s)), 'no plain "can\'t"');
    if (calls) assert.equal(calls.length, 0, 'keywords already sorted it: the AI is not asked');

    // "Yes, my name differs" → the name affidavit instead.
    const io2 = fakeIo(['I need an income certificate', 'yes', 'yes', ...familyFor('nameAffidavit').script.en.slice(2)]);
    const r2 = await runInterview(io2, { today, ...opts });
    assert.equal(r2.outcome, 'ready');
    assert.equal(r2.kind, 'nameAffidavit');
  });
}

// Round 2 of tester reports (13 attempts, "Use without AI"): these exact phrases.
for (const [mode, setup] of MODES) {
  test(`${mode}: "my college is not refunding my fees" → money owed`, async () => {
    const { opts } = setup();
    const r = await runInterview(fakeIo(['my college is not refunding my fees', 'yes', ...familyFor('owed').script.en.slice(2)]), { today, ...opts });
    assert.equal(r.outcome, 'ready');
    assert.equal(r.kind, 'owed');
  });

  test(`${mode}: "I need a notary affidavit" → the name affidavit`, async () => {
    const { opts } = setup();
    const r = await runInterview(fakeIo(['I need a notary affidavit', 'yes', ...familyFor('nameAffidavit').script.en.slice(2)]), { today, ...opts });
    assert.equal(r.outcome, 'ready');
    assert.equal(r.kind, 'nameAffidavit');
  });
}

test('short refund / salary phrases route to money owed in 4 languages (no AI)', () => {
  for (const text of [
    'college fees refund', 'fee refund', 'school fees refund', 'my salary not paid', 'refund not given',
    'कॉलेज फीस रिफंड नहीं दे रहा', 'मेरा कॉलेज फीस वापस नहीं कर रहा', 'सैलरी नहीं मिली',
    'कॉलेज फी परत करत नाही', 'पगार मिळाला नाही', 'ఫీజు తిరిగి ఇవ్వలేదు', 'జీతం రాలేదు',
  ]) assert.equal(detectIntent(text).intent, 'owed', text);
});

test('home choice "Draft an affidavit": no guessing, straight to the affidavit questions', async () => {
  const io = fakeIo(familyFor('nameAffidavit').script.en.slice(2));
  const r = await runInterview(io, { today, choice: 'affidavit' });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.kind, 'nameAffidavit');
  assert.ok(io.said.some((x) => /name affidavit/.test(x)));
});

test('home choice "Draft a legal notice": unclear words become money owed, deposits stay deposits', async () => {
  const io = fakeIo(['they are not giving my money back', 'yes', ...familyFor('owed').script.en.slice(2)]);
  const r = await runInterview(io, { today, choice: 'notice' });
  assert.equal(r.kind, 'owed');
  assert.equal(io.asked[0], 'What happened? Tell me in your own words.'); // short first question (2026-12-11)
  const d = await runInterview(fakeIo(['landlord kept my deposit', 'no']), { today, choice: 'notice' });
  assert.notEqual(d.kind, 'owed');
});

test('a large amount is confirmed twice, in figures and words; "no" asks again', async () => {
  const script = familyFor('owed').script.en.slice(2);
  const amountAt = script.indexOf('one lakh rupees');
  const answers = [...script];
  answers.splice(amountAt, 2, 'thirty lakh', 'yes', 'no', '3 lakh', 'yes');
  const io = fakeIo(['fee refund', 'yes', ...answers]);
  const r = await runInterview(io, { today });
  assert.ok(io.asked.some((p) => /large amount: ₹30,00,000, thirty lakh rupees/.test(p)), io.asked.join('\n'));
  assert.ok(io.asked.some((p) => /3,00,000, three lakh rupees/.test(p)));
  assert.equal(r.fields.owedAmount.amount, 300000);
});

test('yes/no questions carry Yes / No buttons (summaries also Change); only names, amounts, dates are confirmed at once', async () => {
  const io = fakeIo(['fee refund', 'yes', ...familyFor('owed').script.en.slice(2)]);
  const seen = [];
  const ask = io.ask;
  io.ask = (o) => (seen.push({ prompt: o.prompt, buttons: o.buttons?.map((b) => b.key) }), ask(o));
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  const confirms = seen.filter((s) => /^I heard:/.test(s.prompt));
  assert.ok(confirms.length > 0 && confirms.every((s) => s.buttons?.join() === 'yes,no'));
  assert.ok(!confirms.some((s) => /Saraswati Nagar|refund of my fee|bank/.test(s.prompt)), 'addresses / reasons / payment wait for the summary');
  assert.deepEqual(seen.find((s) => /Is everything correct/.test(s.prompt)).buttons, ['yes', 'no', 'change']);
});

// "Draft an affidavit" → "Name correction" or "EWS income declaration" (2026-12-12).
test('home affidavit choice: name correction or EWS income declaration, each straight to its questions', async () => {
  const name = fakeIo(familyFor('nameAffidavit').script.en.slice(2));
  const r1 = await runInterview(name, { today, choice: 'affidavit:name' });
  assert.equal(r1.kind, 'nameAffidavit');
  assert.equal(r1.outcome, 'ready');
  const ews = fakeIo(familyFor('ewsAffidavit').script.en.slice(2));
  const r2 = await runInterview(ews, { today, choice: 'affidavit:ews' });
  assert.equal(r2.kind, 'ewsAffidavit');
  assert.equal(r2.outcome, 'ready');
  assert.ok(ews.said.some((x) => /EWS income and assets affidavit/.test(x)));
  assert.equal(r2.fields.familyIncome.amount, 360000);
  // The two options in 5 languages; others English.
  for (const l of ['hi', 'mr', 'te', 'kn']) {
    for (const k of ['choiceAffName', 'choiceAffEws', 'choiceAffWhich', 'chosenAffidavitEws']) assert.notEqual(t(l, k), t('en', k), `${l}.${k}`);
  }
  assert.equal(t('ta', 'choiceAffEws'), 'EWS income declaration');
});

// Finale day: silence became "someone owes you money", and "So, what should I do now?" the
// lawyer / 15100 screen. Both are asked again now, in every mode and from both start buttons.
for (const [mode, make] of MODES)
  for (const choice of ['notice', null])
    test(`no story (${mode}, ${choice ?? 'not sure'}): asked again, then the real story is used`, async () => {
      const { opts, calls } = make();
      const io = fakeIo(['you', 'Thank you.', 'So, what should I do now?', 'So what should I do now, please help me', 'my college is not refunding my fees']);
      const r = await runInterview(io, { today, choice, ...opts });
      assert.equal(r.outcome, 'aborted'); // the answers ran out at the next question
      assert.ok(io.asked.includes(t('en', 'confirm_owed')), io.asked.join(' | '));
      assert.equal(io.asked.filter((p) => p === t('en', 'confirm_owed')).length, 1);
      assert.ok(!io.said.includes(t('en', 'emergency')) && !io.said.includes(t('en', 'consultIntro')));
      if (calls) assert.equal(calls.length, 0);
    });
