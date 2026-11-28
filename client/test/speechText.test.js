import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupNumbersForSpeech, chunkForSpeech, prepareForSpeech } from '../src/voice/speechText.js';

test('pincodes and phone numbers are read in natural groups; amounts and years are left alone', () => {
  assert.equal(groupNumbersForSpeech('Kothrud, Pune 411038.'), 'Kothrud, Pune 4 1 1, 0 3 8.');
  assert.equal(groupNumbersForSpeech('हैदराबाद 500016 पर'), 'हैदराबाद 5 0 0, 0 1 6 पर');
  assert.equal(groupNumbersForSpeech('call 9876543210'), 'call 9 8 7 6 5, 4 3 2 1 0');
  assert.equal(groupNumbersForSpeech('₹25,000 on 15 September 2026, room 12'), '₹25,000 on 15 September 2026, room 12');
  assert.equal(groupNumbersForSpeech('₹150000'), '₹150000'); // an amount, not a pincode
});

test('long points become short chunks; a grouped pincode is never split', () => {
  const point =
    'Point 2. It says that you paid a security deposit of ₹25,000 for Room 12, Shanti PG, Kothrud, Pune 411038, that you moved out on 15 September 2026, and that the deposit has not been returned.';
  const chunks = prepareForSpeech(point);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((c) => c.length <= 140), JSON.stringify(chunks));
  assert.ok(chunks.some((c) => c.includes('4 1 1, 0 3 8')), 'pincode kept together');
  assert.equal(chunks.join(' ').replace(/,/g, ''), groupNumbersForSpeech(point).replace(/,/g, '').replace(/\s+/g, ' '));
});

test('short text stays one chunk; Devanagari sentence ends split', () => {
  assert.deepEqual(chunkForSpeech('Thank you.'), ['Thank you.']);
  assert.deepEqual(chunkForSpeech('पहला वाक्य। दूसरा वाक्य।', 12), ['पहला वाक्य।', 'दूसरा वाक्य।']);
});
