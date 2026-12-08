// Gate 5: a Beta language whose interview is ready (Kannada) runs the whole interview
// in that language, with a keypad for amounts and a date picker for dates; the others
// still run it in English ("Questions are in English for now").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERVIEW_READY_BETA,
  interviewLanguage,
  stringKeys,
  t,
  KIND_IDS,
  fieldsFor,
} from '@arzi/shared';
import { draftFromTemplates } from '@arzi/shared/drafting/index';
import { BETA_STRINGS } from '../../shared/src/i18n-beta/index.js';
import { runInterview } from '../src/conversation/interview.js';
import { SAMPLE_SCRIPT } from '../src/demo/sampleScript.js';

const today = new Date(2026, 10, 27);

test('interview-ready Beta languages have every string, label and question', () => {
  for (const code of INTERVIEW_READY_BETA) {
    const own = BETA_STRINGS[code] ?? {};
    const missing = stringKeys('en').filter((k) => !own[k]);
    assert.deepEqual(missing, [], `${code}: untranslated strings`);
    for (const kind of KIND_IDS)
      for (const f of fieldsFor(kind)) {
        assert.ok(own[`l.${f.id}`], `${code}: label for ${f.id}`);
        assert.ok(own[`q.${f.id}`], `${code}: question for ${f.id}`);
      }
    for (const k of stringKeys('en')) {
      const want = (t('en', k).match(/\{\w+\}/g) ?? []).sort().join();
      const got = (own[k]?.match(/\{\w+\}/g) ?? []).sort().join();
      assert.equal(got, want, `${code}.${k}: placeholders`);
    }
  }
});

test('Kannada runs its own interview; other Beta languages still use English', () => {
  assert.equal(interviewLanguage('kn'), 'kn');
  assert.equal(interviewLanguage('ta'), 'en');
  assert.equal(interviewLanguage('hi'), 'hi');
});

// Like the real UI: typed answers; keypad / date picker answers arrive as plain English.
function fakeIo(answers, lang) {
  const queue = [...answers];
  const io = {
    lang,
    said: [],
    asked: [],
    getLang: () => io.lang,
    setLang: (l) => (io.lang = l),
    say: async (text) => io.said.push(text),
    update: () => {},
    ask: async ({ prompt, parse, keyboard, input }) => {
      io.asked.push({ prompt, keyboard, input });
      for (;;) {
        if (queue.length === 0) return { status: 'aborted' };
        const text = queue.shift();
        const value = await parse(text);
        if (value !== null) return { status: 'answer', text, value, via: 'keyboard' };
      }
    },
  };
  return io;
}

test('a deposit notice in Kannada: questions in Kannada, keypad and date picker, Kannada summary', async () => {
  const io = fakeIo(
    [
      'ನಾನು ಎರಡು ತಿಂಗಳ ಹಿಂದೆ ಪಿಜಿ ಖಾಲಿ ಮಾಡಿದೆ ಆದರೆ ಮಾಲೀಕರು ನನ್ನ ಸೆಕ್ಯುರಿಟಿ ಡೆಪಾಸಿಟ್ ಹಿಂದಿರುಗಿಸಿಲ್ಲ',
      'ಹೌದು',
      'ಪ್ರಿಯಾ ಶರ್ಮಾ', 'ಹೌದು',
      'ರೂಮ್ 12, ಶಾಂತಿ ಪಿಜಿ, ಜಯನಗರ, ಬೆಂಗಳೂರು 560041',
      'ರಾಜೇಶ್ ಗುಪ್ತಾ', 'ಹೌದು',
      'ಅದೇ',
      '25000', 'ಹೌದು', // keypad
      '15 September 2026', 'ಹೌದು', // date picker
      '30 September 2026', 'ಹೌದು',
      'ಹೌದು',
    ],
    'kn',
  );
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  assert.equal(r.lang, 'kn');
  assert.equal(r.kind, 'deposit');
  assert.deepEqual(r.fields.depositAmount, { amount: 25000 });
  assert.deepEqual(r.fields.movedOutDate, { iso: '2026-09-15', precision: 'day' });
  assert.equal(r.fields.landlordAddress.same, true);
  // Questions were in Kannada; the amount had a keypad and the dates a date picker.
  assert.ok(io.asked.some((a) => a.prompt.includes('ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರೇನು')));
  assert.equal(io.asked.find((a) => a.prompt.includes('ಡೆಪಾಸಿಟ್ ಕೊಟ್ಟಿದ್ದೀರಿ'))?.input, 'amount');
  assert.equal(io.asked.find((a) => a.prompt.includes('ಖಾಲಿ ಮಾಡಿದಿರಿ'))?.input, 'date');
  assert.ok(io.asked.some((a) => /ಎರಡು ಐದು ಸೊನ್ನೆ/.test(a.prompt)), 'amount read back digit by digit in Kannada');
  // Notice in English (template), summary in Kannada.
  const { notice, summary } = draftFromTemplates({ fields: r.fields, lang: 'kn', kind: 'deposit', today });
  assert.match(notice, /LEGAL NOTICE|Legal Notice/i);
  assert.match(summary, /ಲೀಗಲ್ ನೋಟಿಸ್/);
  assert.match(summary, /₹25,000/);
});

test('the Kannada sample case script runs to the end (no keypad in the scripted sample)', async () => {
  const io = fakeIo(SAMPLE_SCRIPT.kn, 'kn');
  io.scripted = true;
  const r = await runInterview(io, { today });
  assert.equal(r.outcome, 'ready');
  assert.ok(io.asked.every((a) => !a.input));
});
