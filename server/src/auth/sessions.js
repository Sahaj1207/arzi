// Reviewer sessions: a random 32-byte token in an httpOnly, SameSite=Lax cookie.
// Only an HMAC of the token is stored, so a copy of the database cannot be used to
// sign in. Sessions last 12 hours; signing out deletes the row.
import { randomBytes, createHmac } from 'node:crypto';
import { db } from '../db.js';
import { config } from '../config.js';
import { findById } from './accounts.js';

export const COOKIE = 'arzi_reviewer';
const HOURS = 12;

export const tokenHash = (token) => createHmac('sha256', config.sessionSecret).update(String(token)).digest('hex');

const insert = db.prepare(`INSERT INTO sessions (token_hash, reviewer_id, expires_at) VALUES (?, ?, datetime('now', '+${HOURS} hours'))`);
const lookup = db.prepare("SELECT reviewer_id FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')");
const remove = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const purge = db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')");

function readCookie(req) {
  for (const part of String(req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return null;
}

function cookie(req, value, maxAgeSeconds) {
  // Secure only on HTTPS (Render); plain-http `docker compose up` must still work.
  // req.secure honours X-Forwarded-Proto because the app trusts the proxy.
  const secure = req.secure ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export function startSession(req, res, reviewerId) {
  purge.run();
  const token = randomBytes(32).toString('base64url');
  insert.run(tokenHash(token), reviewerId);
  res.setHeader('Set-Cookie', cookie(req, token, HOURS * 3600));
}

export function endSession(req, res) {
  const token = readCookie(req);
  if (token) remove.run(tokenHash(token));
  res.setHeader('Set-Cookie', cookie(req, '', 0));
}

// The signed-in reviewer for this request, or null.
export function sessionReviewer(req) {
  const token = readCookie(req);
  if (!token) return null;
  const row = lookup.get(tokenHash(token));
  return row ? findById(row.reviewer_id) : null;
}
