// Request guards for the reviewer side and every state-changing API call.
import { sessionReviewer } from './sessions.js';

// Signed-in advocate or notary required (401 otherwise).
export function requireReviewer(req, res, next) {
  const r = sessionReviewer(req);
  if (!r || r.role === 'system') return res.status(401).json({ error: 'not_signed_in' });
  req.reviewer = r;
  next();
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Cross-site request protection for every state-changing request: the Origin header,
// when sent, must be this site. The public host comes from X-Forwarded-Host behind
// Render's proxy (the app trusts the proxy, so req.host already uses it).
// Requests with no Origin (curl, tests) are allowed unless the browser marks them
// cross-site (Sec-Fetch-Site).
export function originCheck(req, res, next) {
  if (!UNSAFE.has(req.method)) return next();
  const origin = req.get('Origin');
  if (origin) {
    let host = null;
    try {
      host = new URL(origin).host;
    } catch {
      /* "null" or garbage */
    }
    if (host !== req.host) return res.status(403).json({ error: 'bad_origin' });
  } else if (req.get('Sec-Fetch-Site') === 'cross-site') {
    return res.status(403).json({ error: 'bad_origin' });
  }
  next();
}

// The advocate and auth APIs accept JSON bodies only.
export function jsonOnly(req, res, next) {
  if (UNSAFE.has(req.method) && !req.is('application/json')) return res.status(415).json({ error: 'json_only' });
  next();
}

// Sign-in attempts: 10 failed tries per 10 minutes per enrolment number, and 100 per
// 10 minutes per IP (so one address cannot try many numbers). In memory: a restart
// clears it, which is fine for the prototype.
const WINDOW_MS = 10 * 60 * 1000;
const PER_NUMBER = 10;
const PER_IP = 100;
const byNumber = new Map();
const byIp = new Map();

function count(map, key) {
  const e = map.get(key);
  if (e && Date.now() - e.since > WINDOW_MS) map.delete(key);
  return map.get(key)?.count ?? 0;
}
function bump(map, key) {
  const e = map.get(key) ?? { count: 0, since: Date.now() };
  e.count += 1;
  map.set(key, e);
}

export const loginLimiter = {
  blocked: (number, ip) => count(byNumber, number) >= PER_NUMBER || count(byIp, ip) >= PER_IP,
  failed(number, ip) {
    bump(byNumber, number);
    bump(byIp, ip);
  },
  succeeded: (number) => byNumber.delete(number),
  reset() {
    byNumber.clear();
    byIp.clear();
  },
};
