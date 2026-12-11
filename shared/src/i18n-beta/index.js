// Beta languages: fixed strings machine translated at build time by
// `npm run translate:beta` (Sarvam-Translate, run on a developer machine). Nothing is
// translated at runtime. reviewed: false until a native speaker checks a language.
import { BETA_LANGUAGES } from '../languages.js';
// Kannada's strings stay in kn.js after it became fully supported (2026-12-12).
const WITH_FILES = [...BETA_LANGUAGES, { code: 'kn' }];
import * as files from './all.js';

export const BETA_STRINGS = Object.fromEntries(
  WITH_FILES.map((l) => [l.code, files[l.code.replace(/-/g, '_')]?.strings ?? {}]),
);
export const BETA_REVIEWED = Object.fromEntries(WITH_FILES.map((l) => [l.code, files[l.code.replace(/-/g, '_')]?.reviewed === true]));
