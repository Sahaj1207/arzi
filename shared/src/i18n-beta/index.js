// Beta languages: fixed strings machine translated at build time by
// `npm run translate:beta` (Sarvam-Translate, run on a developer machine). Nothing is
// translated at runtime. reviewed: false until a native speaker checks a language.
import { BETA_LANGUAGES } from '../languages.js';
import * as files from './all.js';

export const BETA_STRINGS = Object.fromEntries(
  BETA_LANGUAGES.map((l) => [l.code, files[l.code.replace(/-/g, '_')]?.strings ?? {}]),
);
export const BETA_REVIEWED = Object.fromEntries(BETA_LANGUAGES.map((l) => [l.code, files[l.code.replace(/-/g, '_')]?.reviewed === true]));
