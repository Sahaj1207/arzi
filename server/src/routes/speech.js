// Arzi's own speech-to-text (Gate 4): the optional indic-asr service (docker compose
// --profile local). The recording is passed straight through in memory: never written
// to disk, never logged, never sent to an outside company. Without INDIC_ASR_URL (or
// when the service is down) the route answers 503 and the phone uses on-device speech
// or the keyboard.
import express from 'express';
import { cleanIndicText } from '@arzi/shared';

const URL_BASE = (process.env.INDIC_ASR_URL ?? '').trim().replace(/\/+$/, '') || null;
let status = null; // { languages: [...] } while indic-asr answers its health check

async function check() {
  if (!URL_BASE) return;
  try {
    const r = await fetch(`${URL_BASE}/health`, { signal: AbortSignal.timeout(3000) });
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
export const localSpeechStatus = () => status;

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
  if (!URL_BASE || !status) return res.status(503).json({ error: 'local_speech_unavailable' });
  if (!status.languages.includes(lang)) return res.status(400).json({ error: 'language_not_supported' });
  if (!Buffer.isBuffer(req.body) || req.body.length < 200) return res.status(400).json({ error: 'no_audio' });
  if (limited(req.ip)) return res.status(429).json({ error: 'rate_limited' });
  try {
    const r = await fetch(`${URL_BASE}/transcribe?lang=${lang}`, {
      method: 'POST',
      headers: { 'Content-Type': req.get('content-type') || 'application/octet-stream' },
      body: req.body,
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) return res.status(502).json({ error: 'local_speech_failed' });
    const j = await r.json();
    res.set('Cache-Control', 'no-store').json({ text: cleanIndicText(j.text), provider: 'arzi' });
  } catch {
    res.status(502).json({ error: 'local_speech_failed' });
  }
});
