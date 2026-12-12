// Browser text-to-speech. Picks the best installed voice for the language.
// Returns a promise that resolves when speaking ends (or immediately if no voice
// exists, so the caller can rely on on-screen text instead).
import { getLanguage } from '@arzi/shared';
import { hasSpeechSynthesis } from './support.js';
import { getRate, getAiConsent } from '../lib/prefs.js';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import { getRuntimeConfig, aiServiceUp, markAiFailed } from '../lib/ai.js';
import { groupNumbersForSpeech, prepareForSpeech } from './speechText.js';

// Voices load asynchronously; start loading as soon as this file is imported.
if (hasSpeechSynthesis()) speechSynthesis.getVoices();

function loadVoices() {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length) return resolve(voices);
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500); // some browsers never fire voiceschanged
  });
}

// Prefer exact locale (hi-IN), then same language (hi), then Google/Microsoft
// network voices, which sound more natural than the default local ones.
// Default mode ("Better accuracy" off): only voices that run on the device
// (localService). Chrome's "Google …" desktop voices send the text to Google, so they
// are used only with "Better accuracy" on; without a local voice the text is highlighted.
export function pickVoice(voices, speechTag, { allowRemote = getAiConsent() === 'yes' } = {}) {
  const base = speechTag.split('-')[0];
  if (!allowRemote) voices = voices.filter((v) => v.localService !== false);
  const score = (v) =>
    (v.lang === speechTag ? 4 : 0) +
    (v.lang.split(/[-_]/)[0] === base ? 2 : 0) +
    (/google|microsoft|natural/i.test(v.name) ? 1 : 0);
  const best = voices.filter((v) => v.lang.split(/[-_]/)[0] === base).sort((a, b) => score(b) - score(a))[0];
  return best ?? null;
}

// ---- Sarvam voice (bulbul:v3), used only when the browser has no voice for
// the language (common for Telugu, and Hindi/Marathi on some desktops), the
// server has a key and the citizen agreed to AI. Failure → text highlight.
let currentAudio = null;
let stopToken = 0; // bumped by stopSpeaking(): anything queued before it is dropped

// Sarvam audio for a text, fetched once. The read-back asks for the NEXT point
// while the current one plays (prefetchSpeech), so there is no gap between points.
const sarvamCache = new Map(); // key → Promise<{ ok, audios }>
const cacheKey = (text, lang) => `${lang}|${text}`;
function fetchSarvam(text, lang) {
  const key = cacheKey(text, lang);
  if (!sarvamCache.has(key)) {
    const p = api('/ai/tts', { method: 'POST', body: { userId: getUserId(), lang, text, aiConsent: 'yes' } }).then((r) =>
      r.ok ? { ok: true, audios: r.data.audios } : { ok: false, error: r.error },
    );
    sarvamCache.set(key, p);
    if (sarvamCache.size > 30) sarvamCache.delete(sarvamCache.keys().next().value);
  }
  return sarvamCache.get(key);
}

async function speakWithSarvam(text, langCode, rate) {
  const token = stopToken;
  const r = await fetchSarvam(groupNumbersForSpeech(text), langCode);
  if (token !== stopToken) return { spoken: true }; // stopped while the audio was loading
  if (!r.ok) {
    sarvamCache.delete(cacheKey(groupNumbersForSpeech(text), langCode));
    markAiFailed('tts', r.error);
    return { spoken: false };
  }
  for (const clip of r.audios) {
    const ok = await new Promise((resolve) => {
      const audio = new Audio(`data:audio/wav;base64,${clip}`);
      audio.playbackRate = Math.min(1.3, Math.max(0.7, rate / 0.92));
      currentAudio = audio;
      audio.onended = () => resolve(true);
      audio.onpause = () => resolve(audio.ended); // stopSpeaking() pauses
      audio.onerror = () => resolve(false);
      audio.play().catch(() => resolve(false));
    });
    // Stopped on purpose (stopSpeaking cleared currentAudio) counts as spoken; a playback error does not.
    if (!ok) return { spoken: currentAudio === null };
  }
  currentAudio = null;
  return { spoken: true };
}

const sarvamVoiceAllowed = () => getRuntimeConfig()?.tts === 'sarvam' && aiServiceUp('tts');

// Start fetching what will be said next (only does something on the Sarvam voice).
export async function prefetchSpeech(text, langCode) {
  if (!text || !sarvamVoiceAllowed()) return;
  const { speechTag } = getLanguage(langCode);
  const voice = hasSpeechSynthesis() ? pickVoice(await loadVoices(), speechTag) : null;
  if (!voice) fetchSarvam(groupNumbersForSpeech(text), langCode);
}

// Browser voice: the text is spoken as a queue of short chunks (see speechText.js).
// Why: Chrome stops or stalls a single utterance after ~15 s, and pausing/resuming
// to keep it alive breaks Google's online voices. The old fixed time limit
// (85 ms per character) also cut points short: a pincode read as one number takes
// far longer than its 6 characters. Now the only safety net is for a LOST end
// event: if the engine has been silent for 2 s, we move on; live speech is never cut.
export async function speak(text, langCode, { rate = getRate() } = {}) {
  const { speechTag } = getLanguage(langCode);
  const token = stopToken;
  const voice = hasSpeechSynthesis() ? pickVoice(await loadVoices(), speechTag) : null;
  if (token !== stopToken) return { spoken: true }; // stopped while the voices were loading
  if (!voice) return sarvamVoiceAllowed() ? speakWithSarvam(text, langCode, rate) : { spoken: false };

  speechSynthesis.cancel();
  const chunks = prepareForSpeech(text);
  return new Promise((resolve) => {
    let settled = false;
    let left = chunks.length;
    let failed = false;
    let silentSince = null;
    const done = (spoken) => {
      if (settled) return;
      settled = true;
      clearInterval(watch);
      resolve({ spoken });
    };

    for (const chunk of chunks) {
      const u = new SpeechSynthesisUtterance(chunk);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rate;
      u.onend = () => {
        left -= 1;
        if (left === 0) done(!failed);
      };
      u.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled') return done(true); // stopSpeaking()
        failed = true;
        left -= 1;
        if (left === 0) done(false);
      };
      speechSynthesis.speak(u);
    }

    // Lost end event (no audio device, background tab): silent for 2 s → move on.
    const watch = setInterval(() => {
      if (token !== stopToken) return done(true);
      const busy = speechSynthesis.speaking || speechSynthesis.pending;
      if (busy) silentSince = null;
      else if (silentSince === null) silentSince = Date.now();
      else if (Date.now() - silentSince > 2000) done(!failed);
    }, 250);
  });
}

export function stopSpeaking() {
  stopToken += 1;
  if (hasSpeechSynthesis()) speechSynthesis.cancel();
  const a = currentAudio;
  currentAudio = null;
  a?.pause();
}
