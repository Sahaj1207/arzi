// The languages Arzi supports, with the BCP-47 tag the browser speech engines expect.
// LANGUAGES: fully supported (strings, parsers and templates written and checked by people;
// Telugu checked by a Telugu speaker, 2026-11-28; Kannada by a Kannada speaker, 2026-12-12).
// BETA_LANGUAGES: the other scheduled Indian languages. Their fixed strings are machine
// translated at build time (npm run translate:beta, marked reviewed: false); every detail
// is confirmed with the user. dir: 'rtl' for Arabic-script languages.
export const LANGUAGES = [
  { code: 'hi', label: 'हिन्दी', englishLabel: 'Hindi', speechTag: 'hi-IN', tier: 'full' },
  { code: 'mr', label: 'मराठी', englishLabel: 'Marathi', speechTag: 'mr-IN', tier: 'full' },
  { code: 'en', label: 'English', englishLabel: 'English', speechTag: 'en-IN', tier: 'full' },
  { code: 'te', label: 'తెలుగు', englishLabel: 'Telugu', speechTag: 'te-IN', tier: 'full' },
  // Kannada: strings in i18n-beta/kn.js (written there while it was Beta), reviewed.
  { code: 'kn', label: 'ಕನ್ನಡ', englishLabel: 'Kannada', speechTag: 'kn-IN', sarvam: 'kn-IN', script: 'Kannada', dir: 'ltr', tier: 'full' },
];

// sarvam: the code Sarvam's APIs use (Odia is od-IN there).
export const BETA_LANGUAGES = [
  { code: 'bn', label: 'বাংলা', englishLabel: 'Bengali', script: 'Bengali' },
  { code: 'ta', label: 'தமிழ்', englishLabel: 'Tamil', script: 'Tamil' },
  { code: 'ml', label: 'മലയാളം', englishLabel: 'Malayalam', script: 'Malayalam' },
  { code: 'gu', label: 'ગુજરાતી', englishLabel: 'Gujarati', script: 'Gujarati' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi', script: 'Gurmukhi' },
  { code: 'or', label: 'ଓଡ଼ିଆ', englishLabel: 'Odia', script: 'Oriya', sarvam: 'od-IN' },
  { code: 'as', label: 'অসমীয়া', englishLabel: 'Assamese', script: 'Bengali' },
  { code: 'ur', label: 'اردو', englishLabel: 'Urdu', script: 'Arabic', dir: 'rtl' },
  { code: 'ne', label: 'नेपाली', englishLabel: 'Nepali', script: 'Devanagari' },
  { code: 'kok', label: 'कोंकणी', englishLabel: 'Konkani', script: 'Devanagari' },
  { code: 'mai', label: 'मैथिली', englishLabel: 'Maithili', script: 'Devanagari' },
  { code: 'doi', label: 'डोगरी', englishLabel: 'Dogri', script: 'Devanagari' },
  { code: 'brx', label: 'बड़ो', englishLabel: 'Bodo', script: 'Devanagari' },
  { code: 'sa', label: 'संस्कृतम्', englishLabel: 'Sanskrit', script: 'Devanagari' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ', englishLabel: 'Santali', script: 'Ol Chiki' },
  { code: 'mni', label: 'ꯃꯩꯇꯩꯂꯣꯟ', englishLabel: 'Manipuri', script: 'Meetei Mayek' },
  { code: 'ks', label: 'کٲشُر', englishLabel: 'Kashmiri', script: 'Arabic', dir: 'rtl' },
  // Sarvam-Translate writes Sindhi in Devanagari (common in India), so it is shown that way.
  { code: 'sd', label: 'सिन्धी', englishLabel: 'Sindhi', script: 'Devanagari' },
].map((l) => ({ speechTag: `${l.code}-IN`, sarvam: `${l.code}-IN`, dir: 'ltr', tier: 'beta', ...l }));

export const ALL_LANGUAGES = [...LANGUAGES, ...BETA_LANGUAGES];

// Used when nothing else is known. The browser's own language is checked first (client).
export const DEFAULT_LANGUAGE = 'en';

export function getLanguage(code) {
  return ALL_LANGUAGES.find((l) => l.code === code) ?? LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE);
}
export const isBeta = (code) => BETA_LANGUAGES.some((l) => l.code === code);
export const textDir = (code) => getLanguage(code).dir ?? 'ltr';

// Beta languages whose whole interview is translated (every string, field question and
// the summary template; checked by client/test/beta-interview.test.js). Others run the
// interview in English, with "Questions are in English for now".
// Kannada was the first (2026-12-08) and became fully supported on 2026-12-12; none left.
export const INTERVIEW_READY_BETA = new Set([]);
export const interviewLanguage = (code) =>
  LANGUAGES.some((l) => l.code === code) || INTERVIEW_READY_BETA.has(code) ? code : DEFAULT_LANGUAGE;
