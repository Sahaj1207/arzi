// Whisper invents words for silence; the "no speech" score tells (scores measured on the real service).
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.ARZI_IGNORE_DOTENV = '1';
const { spokenText } = await import('../src/providers/groq.js');
const r = (...s) => ({ text: s.map((x) => x[0]).join(''), segments: s.map(([text, no_speech_prob]) => ({ text, no_speech_prob })) });

test('silence, hiss, hum and a click give no words', () => {
  for (const x of [[' you', 0.701], [' .', 0.2], [' प्यार', 0.2], [' प्रशिक्क पर परकार नहीं होता', 0.461], [' प्रस्तुति प्रस्तुति', 0.199]]) assert.equal(spokenText(r(x)), '');
});
test('speech stays, also quiet single words; yes and no always', () => {
  for (const [t, p] of [[' Change.', 0.145], [' Pune.', 0.134], [' My landlord has not returned my deposit.', 0.02], [' Yes.', 0.3], [' No.', 0.5]]) assert.equal(spokenText(r([t, p])), t.trim());
  assert.equal(spokenText(r([' My landlord kept my deposit.', 0.01], [' Thank you.', 0.6])), 'My landlord kept my deposit.');
});
test('an answer without scores is used as it is', () => assert.equal(spokenText({ text: 'twenty thousand rupees' }), 'twenty thousand rupees'));
