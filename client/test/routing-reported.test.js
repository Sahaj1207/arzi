// The three phrases testers reported getting a "can't" answer for, in both modes:
// "Use without AI" (keywords only) and AI mode (keywords first; the AI classifier
// only when the keywords find nothing). Plus the same in Hindi, Marathi, Telugu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectIntent, familyFor } from '@arzi/shared';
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
    'notary for EWS certificate': { intent: 'other', category: 'certificate' },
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
  for (const text of ['notary for EWS certificate', 'EWS प्रमाणपत्र के लिए नोटरी', 'उत्पन्न दाखला हवा आहे', 'ఈడబ్ల్యూఎస్ సర్టిఫికెట్ కోసం నోటరీ']) {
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

  test(`${mode}: "notary for EWS certificate" → explained, name affidavit offered, consultation summary`, async () => {
    const { opts, calls } = setup();
    const io = fakeIo(['notary for EWS certificate', 'no', 'yes']);
    const r = await runInterview(io, { today, ...opts });
    assert.equal(r.outcome, 'consult');
    assert.equal(r.category, 'certificate');
    assert.equal(r.send, true);
    assert.ok(io.said.some((s) => /cannot issue certificates.*EWS affidavit is coming soon/.test(s)));
    assert.ok(io.asked.some((p) => /name affidavit/.test(p)));
    assert.ok(!io.said.some((s) => /needs a lawyer’s advice/.test(s)), 'no plain "can\'t"');
    if (calls) assert.equal(calls.length, 0, 'keywords already sorted it: the AI is not asked');

    // "Yes, my name differs" → the name affidavit instead.
    const io2 = fakeIo(['notary for EWS certificate', 'yes', 'yes', ...familyFor('nameAffidavit').script.en.slice(2)]);
    const r2 = await runInterview(io2, { today, ...opts });
    assert.equal(r2.outcome, 'ready');
    assert.equal(r2.kind, 'nameAffidavit');
  });
}
