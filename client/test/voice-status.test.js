// The footer's one line: where the voice really goes, short and in the chosen language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voiceStatus } from '../src/lib/voiceStatus.js';

test('footer voice line matches what is really used', () => {
  // Live link, "Type instead", before and during an interview.
  assert.equal(voiceStatus('en', { chain: ['groq'] }), 'Voice: typing, nothing sent');
  assert.equal(voiceStatus('en', { chain: ['groq'], engine: 'keyboard' }), 'Voice: typing, nothing sent');
  assert.equal(voiceStatus('en', { chain: ['groq'], onDevice: true }), 'Voice: on this phone, nothing sent');
  // Accept & continue.
  assert.equal(voiceStatus('en', { chain: ['sarvam', 'groq'], consent: 'yes' }), 'Voice: Sarvam AI → Groq');
  assert.equal(voiceStatus('en', { chain: ['sarvam', 'groq'], consent: 'yes', engine: 'server', current: 'groq' }), 'Voice: Groq');
  assert.equal(voiceStatus('en', { chain: ['groq'], consent: 'yes', failed: true }), 'Voice: Google speech (in Chrome)');
  assert.equal(voiceStatus('en', { consent: 'yes' }), 'Voice: Google speech (in Chrome)');
  // Local profile, no keys.
  assert.equal(voiceStatus('en', { local: true }), 'Voice: Arzi’s server, not stored');
  assert.equal(voiceStatus('en', { local: true, engine: 'keyboard' }), 'Voice: typing, nothing sent');
  // In the chosen language.
  assert.equal(voiceStatus('hi', {}), 'आवाज़: टाइपिंग, कुछ नहीं भेजा जाता');
  assert.equal(voiceStatus('hi', { chain: ['groq'], consent: 'yes' }), 'आवाज़: Groq');
});
