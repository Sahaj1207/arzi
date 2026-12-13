import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleSpeak, readingTime } from '../src/demo/sampleSpeak.js';

test('the sample speaks aloud, and waits to be read only when there is no voice', async () => {
  const said = [];
  const waits = [];
  const wait = async (ms) => waits.push(ms);
  const aloud = createSampleSpeak(async (text, lang) => (said.push([text, lang]), { spoken: true }), wait);
  assert.deepEqual(await aloud('What is your name?', 'en'), { spoken: true });
  assert.deepEqual(said, [['What is your name?', 'en']]);
  assert.equal(waits.length, 0);

  const silent = createSampleSpeak(async () => ({ spoken: false }), wait);
  assert.deepEqual(await silent('ನಿಮ್ಮ ಹೆಸರು ಏನು?', 'kn'), { spoken: true });
  assert.ok(waits[0] > 1000 && waits[0] <= readingTime('ನಿಮ್ಮ ಹೆಸರು ಏನು?'));
  assert.equal(readingTime('x'.repeat(500)), 5000); // a long summary never stalls the demo
});
