// Tester bug (Android Chrome, browser speech, no AI): "yes" at every "Is that right?"
// was heard as nothing and the question looped. Short answers must be captured, and a
// yes/no question must never loop: one voice try, then the Yes / No buttons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseYesNo, parseFieldAnswer, familyFor } from '@arzi/shared';
import { ask } from '../src/voice/ask.js';
import { createBrowserStt } from '../src/voice/browserStt.js';

// A fake Web Speech recogniser that plays one scripted session per start():
// a list of [delayMs, transcript, isFinal] events, then "end".
function fakeRecognition(sessions) {
  const queue = [...sessions];
  return class {
    start() {
      const events = queue.shift() ?? [];
      let t = 0;
      for (const [delay, text, isFinal] of events) {
        t += delay;
        setTimeout(() => {
          const alt = [{ transcript: text, confidence: isFinal ? 0.9 : 0 }];
          alt.isFinal = isFinal;
          this.onresult?.({ resultIndex: 0, results: [alt] });
        }, t);
      }
      setTimeout(() => this.onend?.(), t + 30);
    }
    abort() {}
  };
}

const withRecognition = async (sessions, fn) => {
  globalThis.window = { SpeechRecognition: fakeRecognition(sessions) };
  try {
    return await fn();
  } finally {
    delete globalThis.window;
  }
};
const acceptEarly = (x) => x.split(/\s+/).length <= 4 && parseYesNo(x) !== null;

test('Android: "yes" that only ever arrives as an interim result is kept (not silence)', async () => {
  const r = await withRecognition([[[50, 'yes', false]]], () => createBrowserStt().listen({ lang: 'en', silenceMs: 2000 }));
  assert.deepEqual([r.status, r.text], ['ok', 'yes']);
});

test('a one-word answer is accepted the moment it is recognised, in 4 languages', async () => {
  for (const [lang, word] of [['en', 'yes'], ['hi', 'हाँ'], ['hi', 'haan'], ['mr', 'हो'], ['te', 'అవును'], ['en', 'no']]) {
    const started = Date.now();
    // The recogniser would only end after 1.5 s; the answer must not wait for that.
    const r = await withRecognition([[[40, word, false], [1500, `${word} `, false]]], () =>
      createBrowserStt().listen({ lang, silenceMs: 3000, acceptEarly }),
    );
    assert.equal(r.status, 'ok', word);
    assert.equal(r.text, word, word);
    assert.ok(Date.now() - started < 1000, `${word} accepted early`);
    assert.notEqual(parseYesNo(r.text), null, word);
  }
});

test('"ho" (2 letters) is a full answer, not "too short"', async () => {
  const r = await withRecognition([[[30, 'ho', true]]], () => createBrowserStt().listen({ lang: 'mr', silenceMs: 2000, acceptEarly }));
  assert.equal(r.status, 'ok');
});

test('a yes/no question never loops: after one failed try it hands over to the buttons', async () => {
  for (const failure of [{ status: 'silence', text: '' }, { status: 'unclear', text: 'h' }, { status: 'ok', text: 'banana' }]) {
    const spoken = [];
    let listens = 0;
    const r = await ask({
      prompt: 'I heard: Priya Sharma. Is that right? Say yes or no.',
      lang: 'en',
      provider: { listen: async () => (listens++, failure) },
      speak: async (x) => spoken.push(x),
      parse: parseYesNo,
      oneTry: true,
    });
    assert.deepEqual(r, { status: 'keyboard', reason: 'tapButtons' }, failure.status);
    assert.equal(listens, 1, 'asked by voice only once');
    assert.ok(!spoken.some((x) => /did not hear anything/.test(x)), 'no "let me ask again"');
  }
});

test('"written in caps" is not accepted as the other spelling of a name', () => {
  const field = familyFor('nameAffidavit').fields.find((f) => f.id === 'variantName');
  for (const x of ['written in caps', 'it is in capital letters', 'spelling is different', 'स्पेलिंग अलग है']) {
    assert.equal(parseFieldAnswer(field, x), null, x);
  }
  assert.deepEqual(parseFieldAnswer(field, 'N. P. Cheranthi'), { text: 'N. P. Cheranthi' });
  assert.match(field.question.en, /N\. P\. Cheranthi instead of Naa Peru Cheranthi/);
});

test('the affidavit asks only the essential questions', () => {
  const asked = familyFor('nameAffidavit').fields.filter((f) => !f.auto).map((f) => f.id);
  assert.deepEqual(asked, ['fullName', 'correctDocument', 'variantName', 'variantDocument', 'relative', 'age', 'address', 'purpose']);
});
