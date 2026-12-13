// How loud an answer must be before the recorder counts it as speech.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speechLevel, QUIET_ROOM, NOISE_CAP } from '../src/voice/serverStt.js';

test('a soft voice counts in a quiet room; room noise does not count in a noisy one', () => {
  assert.ok(0.015 > speechLevel(QUIET_ROOM)); // soft voice (was dropped: the bar was 0.025)
  assert.ok(QUIET_ROOM < speechLevel(QUIET_ROOM));
  assert.ok(0.02 < speechLevel(NOISE_CAP)); // a busy hall is not mistaken for speech
});
