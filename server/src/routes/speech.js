// Arzi's own speech-to-text (Gate 4): the optional indic-asr service (docker compose
// --profile local). The recording is passed straight through in memory: never written
// to disk, never logged, never sent to an outside company. Without INDIC_ASR_URL (or
// when the service is down) the route answers 503 and the phone uses on-device speech
// or the keyboard.
import express from 'express';

const URL_BASE = (process.env.INDIC_ASR_URL ?? '').trim().replace(/\/+$/, '') || null;
// Live site: indic-asr runs as a private Hugging Face Space. INDIC_ASR_KEY is our shared
// secret (checked by the service on every request); INDIC_ASR_HF_TOKEN lets the request
// through Hugging Face's door to a private Space. Both live only in the host's settings.
const KEY = (process.env.INDIC_ASR_KEY ?? '').trim();
const HF_TOKEN = (process.env.INDIC_ASR_HF_TOKEN ?? '').trim();
// Languages offered even while the service sleeps (a hosted Space can be asleep: the
// phone tries, and falls back quietly after ANSWER_TIMEOUT_MS).
const CONFIGURED = (process.env.INDIC_ASR_LANGS ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const ANSWER_TIMEOUT_MS = Number(process.env.INDIC_ASR_TIMEOUT_MS) || 8000;
const headers = (extra = {}) => ({ ...extra, ...(KEY && { 'X-Arzi-Key': KEY }), ...(HF_TOKEN && { Authorization: `Bearer ${HF_TOKEN}` }) });
let status = null; // { languages: [...] } while indic-asr answers its health check

async function check() {
  if (!URL_BASE) return;
  try {
    const r = await fetch(`${URL_BASE}/health`, { headers: headers(), signal: AbortSignal.timeout(5000) });
    const j = r.ok ? await r.json() : null;
    status = Array.isArray(j?.languages) && j.languages.length ? { languages: j.languages } : null;
  } catch {
    status = null;
  }
}
if (URL_BASE) {
  check();
  setInterval(check, 30_000).unref();
}

// For /api/config: which languages Arzi can hear itself (null = none).
export const localSpeechStatus = () => status ?? (URL_BASE && CONFIGURED.length ? { languages: CONFIGURED, waking: true } : null);
const known = () => localSpeechStatus();

// Small per-IP limit so the public link cannot be used as a free transcription service.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 40;
}

export const speechRouter = express.Router();

speechRouter.post('/local', express.raw({ type: () => true, limit: '6mb' }), async (req, res) => {
  const lang = String(req.query.lang ?? '');
  if (!/^[a-z]{2,3}$/.test(lang)) return res.status(400).json({ error: 'bad_lang' });
  if (!URL_BASE || !known()) return res.status(503).json({ error: 'local_speech_unavailable' });
  if (!known().languages.includes(lang)) return res.status(400).json({ error: 'language_not_supported' });
  if (!Buffer.isBuffer(req.body) || req.body.length < 200) return res.status(400).json({ error: 'no_audio' });
  if (limited(req.ip)) return res.status(429).json({ error: 'rate_limited' });
  try {
    const r = await fetch(`${URL_BASE}/transcribe?lang=${lang}`, {
      method: 'POST',
      headers: headers({ 'Content-Type': req.get('content-type') || 'application/octet-stream' }),
      body: req.body,
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
    });
    if (!r.ok) return res.status(502).json({ error: 'local_speech_failed' });
    const j = await r.json();
    res.set('Cache-Control', 'no-store').json({ text: String(j.text ?? ''), provider: 'arzi' });
  } catch (err) {
    if (err?.name === 'TimeoutError') check(); // maybe asleep: a health check also wakes it
    res.status(err?.name === 'TimeoutError' ? 504 : 502).json({ error: 'local_speech_failed' });
  }
});

// Warm a language when the interview starts (loads its model; answers at once).
speechRouter.post('/warm', (req, res) => {
  const lang = String(req.query.lang ?? '');
  if (!/^[a-z]{2,3}$/.test(lang) || !URL_BASE || !known()?.languages.includes(lang)) return res.status(204).end();
  fetch(URL_BASE + '/load?lang=' + lang, { method: 'POST', headers: headers(), signal: AbortSignal.timeout(120_000) }).catch(() => {});
  res.status(202).end();
});
