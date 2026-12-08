// Speech-to-text with the browser's Web Speech API (Chrome / Edge). No key needed.
//
// Every speech provider has the same shape, so the rest of the app does not
// care which one is active (browser now; Sarvam / Wispr Flow in step 9):
//
//   provider.name                 'browser' | 'sarvam' | 'wispr'
//   provider.isSupported()        can it run in this browser?
//   provider.listen(options)      → Promise<ListenResult>
//
//   options:  { lang: 'hi', onInterim(text), signal: AbortSignal, silenceMs: 8000,
//               long: false, endPauseMs: 3000, maxMs, finishSignal: AbortSignal }
//     long          keep listening across pauses until a pause of endPauseMs (the
//                   "describe your problem" step), up to maxMs
//     finishSignal  the person tapped "done": stop now and keep what was heard
//   ListenResult.status:
//     'ok'           text heard (result.text)
//     'silence'      nobody spoke for silenceMs
//     'unclear'      something was heard but too short / too unsure to use
//     'denied'       microphone permission refused
//     'network'      speech service unreachable (Chrome sends audio to Google)
//     'unsupported'  this browser cannot recognise this language
//     'error'        anything else
//     'aborted'      cancelled by the app
import { getLanguage } from '@arzi/shared';
import { hasSpeechRecognition } from './support.js';

// Chrome rarely reports a real confidence (often 0), so only a clearly low
// non-zero score counts as unsure.
const LOW_CONFIDENCE = 0.3;
const MIN_CHARS = 2;

// onDevice: Chrome recognises speech on the phone itself (processLocally); audio does not
// go to Google. Without it, Chrome sends the audio to Google (only with "Better accuracy").
export function createBrowserStt({ onDevice = false } = {}) {
  return {
    name: onDevice ? 'ondevice' : 'browser',
    isSupported: hasSpeechRecognition,
    listen: (options) => listen({ ...options, onDevice }),
  };
}

function listen({
  onDevice = false,
  lang,
  onInterim = () => {},
  signal,
  finishSignal,
  silenceMs = 8000,
  long = false,
  endPauseMs = 3000,
  maxMs = long ? 120000 : 45000,
  acceptEarly = null, // (text) => true for a complete short answer ("yes", "haan"): stop at once
} = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return Promise.resolve({ status: 'unsupported', text: '' });

  return new Promise((resolve) => {
    const started = Date.now();
    let finalText = '';
    let interimText = '';
    let lastHeardAt = 0;
    let pauseTimer = null;
    let lastConfidence = 0;
    let heardAnything = false;
    let done = false;
    let rec = null;
    let silenceTimer = null;
    let maxTimer = null;

    const finish = (status) => {
      if (done) return;
      done = true;
      clearTimeout(silenceTimer);
      clearTimeout(maxTimer);
      clearInterval(pauseTimer);
      signal?.removeEventListener('abort', onAbort);
      finishSignal?.removeEventListener('abort', onFinish);
      // Stopped early (tap, long pause, time limit): words not yet final still count.
      if (status === 'ok' && interimText) finalText += ` ${interimText}`;
      try {
        rec?.abort();
      } catch {
        /* already stopped */
      }
      const text = finalText.trim();
      // A one-word answer the question accepts is never "too short" or "unsure".
      if (status === 'ok' && text && acceptEarly?.(text)) return resolve({ status, text, confidence: lastConfidence });
      if (status === 'ok') {
        if (text.length < MIN_CHARS) status = heardAnything ? 'unclear' : 'silence';
        else if (lastConfidence > 0 && lastConfidence < LOW_CONFIDENCE) status = 'unclear';
      }
      resolve({ status, text, confidence: lastConfidence });
    };

    // Our own 8-second silence clock, independent of Chrome's shorter "no-speech" timeout.
    silenceTimer = setTimeout(() => !heardAnything && finish('silence'), silenceMs);
    maxTimer = setTimeout(() => finish('ok'), maxMs);
    const onAbort = () => finish('aborted');
    signal?.addEventListener('abort', onAbort);
    // "Done" tap: keep what was heard (or count it as silence if nothing was).
    const onFinish = () => finish(heardAnything ? 'ok' : 'silence');
    finishSignal?.addEventListener('abort', onFinish);
    if (signal?.aborted) return finish('aborted');
    if (finishSignal?.aborted) return finish('silence');
    // Long answers end after a real pause, not Chrome's own short one.
    if (long) pauseTimer = setInterval(() => heardAnything && Date.now() - lastHeardAt > endPauseMs && finish('ok'), 200);

    const start = () => {
      rec = new SR();
      rec.lang = getLanguage(lang).speechTag;
      rec.interimResults = true;
      rec.continuous = false; // ends after a natural pause; continuous mode duplicates text on Android
      rec.maxAlternatives = 1;
      if (onDevice) {
        if (typeof SR.available === 'function') rec.processLocally = true;
        else rec.mode = 'ondevice-only'; // Chrome 138 origin-trial name
      }

      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) {
            finalText += `${r[0].transcript} `;
            lastConfidence = r[0].confidence ?? 0;
          } else {
            interim += r[0].transcript;
          }
        }
        interimText = interim.trim();
        if ((finalText + interim).trim()) {
          heardAnything = true;
          lastHeardAt = Date.now();
        }
        const heardNow = `${finalText} ${interim}`.replace(/\s+/g, ' ').trim();
        onInterim(heardNow);
        // Short answers ("yes", "haan", "ho", "avunu"): accept as soon as recognised,
        // even as an interim result (Android often never sends a final one for them).
        if (!long && acceptEarly && heardNow && acceptEarly(heardNow)) finish('ok');
      };

      rec.onerror = (event) => {
        switch (event.error) {
          case 'no-speech':
            break; // handled in onend: keep listening until our 8 s clock runs out
          case 'aborted':
            break;
          case 'not-allowed':
          case 'service-not-allowed':
            finish('denied');
            break;
          case 'network':
            finish('network');
            break;
          case 'language-not-supported':
            finish('unsupported');
            break;
          case 'audio-capture':
            finish('denied'); // no microphone found
            break;
          default:
            finish('error');
        }
      };

      rec.onend = () => {
        if (done) return;
        // Android: a short word may only ever arrive as an interim result. Keep it.
        if (!long && !finalText.trim() && interimText) {
          finalText = interimText;
          interimText = '';
          return finish('ok');
        }
        interimText = '';
        // Long answer: Chrome ended at a short pause; keep listening (the pause timer decides).
        if (long && Date.now() - started < maxMs) {
          try {
            return start();
          } catch {
            return finish(finalText.trim() ? 'ok' : 'error');
          }
        }
        if (finalText.trim()) return finish('ok');
        if (heardAnything) return finish('unclear'); // sounds, but no usable words
        // Chrome gave up early ("no-speech" after ~5 s): keep listening until our 8 s clock.
        if (Date.now() - started < silenceMs) {
          try {
            start();
          } catch {
            finish('error');
          }
        } else {
          finish('silence');
        }
      };

      rec.start();
    };

    try {
      start();
    } catch {
      finish('error');
    }
  });
}
