// Reads all configuration from environment variables (and an optional .env).
// Nothing here is required: with no .env, Arzi runs in Demo mode with browser speech.
// Keys stay on the server; publicConfig() is the only thing the browser sees.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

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
  // Demo mode (default on): the advocate login shows "Use demo account" buttons.
  // Set DEMO_MODE=0 to hide them. The demo accounts are seeded either way.
  demoMode: !['0', 'false', 'off', 'no'].includes((env('DEMO_MODE') ?? 'on').toLowerCase()),
  // How long a reviewer may hold a case before it goes back to the queue (seconds).
  // The clock runs only while it is the reviewer's turn (not while the citizen fixes details).
  claimTtl: int('CLAIM_TTL', 24 * 60 * 60),
  // Secret for hashing advocate session tokens. Render generates one (render.yaml);
  // without it a random secret is made at start (sessions then end on restart).
  sessionSecret: env('SESSION_SECRET') ?? randomBytes(32).toString('hex'),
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

// Sarvam can be set aside without removing its key: SARVAM_OFF=1, or for an hour after
// it answers "no credits" (402 / insufficient_quota). Then "Better accuracy" runs on
// Groq alone (speech), with the browser's own voice and template drafting.
export const sarvamState = { outUntil: 0 };
export const SARVAM_REST_MS = 60 * 60_000;
export const markSarvamOutOfCredits = () => {
  if (Date.now() >= sarvamState.outUntil) console.warn('[sarvam] no credits: using Groq alone for the next hour');
  sarvamState.outUntil = Date.now() + SARVAM_REST_MS;
};
export const resetSarvamState = () => (sarvamState.outUntil = 0); // tests
export const sarvamUsable = () =>
  Boolean(config.keys.sarvam) && !['1', 'true', 'yes'].includes(String(process.env.SARVAM_OFF ?? '').toLowerCase()) && Date.now() >= sarvamState.outUntil;

// Which provider is active for each job, based on which keys are present (and usable).
export function activeProviders() {
  // Only providers that are actually implemented are reported. Wispr Flow
  // (approval-only) and Anthropic are not wired up yet, so their keys are ignored.
  // Speech-to-text tries Sarvam, then Groq (free backup), then the browser.
  const sarvam = sarvamUsable();
  const { groq } = config.keys;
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
    demoMode: config.demoMode,
    ...extra,
  };
}
