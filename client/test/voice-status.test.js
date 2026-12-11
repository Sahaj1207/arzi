// Footer status line names the voice path really in use (2026-12-11: it used to say
// "browser speech" even when, without AI, the person was typing).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voiceStatus } from '../src/lib/voiceStatus.js';

test('footer "Voice:" matches what is really used', () => {
  // Live link, Use without AI, before and during an interview.
  assert.equal(voiceStatus({ chain: ['groq'] }), 'on-device speech where the phone has it, else typing (AI not chosen: Privacy & AI to use Groq)');
  assert.equal(voiceStatus({ chain: ['groq'], engine: 'keyboard' }), 'typing (AI not chosen: Privacy & AI to use Groq)');
  assert.equal(voiceStatus({ chain: ['groq'], engine: 'ondevice' }), 'on-device speech (this phone) (AI not chosen: Privacy & AI to use Groq)');
  // Accept & continue.
  assert.equal(voiceStatus({ chain: ['sarvam', 'groq'], consent: 'yes' }), 'Sarvam → Groq → browser');
  assert.equal(voiceStatus({ chain: ['groq'], consent: 'yes', failed: true }), 'browser speech (Groq unavailable, switched automatically)');
  // Local profile, no keys.
  assert.equal(voiceStatus({ local: true }), "on-device speech, else Arzi's own speech, else typing");
  assert.equal(voiceStatus({ local: true, engine: 'arzi' }), "Arzi's own speech (not stored)");
  assert.doesNotMatch(voiceStatus({ chain: ['groq'] }), /browser speech/);
});
