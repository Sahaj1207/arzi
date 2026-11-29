// Reads all configuration from environment variables (and an optional .env).
// Nothing here is required: with no .env, Arzi runs in Demo mode with browser speech.
// Keys stay on the server; publicConfig() is the only thing the browser sees.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(here, '..', '..');

// Load .env from the repo root if it exists. Missing file is fine.
// Tests set ARZI_IGNORE_DOTENV so a developer's real keys are never used (or billed).
if (!process.env.ARZI_IGNORE_DOTENV) {
  try {
    process.loadEnvFile(path.join(REPO_ROOT, '.env'));
  } catch {
    /* no .env: demo mode */
  }
}

const env = (name) => {
  const v = process.env[name];
  return v && v.trim() !== '' ? v.trim() : null;
};
const int = (name, fallback) => {
  const n = Number.parseInt(env(name) ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  port: int('PORT', 3000),
  dataDir: path.resolve(REPO_ROOT, env('DATA_DIR') ?? 'data'),
  chromiumPath: env('CHROMIUM_PATH'),
  // 'auto' (Chromium if found), 'chromium', or 'print' (always the browser print-to-PDF
  // page; for hosts with too little memory for Chromium).
  pdfEngine: ['auto', 'chromium', 'print'].includes(env('PDF_ENGINE')) ? env('PDF_ENGINE') : 'auto',
  advocatePin: env('ADVOCATE_PIN') ?? '1234',
  // Fictional demo advocate; the notice reads "Reviewed by Advocate R. Mehta (demo)".
  advocateName: env('ADVOCATE_NAME') ?? 'R. Mehta (demo)',
  // Factual details only (Bar Council of India Rule 36: no ratings, rankings or claims).
  // The default enrolment number is a clearly marked SAMPLE for the prototype.
  advocateEnrolment: env('ADVOCATE_ENROLMENT') ?? 'MAH/0000/2026 (sample, demo only)',
  advocatePractice: env('ADVOCATE_PRACTICE') ?? 'Civil law: tenancy and money recovery',
  // Fictional demo notary who checks affidavits (beta) on the same review desk.
  // Factual details only (Bar Council of India Rule 36 spirit): name, registration, area.
  notaryName: env('NOTARY_NAME') ?? 'S. Deshpande (demo)',
  notaryRegistration: env('NOTARY_REGISTRATION') ?? 'Notary reg. no. 0000/2026 (sample, demo only)',
  notaryArea: env('NOTARY_AREA') ?? 'Pune district',
  keys: {
    sarvam: env('SARVAM_API_KEY'),
    groq: env('GROQ_API_KEY'),
    wispr: env('WISPR_API_KEY'),
    anthropic: env('ANTHROPIC_API_KEY'),
  },
  // One interview is roughly 20 speech calls + a few voice/AI calls.
  limits: {
    perUserPerDay: int('PAID_CALLS_PER_USER_PER_DAY', 150),
    perIpPerDay: int('PAID_CALLS_PER_IP_PER_DAY', 500),
    // Groq free plan for whisper-large-v3: 20 requests/minute, 2,000/day (whole account).
    groqPerMinute: int('GROQ_REQUESTS_PER_MINUTE', 20),
    groqPerDay: int('GROQ_REQUESTS_PER_DAY', 2000),
  },
};

// Which provider is active for each job, based only on which keys are present.
export function activeProviders() {
  // Only providers that are actually implemented are reported. Wispr Flow
  // (approval-only) and Anthropic are not wired up yet, so their keys are ignored.
  // Speech-to-text tries Sarvam, then Groq (free backup), then the browser.
  const { sarvam, groq } = config.keys;
  const speechChain = [sarvam && 'sarvam', groq && 'groq'].filter(Boolean);
  return {
    speech: speechChain[0] ?? 'browser',
    speechChain,
    tts: sarvam ? 'sarvam' : 'browser',
    drafting: sarvam ? 'sarvam' : 'demo',
  };
}

// Safe to send to the browser: names of providers, never keys.
export function publicConfig(extra = {}) {
  const p = activeProviders();
  const NAMES = { sarvam: 'Sarvam AI', groq: 'Groq', wispr: 'Wispr Flow', anthropic: 'Anthropic (Claude)' };
  // Outside services that could receive the citizen's voice or words (for the consent question).
  const aiProviders = [...new Set([...p.speechChain, p.tts, p.drafting].filter((x) => NAMES[x]).map((x) => NAMES[x]))];
  return {
    speech: p.speech,
    speechChain: p.speechChain,
    tts: p.tts,
    mode: p.drafting === 'demo' ? 'demo' : 'ai',
    aiProviders,
    advocateName: config.advocateName,
    advocate: { name: config.advocateName, enrolment: config.advocateEnrolment, practice: config.advocatePractice },
    notary: { name: config.notaryName, registration: config.notaryRegistration, area: config.notaryArea },
    // Shown on the advocate login only while the documented default is in use.
    demoPin: env('ADVOCATE_PIN') ? null : '1234',
    ...extra,
  };
}
