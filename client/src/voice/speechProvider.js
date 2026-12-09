// The speech-to-text provider for this session: one "auto" provider that the rest of
// the app talks to. Which engine it uses (decided per language by prepareSpeech()):
//
//   "Better accuracy" OFF (default) — nothing goes to an outside company:
//     1. Chrome on-device recognition (processLocally), where the phone has the language
//     2. Arzi's own speech service (indic-asr, `docker compose --profile local up`):
//        audio processed in memory on our server, never stored
//     3. none → typing (after the one-time choice "Private" vs "Voice with …")
//   "Better accuracy" ON (the citizen switched it on):
//     Sarvam → Groq (on the server), else Chrome's normal speech (Google).
//     If those fail, the private order above is used.
//
// Every engine has the same interface ({ name, isSupported, listen }), see browserStt.js.
import { getLanguage } from '@arzi/shared';
import { createBrowserStt } from './browserStt.js';
import { createServerStt, prepareMic, releaseMic } from './serverStt.js';
import { hasSpeechRecognition } from './support.js';
import { getRuntimeConfig, aiServiceUp, markAiFailed } from '../lib/ai.js';
import { getAiConsent } from '../lib/prefs.js';

const cloudBrowser = createBrowserStt();
const onDevice = createBrowserStt({ onDevice: true });
const cloudServer = createServerStt();
const arzi = createServerStt({ local: true });
const keyboard = { name: 'keyboard', isSupported: () => false, listen: async () => ({ status: 'unsupported', text: '' }) };

// Where the voice goes, for the privacy chip on the interview screen.
export const PRIVACY = {
  ondevice: 'privacyOnDevice', // Voice stays on this phone
  arzi: 'privacyArzi', // Processed by Arzi, not stored
  server: 'privacySarvam', // Sent to {provider} (you turned this on): Sarvam AI or Groq
  browser: 'privacyGoogle', // Sent to Google speech (you turned this on)
  keyboard: 'privacyTyping', // You type; nothing leaves this phone
};

const SR = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition);

// 'available' | 'downloadable' | 'downloading' | 'unavailable' for on-device recognition.
export async function onDeviceStatus(lang) {
  const R = SR();
  const tag = getLanguage(lang).speechTag;
  try {
    if (typeof R?.available === 'function') return await R.available({ langs: [tag], processLocally: true });
    if (typeof R?.availableOnDevice === 'function') return await R.availableOnDevice(tag);
  } catch {
    /* treat as unavailable */
  }
  return 'unavailable';
}

// Starts the language-pack download (needs a tap). The interview keeps going meanwhile.
export function installOnDevice(lang) {
  const R = SR();
  const tag = getLanguage(lang).speechTag;
  try {
    if (typeof R?.install === 'function') return R.install({ langs: [tag], processLocally: true });
    if (typeof R?.installOnDevice === 'function') return R.installOnDevice(tag);
  } catch {
    /* ignore */
  }
  return Promise.resolve(false);
}

export const cloudAllowed = () => getAiConsent() === 'yes';
const serverChainUp = () => (getRuntimeConfig()?.speechChain?.length ?? 0) > 0 && aiServiceUp('stt') && cloudServer.isSupported();
const localServerHas = (lang) => (getRuntimeConfig()?.localSpeech?.languages ?? []).includes(lang) && arzi.isSupported();

let engine = keyboard;
let engineLang = null;
const brokenLocal = new Set(); // 'arzi' | 'server' after a failure this session

// Decides the engine for a language (async: asks Chrome about on-device packs).
// Returns the engine name: 'server' | 'browser' | 'ondevice' | 'arzi' | 'keyboard'.
export async function prepareSpeech(lang) {
  engineLang = lang;
  if (cloudAllowed()) {
    if (serverChainUp() && !brokenLocal.has('server')) return set(cloudServer);
    if (hasSpeechRecognition()) return set(cloudBrowser);
  }
  if (hasSpeechRecognition() && (await onDeviceStatus(lang)) === 'available') return set(onDevice);
  if (localServerHas(lang) && !brokenLocal.has('arzi')) {
    // Load this language's model now, so the first answer does not wait for it.
    fetch(`/api/speech/warm?lang=${encodeURIComponent(lang)}`, { method: 'POST' }).catch(() => {});
    return set(arzi);
  }
  return set(keyboard);
}
// Without asking Chrome (used where an answer is needed at once).
export function privateEngineKnown(lang) {
  return localServerHas(lang);
}

function set(e) {
  if (engine !== e) {
    engine = e;
    window.dispatchEvent(new CustomEvent('arzi:speech-engine', { detail: { engine: e.name } }));
  }
  return e.name;
}
export const currentEngine = () => engine.name;

// Which service actually heard the last answer ('sarvam' | 'groq'), for the status line.
let lastServerProvider = null;
export const lastSpeechService = () => lastServerProvider;

// The privacy chip for an engine: { key, vars }. For the server engine it names the
// service that actually heard the last answer, else the first one in the server's order.
const SERVICE_NAME = { sarvam: 'Sarvam AI', groq: 'Groq' };
export function privacyChip(engineName, service = null, chain = []) {
  const key = PRIVACY[engineName];
  if (!key) return null;
  if (engineName !== 'server') return { key, vars: {} };
  const id = service ?? chain[0] ?? 'sarvam';
  return { key, vars: { provider: SERVICE_NAME[id] ?? id } };
}
export const serverSpeechChain = () => getRuntimeConfig()?.speechChain ?? [];

const auto = {
  get name() {
    return engine === cloudServer ? (lastServerProvider ?? getRuntimeConfig().speechChain[0]) : engine.name;
  },
  isSupported: () => engine.isSupported(),
  async listen(options) {
    if (options.lang && options.lang !== engineLang) await prepareSpeech(options.lang); // "speak in Marathi"
    const result = await engine.listen(options);
    if (result.status === 'provider_failed') {
      // Sarvam/Groq or Arzi's own service failed: next engine in the order, ask again.
      if (engine === cloudServer) markAiFailed('stt', result.reason);
      brokenLocal.add(engine === cloudServer ? 'server' : 'arzi');
      await prepareSpeech(options.lang ?? engineLang);
      return { status: 'switched', text: '' };
    }
    if (engine === onDevice && result.status === 'unsupported') {
      await prepareSpeech(options.lang ?? engineLang); // pack missing after all
      if (engine !== onDevice) return { status: 'switched', text: '' };
    }
    if (result.provider && result.provider !== lastServerProvider) {
      lastServerProvider = result.provider;
      window.dispatchEvent(new CustomEvent('arzi:stt-provider', { detail: { provider: result.provider } }));
    }
    return result;
  },
};

export function getSpeechProvider() {
  return auto;
}

export function fallBackToBrowser(reason) {
  markAiFailed('stt', reason);
}

// Called on the first mic tap (a user gesture): the browser asks for mic permission now,
// and the recording engines keep the stream open so recording starts instantly.
export function warmUpMic() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
  if (engine === cloudServer || engine === arzi) {
    prepareMic().catch(() => {}); // a refusal shows up at the first listen
    return;
  }
  if (engine === keyboard) return;
  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((s) => s.getTracks().forEach((t) => t.stop()))
    .catch(() => {});
}

// End of the interview: let go of the microphone (the phone's mic indicator turns off).
export function coolDownMic() {
  releaseMic();
}
