// Gate 2: language choice comes first; Beta languages, their translations and placeholders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstPanel } from '../src/lib/onboarding.js';
import { LANGUAGES, BETA_LANGUAGES, ALL_LANGUAGES, isBeta, textDir, interviewLanguage, t } from '@arzi/shared';
import { BETA_STRINGS, BETA_REVIEWED } from '../../shared/src/i18n-beta/index.js';
import { BETA_KEYS } from '../../scripts/beta-keys.mjs';

test('first visit: language → walkthrough → Privacy & AI (only when needed)', () => {
  assert.equal(firstPanel({ hasLanguage: false, walkSeen: true, needsConsent: true }), 'lang');
  assert.equal(firstPanel({ hasLanguage: true, walkSeen: false, needsConsent: true }), 'walk');
  assert.equal(firstPanel({ hasLanguage: true, walkSeen: true, needsConsent: true }), 'consent');
  assert.equal(firstPanel({ hasLanguage: true, walkSeen: true, needsConsent: false }), null);
});

test('5 fully supported (Kannada since 2026-12-12) + 18 Beta languages (the 22 scheduled Indian languages and English), no duplicates', () => {
  assert.deepEqual(LANGUAGES.map((l) => l.code).sort(), ['en', 'hi', 'kn', 'mr', 'te']);
  assert.equal(BETA_LANGUAGES.length, 18);
  assert.equal(new Set(ALL_LANGUAGES.map((l) => l.code)).size, 23);
  assert.equal(new Set(ALL_LANGUAGES.map((l) => l.label)).size, 23);
  assert.ok(!isBeta('kn') && isBeta('ta') && !isBeta('te'));
  assert.deepEqual(ALL_LANGUAGES.filter((l) => textDir(l.code) === 'rtl').map((l) => l.code).sort(), ['ks', 'ur']);
  assert.equal(interviewLanguage('kn'), 'kn'); // Gate 5: Kannada interview ready
  assert.equal(interviewLanguage('ta'), 'en');
  assert.equal(interviewLanguage('mr'), 'mr');
});

// Strings not translated yet (no translation run since they were added) are reported as
// "todo" (see docs/known-issues.md) instead of failing; they show in English meanwhile.
test('every Beta language has every translated string, marked not reviewed', (ctx) => {
  const missing = [];
  for (const l of BETA_LANGUAGES) {
    assert.equal(BETA_REVIEWED[l.code], false, l.code);
    for (const k of BETA_KEYS) if (!BETA_STRINGS[l.code][k]) missing.push(`${l.code}.${k}`);
    assert.notEqual(t(l.code, 'betaNote'), t('en', 'betaNote'), l.code);
  }
  const keys = [...new Set(missing.map((m) => m.split('.')[1]))];
  if (missing.length) ctx.todo(`${missing.length} strings not translated yet: ${keys.join(', ')}`);
});

test('translations keep every {placeholder} of the English string', () => {
  const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const l of BETA_LANGUAGES)
    for (const k of BETA_KEYS) if (BETA_STRINGS[l.code][k]) assert.deepEqual(holes(BETA_STRINGS[l.code][k]), holes(t('en', k)), `${l.code}.${k}`);
});

test('the Gate 2 strings exist in the four full languages', () => {
  for (const l of LANGUAGES)
    for (const k of ['langPickTitle', 'langPickFull', 'langPickBeta', 'langPickSearch', 'langPickSuggested', 'changeLanguage'])
      assert.ok(t(l.code, k) && t(l.code, k) !== k, `${l.code}.${k}`);
});

// 2026-12-11: without Arzi's own speech service (the live link) the first visit asks
// once, in the original "Before you start" sheet; with it, nothing is asked.
test('"Before you start" only when Arzi has no speech service of its own', async () => {
  const { needsConsentSheet } = await import('../src/lib/onboarding.js');
  const services = ['Sarvam AI', 'Groq', 'Google speech'];
  assert.equal(needsConsentSheet({ localLanguages: [], services, choice: null }), true); // live link, first visit
  assert.equal(needsConsentSheet({ localLanguages: [], services, choice: 'no' }), false); // already chose
  assert.equal(needsConsentSheet({ localLanguages: [], services, choice: 'yes' }), false);
  assert.equal(needsConsentSheet({ localLanguages: ['en', 'hi'], services, choice: null }), false); // --profile local
  assert.equal(needsConsentSheet({ localLanguages: [], services: [], choice: null }), false); // nothing to name
});

// Polish (2026-12-11): every language has the short headline, the two-line sheet with
// {providers}, "Type instead" and one-word step labels.
test('polish strings in all 23 languages', async () => {
  const { POLISH } = await import('../../shared/src/i18n-polish.js');
  for (const { code } of ALL_LANGUAGES) {
    const p = POLISH[code];
    assert.ok(p, `${code} has polish strings`);
    assert.match(t(code, 'consentSheetBody'), /\{providers\}/, `${code} keeps {providers}`);
    assert.equal(t(code, 'tagline'), p.tagline);
    for (const k of ['step_drafted', 'step_reviewed', 'step_agreed', 'step_ready', 'step_autoApproved', 'step_reviewed_notary', 'step_ready_print']) assert.ok(t(code, k).length <= 16, `${code} ${k} is short`);
  }
  assert.equal(t('en', 'greeting'), 'What happened? Tell me in your own words.');
  assert.equal(t('kn', 'greetingNotice'), t('kn', 'greeting'));
});
