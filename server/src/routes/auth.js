// Reviewer sign-in. The enrolment / registration number alone never signs anyone in:
// the password is always checked.
//   POST /api/auth/login   { number, password } → sets the session cookie
//   POST /api/auth/logout
//   GET  /api/auth/me      the signed-in reviewer (401 if none)
//   GET  /api/auth/demo-accounts   numbers + passwords of the demo accounts (DEMO_MODE only)
import { Router } from 'express';
import { config } from '../config.js';
import { DEMO_ACCOUNTS, findByNumber, normaliseNumber, publicReviewer } from '../auth/accounts.js';
import { verifyPassword, burnTime } from '../auth/passwords.js';
import { startSession, endSession, sessionReviewer } from '../auth/sessions.js';
import { jsonOnly, loginLimiter } from '../auth/middleware.js';

export const authRouter = Router();
authRouter.use(jsonOnly);

authRouter.post('/login', (req, res) => {
  const number = normaliseNumber(req.body?.number);
  const password = String(req.body?.password ?? '');
  if (!number || !password || password.length > 200) return res.status(400).json({ error: 'missing_fields' });
  if (loginLimiter.blocked(number, req.ip)) return res.status(429).json({ error: 'too_many_attempts' });

  const r = findByNumber(number);
  const ok = r && r.role !== 'system' ? verifyPassword(password, r.pw_salt, r.pw_hash) : burnTime(password);
  if (!ok) {
    loginLimiter.failed(number, req.ip);
    return res.status(401).json({ error: 'wrong_credentials' });
  }
  loginLimiter.succeeded(number);
  startSession(req, res, r.id);
  res.json({ reviewer: publicReviewer(r) });
});

authRouter.post('/logout', (req, res) => {
  endSession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', (req, res) => {
  const r = sessionReviewer(req);
  if (!r || r.role === 'system') return res.status(401).json({ error: 'not_signed_in' });
  res.json({ reviewer: publicReviewer(r) });
});

// Only for the demo: lets judges fill the login with one tap.
authRouter.get('/demo-accounts', (_req, res) => {
  if (!config.demoMode) return res.json([]);
  res.json(DEMO_ACCOUNTS.map(({ number, password, name, role, languages }) => ({ number, password, name, role, languages })));
});
