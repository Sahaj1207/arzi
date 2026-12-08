// Gate 4: with "Better accuracy" off, read-back uses only voices that run on the device.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice } from '../src/voice/tts.js';

const voices = [
  { name: 'Google हिन्दी', lang: 'hi-IN', localService: false },
  { name: 'Microsoft Kalpana', lang: 'hi-IN', localService: true },
  { name: 'Google US English', lang: 'en-US', localService: false },
];

test('default mode never picks a network voice', () => {
  assert.equal(pickVoice(voices, 'hi-IN', { allowRemote: false }).name, 'Microsoft Kalpana');
  assert.equal(pickVoice(voices, 'en-IN', { allowRemote: false }), null); // → on-screen highlighting
});

test('with Better accuracy on, the network voice may be used', () => {
  assert.equal(pickVoice(voices, 'hi-IN', { allowRemote: true }).name, 'Google हिन्दी');
});
