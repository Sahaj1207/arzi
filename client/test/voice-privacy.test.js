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

test('privacy chip names the service actually used', async () => {
  const { privacyChip } = await import('../src/voice/speechProvider.js');
  const { t } = await import('@arzi/shared');
  const say = (...a) => { const c = privacyChip(...a); return t('en', c.key, c.vars); };
  assert.equal(say('server', 'groq', ['sarvam', 'groq']), 'Sent to Groq (you turned this on)');
  assert.equal(say('server', 'sarvam'), 'Sent to Sarvam AI (you turned this on)');
  assert.equal(say('server', null, ['groq']), 'Sent to Groq (you turned this on)'); // Sarvam set aside
  assert.equal(say('arzi'), 'Processed by Arzi, not stored');
  assert.equal(say('ondevice'), 'Voice stays on this phone');
  assert.match(t('kn', privacyChip('server', 'groq').key, { provider: 'Groq' }), /^Groq /);
});
