// Fixes found by testing the live site at phone size (2026-12-12): date order, salary skips
// the payment question, one-tap summary, "Fix your details" count, quoted answers, wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInterview, runCorrection } from '../src/conversation/interview.js';
import { ask } from '../src/voice/ask.js';
import { ALL_LANGUAGES, LANGUAGES, fieldsFor, familyFor, t, parseOwnWork, dateProblem, indianScripts } from '@arzi/shared';
import { draftFromTemplates, approvedSummary, CHECK_LINE } from '@arzi/shared/drafting/index';

const DEPOSIT_OK = {
  tenantName: { text: 'Ramesh Kumar' },
  tenantAddress: { text: '12 MG Road, Pune 411038' },
  landlordName: { text: 'Suresh Sharma' },
  landlordAddress: { text: '4 FC Road, Pune 411004' },
  depositAmount: { amount: 20000 },
  movedOutDate: { iso: '2026-03-15', precision: 'day' },
  dueDate: { kind: 'date', iso: '2026-04-15', precision: 'day' },
};
const today = new Date(2026, 11, 12);
function fakeIo(answers, { lang = 'en', typing = false } = {}) {
  const queue = [...answers];
  const io = {
    lang, said: [], asked: [], prefaces: [], buttons: [], view: {},
    getLang: () => io.lang,
    setLang: (l) => (io.lang = l),
    isTyping: () => typing,
    say: async (x) => io.said.push(x),
    update: (p) => Object.assign(io.view, p),
    ask: async ({ prompt, preface = '', parse, buttons }) => {
      io.asked.push(prompt);
      io.prefaces.push(preface);
      io.buttons.push((buttons ?? []).map((b) => b.key));
      for (;;) {
        if (!queue.length) return { status: 'aborted' };
        const text = queue.shift();
        const value = await parse(text);
        if (value !== null) return { status: 'answer', text, value, via: 'voice' };
      }
    },
  };
  return io;
}
const DEPOSIT = (due) => [
  'My landlord has not returned my security deposit', 'yes', 'Ramesh Kumar', 'yes', '12 MG Road, Pune 411038',
  'Suresh Sharma', 'yes', 'same', 'twenty thousand', 'yes', '15 March 2026', 'yes', ...due, 'yes',
];
const BEFORE_MOVED = 'That date is before you moved out. Is it right?';
const BEFORE_GIVEN = 'That date is before you gave the money. Is it right?';

test('date check (deposit): earlier than the move-out date → asked once; Yes keeps it, No asks again', async () => {
  let io = fakeIo(DEPOSIT(['1 February 2026', 'yes', 'yes']));
  let out = await runInterview(io, { today });
  assert.equal(out.outcome, 'ready');
  assert.equal(out.fields.dueDate.iso, '2026-02-01');
  assert.equal(io.asked.filter((x) => x === BEFORE_MOVED).length, 1);

  io = fakeIo(DEPOSIT(['1 February 2026', 'yes', 'no', '15 April 2026', 'yes']));
  out = await runInterview(io, { today });
  assert.equal(out.fields.dueDate.iso, '2026-04-15');
  assert.equal(io.asked.filter((x) => x === BEFORE_MOVED).length, 1);

  io = fakeIo(DEPOSIT(['15 April 2026', 'yes']));
  await runInterview(io, { today });
  assert.ok(!io.asked.includes(BEFORE_MOVED), 'a normal date is not questioned');
});

test('date check (loan): a promised date before the money was given', async () => {
  const io = fakeIo([
    'I lent money to my friend and he has not returned it', 'yes', 'Ramesh Kumar', 'yes', '12 MG Road, Pune 411038',
    'Suresh Sharma', 'yes', 'same', 'twenty thousand', 'yes', '15 March 2026', 'yes', '1 March 2026', 'no', '1 June 2026', 'cash', 'yes',
  ]);
  const out = await runInterview(io, { today });
  assert.equal(out.outcome, 'ready');
  assert.equal(out.fields.promisedDate.iso, '2026-06-01');
  assert.equal(io.asked.filter((x) => x === BEFORE_GIVEN).length, 1);
});

test('date check compares only as exactly as both dates are known', () => {
  const moved = { iso: '2026-03-15', precision: 'day' };
  assert.equal(dateProblem('deposit', { movedOutDate: moved, dueDate: { kind: 'date', iso: '2026-03-01', precision: 'month' } }), null);
  assert.equal(dateProblem('deposit', { movedOutDate: moved, dueDate: { kind: 'duration', unit: 'month', value: 9, sinceIso: '2026-03-12' } }), null);
  assert.ok(dateProblem('deposit', { movedOutDate: moved, dueDate: { kind: 'duration', unit: 'month', value: 10, sinceIso: '2026-02-12' } }));
  assert.equal(dateProblem('loan', { loanDate: moved, promisedDate: { kind: 'none' } }), null);
});

const OWED = (reason, rest) => [
  'My company has not paid my salary', 'yes', 'Neha Kulkarni', 'yes', '14 Saraswati Nagar, Pune 411038', 'Sai Packaging', 'yes',
  'Plot 9, Bhosari, Pune 411026', 'forty thousand', 'yes', reason, '31 August 2026', 'yes', 'no', ...rest,
];
const HOW_PAID = fieldsFor('owed').find((f) => f.id === 'paymentMode').question.en;

test('salary as the reason skips "How did you pay them"; it can still be changed in the summary', async () => {
  let io = fakeIo(OWED('my salary for March and April', ['yes']));
  let out = await runInterview(io, { today });
  assert.equal(out.outcome, 'ready');
  assert.deepEqual(out.fields.paymentMode, { mode: 'work' });
  assert.ok(!io.asked.includes(HOW_PAID));
  assert.match(io.prefaces.at(-1), /For my work/);

  io = fakeIo(OWED('my salary for March and April', ['change how it was paid', 'cash', 'yes']));
  out = await runInterview(io, { today });
  assert.ok(io.asked.includes(HOW_PAID), 'asks this notice’s own question');
  assert.equal(out.fields.paymentMode.mode, 'cash');

  // Not clearly work: asked as before.
  io = fakeIo(OWED('the refund of my college fee', ['by cash', 'yes']));
  out = await runInterview(io, { today });
  assert.ok(io.asked.includes(HOW_PAID));

  // The reason is corrected to something else: the filled-in mode is asked, not kept.
  io = fakeIo(OWED('my salary for March and April', ['change the reason', 'the refund of my college fee', 'by cash', 'yes']));
  out = await runInterview(io, { today });
  assert.equal(out.fields.paymentMode.mode, 'cash');
});

test('"for my work" is recognised in every supported language, refunds and advances are not', () => {
  for (const s of ['my salary for March', 'wages for two months', 'payment for my design work', 'मार्च की मेरी तनख्वाह', 'मेरे काम के पैसे', 'मार्चचा माझा पगार', 'మార్చి నెల నా జీతం', 'ಮಾರ್ಚ್ ತಿಂಗಳ ನನ್ನ ಸಂಬಳ'])
    assert.equal(parseOwnWork(s), true, s);
  for (const s of ['a refund of my college fee', 'advance I gave a contractor for work', 'कॉलेज फीस का रिफंड', 'కాలేజీ ఫీజు రీఫండ్', 'the booking of a hotel room', ''])
    assert.equal(parseOwnWork(s), false, s);
});

test('final summary is ONE question with Yes / No / Change: the details are read before it, once', async () => {
  const io = fakeIo(DEPOSIT(['15 April 2026', 'yes']));
  await runInterview(io, { today });
  assert.equal(io.asked.at(-1), t('en', 'summaryAsk'));
  assert.deepEqual(io.buttons.at(-1), ['yes', 'no', 'change']);
  assert.match(io.prefaces.at(-1), /Ramesh Kumar.*₹20,000.*15 March 2026/);
  assert.ok(!io.said.some((x) => x.includes('₹20,000')), 'nothing is read without buttons');

  // The voice loop says the preface once; a repeat is the short question only.
  const spoken = [];
  const heard = [{ status: 'silence' }, { status: 'ok', text: 'yes' }];
  const r = await ask({ prompt: 'OK?', preface: 'All details.', lang: 'en', provider: { listen: async () => heard.shift() }, speak: async (x) => spoken.push(x) });
  assert.equal(r.status, 'answer');
  assert.equal(spoken[0], 'All details. OK?');
  assert.doesNotMatch(spoken[1], /All details/);
});

test('"Fix your details" counts this document’s own fields, and "Change a detail" asks that field first', async () => {
  const owed = familyFor('owed').sample.en.fields;
  let io = fakeIo(['yes']);
  await runCorrection(io, { fields: owed, kind: 'owed', today });
  assert.equal(io.view.kind, 'owed');
  assert.equal(fieldsFor(io.view.kind).length, 9);

  io = fakeIo(['fifty thousand', 'yes', 'yes']);
  const out = await runCorrection(io, { fields: owed, kind: 'owed', startWith: 'owedAmount', today });
  assert.equal(io.asked[0], fieldsFor('owed').find((f) => f.id === 'owedAmount').question.en);
  assert.equal(out.fields.owedAmount.amount, 50000);

  io = fakeIo(['the amount', 'fifty thousand', 'yes', 'yes']);
  await runCorrection(io, { fields: owed, kind: 'owed', startWith: 'which', today });
  assert.equal(io.asked[0], t('en', 'whichField'));
});

test('typing: "type it again", never "say it again"', async () => {
  const answers = ['My landlord has not returned my security deposit', 'yes', 'Ramesh Kumar', 'no', 'Ramesh Kumar'];
  const typed = fakeIo(answers, { typing: true });
  await runInterview(typed, { today });
  assert.match(typed.asked.at(-2), /^Okay, please type it again\./);
  const voice = fakeIo(answers);
  await runInterview(voice, { today });
  assert.match(voice.asked.at(-2), /^Okay, please say it again\./);
  for (const { code } of LANGUAGES) {
    assert.notEqual(t(code, 'notUnderstoodTyped'), t(code, 'notUnderstood'), code);
    if (code !== 'en') assert.notEqual(t(code, 'notUnderstoodTyped'), t('en', 'notUnderstoodTyped'), code);
  }
});

test('the citizen’s free answers are quoted in the notice and the summary, in every language', () => {
  const owed = familyFor('owed');
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const fields = { ...owed.sample[lang].fields, owedPromise: { kind: 'text', text: 'they promised to pay by "end of October".' } };
    const d = draftFromTemplates({ fields, lang, kind: 'owed', today });
    assert.match(d.notice, /In this regard, the following was promised or stated: “they promised to pay by ’end of October’”\./);
    assert.match(d.notice, /towards “[^”]+”\./);
    assert.match(d.summary, /: “they promised to pay by ’end of October’”/);
    assert.ok(d.summary.includes(`“${fields.owedReason.text}”`), lang);
  }
  for (const kind of ['nameAffidavit', 'ewsAffidavit']) {
    const fields = familyFor(kind).sample.en.fields;
    const d = draftFromTemplates({ fields, lang: 'en', kind, today });
    assert.ok(d.notice.includes(`for “${fields.purpose.text}”`), kind);
    assert.ok(d.summary.includes(`for “${fields.purpose.text}”`), kind);
  }
});

test('after approval the summary says the notice HAS been checked; a sample never claims it', () => {
  for (const [lang, [before, after]] of Object.entries(CHECK_LINE)) {
    const kinds = { deposit: DEPOSIT_OK, ...(lang === 'kn' ? {} : { owed: familyFor('owed').sample[lang].fields }) };
    for (const [kind, fields] of Object.entries(kinds)) {
      const { summary } = draftFromTemplates({ fields, lang, kind, today });
      assert.ok(summary.endsWith(before), `${lang} ${kind}: old line before approval`);
      const approved = approvedSummary(summary);
      assert.ok(approved.endsWith(after) && !approved.includes(before), `${lang} ${kind}`);
      const sample = approvedSummary(summary, { sample: true });
      assert.ok(!sample.includes(after) && sample.endsWith(t(lang, 'sampleAutoApproved')), `${lang} ${kind} sample`);
    }
  }
});

test('lane 2 promises no consultation, and points to 15100, in every language', () => {
  for (const { code } of LANGUAGES) {
    for (const k of ['consultIntro', 'consultSavedNote']) assert.match(t(code, k), /15100/, `${code}.${k}`);
  }
  for (const k of ['consultIntro', 'consultSavedNote', 'consultNext1']) assert.doesNotMatch(t('en', k), /before (your|a free) consultation|will read|advocate reads/);
});

test('new lines exist in all 23 languages; names in another script are recognised', () => {
  for (const { code } of ALL_LANGUAGES)
    for (const k of ['changeDetail', 'footVoice', 'footTyping', 'footOnDevice', 'footArzi']) {
      assert.ok(code === 'en' || t(code, k) !== t('en', k), `${code}.${k}`);
      if (k === 'footVoice') assert.match(t(code, k), /\{how\}/);
    }
  assert.deepEqual(indianScripts('I, रमेश, residing at హైదరాబాద్'), ['Devanagari', 'Telugu']);
  assert.deepEqual(indianScripts('₹1,00,000 “quoted” – Ramesh'), []);
});

test('"Better accuracy" box: without Sarvam only the voice goes out; no legal claim; every language', () => {
  for (const { code } of ALL_LANGUAGES) {
    assert.match(t(code, 'betterBodySpeech'), /\{providers\}/, code);
    if (code !== 'en') for (const k of ['betterBodySpeech', 'betterKeepOff', 'betterIsOff', 'betterOff', 'consentSheetDpdp']) assert.notEqual(t(code, k), t('en', k), `${code}.${k}`);
    assert.match(t(code, 'consentSheetDpdp'), /2023/, code);
  }
  assert.doesNotMatch(t('en', 'betterBodySpeech'), /answers|English letters/);
  assert.match(t('en', 'betterOff'), /this device/);
  assert.doesNotMatch(t('en', 'consentSheetDpdp'), /in line with/);
});
