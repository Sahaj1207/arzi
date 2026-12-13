// How Arzi talks in "Try a sample case": aloud, with the same voice as a real interview.
// When the device has no voice for the language (often Kannada, Telugu or Marathi on
// laptops), the line stays on screen long enough to read instead.
import { speak } from '../voice/tts.js';
import { getRate } from '../lib/prefs.js';

// Typed sample answers: word by word at a pace people can follow.
export const SAMPLE_PACE = { wordMs: 120, thinkMs: 450 };

// A little quicker than a real interview (0.92), so the whole sample fits a short demo.
const speakSample = (text, lang) => speak(text, lang, { rate: Math.max(1.15, getRate()) });

export const readingTime = (text) => Math.min(5000, Math.max(1500, 700 + text.length * 35));

export function createSampleSpeak(speakFn = speakSample, wait = (ms) => new Promise((r) => setTimeout(r, ms))) {
  return async (text, lang) => {
    const started = Date.now();
    const { spoken } = await speakFn(text, lang);
    if (!spoken) await wait(Math.max(0, readingTime(text) - (Date.now() - started)));
    return { spoken: true }; // shown long enough: no "no voice" warning during the sample
  };
}
