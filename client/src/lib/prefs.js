// Small settings remembered in the browser. Storage can throw in some in-app
// browsers / private modes; then settings simply are not remembered.
const safe = (storage) => ({
  get(k) {
    try {
      return window[storage].getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      window[storage].setItem(k, v);
    } catch {
      /* not remembered */
    }
  },
});
const local = safe('localStorage');

// Reading speed for Arzi's voice (read-back "slower / faster"), kept on this device.
const RATE_KEY = 'arzi.speechRate';
export const RATE_MIN = 0.6;
export const RATE_MAX = 1.3;
export const RATE_DEFAULT = 0.92;
export function getRate() {
  const r = Number.parseFloat(local.get(RATE_KEY));
  return Number.isFinite(r) ? Math.min(RATE_MAX, Math.max(RATE_MIN, r)) : RATE_DEFAULT;
}
export function setRate(r) {
  const v = Math.round(Math.min(RATE_MAX, Math.max(RATE_MIN, r)) * 100) / 100;
  local.set(RATE_KEY, String(v));
  return v;
}

// The citizen's choice in the one-time "Before you start" sheet ("Accept & continue"
// or "Use without AI"), remembered on this device; changed under "Privacy & AI".
//   getAiChoice() → 'yes' | 'no' | null (not asked yet)
//   getAiConsent() → 'yes' | 'no' (not asked = no AI)
const AI_KEY = 'arzi.aiChoice';
export const getAiChoice = () => {
  const v = local.get(AI_KEY);
  return v === 'yes' || v === 'no' ? v : null;
};
export const getAiConsent = () => (getAiChoice() === 'yes' ? 'yes' : 'no');
export function setAiConsent(yes) {
  local.set(AI_KEY, yes ? 'yes' : 'no');
  window.dispatchEvent(new CustomEvent('arzi:ai-consent'));
}

// First-visit walkthrough and the "Arzi needs your microphone" note: shown once.
const WALK_KEY = 'arzi.walkthroughSeen';
export const walkthroughSeen = () => local.get(WALK_KEY) === '1';
export const markWalkthroughSeen = () => local.set(WALK_KEY, '1');
const MIC_NOTE_KEY = 'arzi.micNoteSeen';
export const micNoteSeen = () => local.get(MIC_NOTE_KEY) === '1';
export const markMicNoteSeen = () => local.set(MIC_NOTE_KEY, '1');

// The one-time "How would you like to answer?" choice (no private speech available):
// 'private' (type) | 'voice' (Better accuracy on) | null (not asked yet).
const SPEECH_CHOICE_KEY = 'arzi.speechChoice';
export const getSpeechChoice = () => {
  const v = local.get(SPEECH_CHOICE_KEY);
  return v === 'private' || v === 'voice' ? v : null;
};
export const setSpeechChoice = (v) => local.set(SPEECH_CHOICE_KEY, v);
