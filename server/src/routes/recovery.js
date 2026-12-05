// Document recovery without login. A citizen saves a private link (/me/<token>, e.g. in
// their own WhatsApp); opening it on any device brings their documents to that browser.
// The token is long and random, separate from the anonymous ID, and only its HMAC is
// stored (like reviewer sessions). Making a new link revokes the old one.
//
//   POST /api/recovery/link     { userId }            → { token } (old links stop working)
//   POST /api/recovery/restore  { token, userId? }    → { userId } the ID to use from now on
//        If this browser already has documents under another ID, they are moved to the
//        link's ID, so both histories end up under one ID.
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { db } from '../db.js';
import { tokenHash } from '../auth/sessions.js';
import { jsonOnly } from '../auth/middleware.js';

export const recoveryRouter = Router();
recoveryRouter.use(jsonOnly);

const USER_ID = /^[A-Za-z0-9-]{8,64}$/;
export const TOKEN = /^[A-Za-z0-9_-]{40,100}$/;

const hasDocs = db.prepare('SELECT 1 FROM documents WHERE user_id = ? LIMIT 1');
const revokeAll = db.prepare("UPDATE recovery_tokens SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL");
const insert = db.prepare('INSERT INTO recovery_tokens (token_hash, user_id) VALUES (?, ?)');
const lookup = db.prepare('SELECT user_id FROM recovery_tokens WHERE token_hash = ? AND revoked_at IS NULL');
const ensureUser = db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)');
const moveDocs = db.prepare('UPDATE documents SET user_id = ? WHERE user_id = ?');
const moveTokens = db.prepare('UPDATE recovery_tokens SET revoked_at = datetime(\'now\') WHERE user_id = ? AND revoked_at IS NULL');

recoveryRouter.post('/link', (req, res) => {
  const { userId } = req.body ?? {};
  if (!USER_ID.test(userId ?? '')) return res.status(400).json({ error: 'invalid_user' });
  if (!hasDocs.get(userId)) return res.status(404).json({ error: 'no_documents' });
  const token = randomBytes(32).toString('base64url'); // 43 characters
  db.transaction(() => {
    revokeAll.run(userId);
    insert.run(tokenHash(`recovery:${token}`), userId);
  })();
  res.status(201).json({ token });
});

recoveryRouter.post('/restore', (req, res) => {
  const { token, userId } = req.body ?? {};
  if (!TOKEN.test(token ?? '')) return res.status(400).json({ error: 'invalid_link' });
  const row = lookup.get(tokenHash(`recovery:${token}`));
  if (!row) return res.status(404).json({ error: 'link_not_valid' });
  const owner = row.user_id;
  let merged = 0;
  if (USER_ID.test(userId ?? '') && userId !== owner) {
    db.transaction(() => {
      ensureUser.run(owner);
      merged = moveDocs.run(owner, userId).changes;
      moveTokens.run(userId); // the other ID's old links no longer point anywhere useful
    })();
  }
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.json({ userId: owner, merged });
});
