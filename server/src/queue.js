// The review queue. Notices, affidavits and consultation requests enter one queue.
//   - Eligibility: notices and consultations → advocates, affidavits → notaries, and
//     the case's language must be one the reviewer reviews.
//   - A reviewer claims a case; the claim is atomic (one UPDATE that only succeeds
//     while nobody else holds it), so two reviewers can never both get it.
//   - A claim expires after CLAIM_TTL seconds, but only while it is the reviewer's
//     turn (pending review / open consultation). Expiry is worked out on every read
//     and claim, nothing is scheduled. While the citizen fixes details the clock stops;
//     it restarts when the fix arrives (documents.js, revise).
//   - Citizens never choose or see a list of reviewers (Bar Council of India Rule 36).
import { familyFor, kindFromDocKind, noticeParties, NOTICE_DOC_KINDS } from '@arzi/shared';
import { db } from './db.js';
import { config } from './config.js';
import { reviewers } from './auth/accounts.js';

export const CONSULT_KINDS = ['consultation', 'advocate_note'];
const QUEUE_KINDS = [...NOTICE_DOC_KINDS, ...CONSULT_KINDS];
const KINDS_SQL = QUEUE_KINDS.map((k) => `'${k}'`).join(', ');
// Statuses in which it is the reviewer's turn (the claim clock runs).
export const OPEN = ['pending_review', 'requested', 'noted'];
const OPEN_SQL = OPEN.map((s) => `'${s}'`).join(', ');
export const FINAL = new Set(['approved', 'consented', 'handled']);

const ttl = () => `-${config.claimTtl} seconds`;
const utc = (s) => (s ? `${s.replace(' ', 'T')}Z` : null);

// 'notice' | 'affidavit' | 'consultation'
export function itemType(row) {
  if (CONSULT_KINDS.includes(row.kind)) return 'consultation';
  return familyFor(kindFromDocKind(row.kind))?.type === 'affidavit' ? 'affidavit' : 'notice';
}
export const roleFor = (row) => (itemType(row) === 'affidavit' ? 'notary' : 'advocate');

export function isEligible(reviewer, row) {
  if (!reviewer) return false;
  if (reviewer.role === 'system') return true;
  return reviewer.role === roleFor(row) && reviewer.languages.includes(row.language);
}

// Is any reviewer account able to take this case? (If not, the citizen is told honestly.)
export const anyReviewerFor = (row) => reviewers().some((r) => isEligible(r, row));

const claimExpired = (row) =>
  OPEN.includes(row.status) && row.claimed_at && Date.parse(utc(row.claimed_at)) + config.claimTtl * 1000 <= Date.now();
// The reviewer id holding the case now (null if free or expired).
export const holder = (row) => (row.claimed_by != null && !claimExpired(row) ? row.claimed_by : null);

const claimStmt = db.prepare(`
  UPDATE documents SET claimed_by = ?, claimed_at = datetime('now')
  WHERE id = ? AND status IN (${OPEN_SQL})
    AND (claimed_by IS NULL OR claimed_by = ? OR claimed_at <= datetime('now', ?))`);
const releaseStmt = db.prepare('UPDATE documents SET claimed_by = NULL, claimed_at = NULL WHERE id = ? AND claimed_by = ?');

// true if this reviewer now holds the case.
export const claim = (row, reviewer) => claimStmt.run(reviewer.id, row.id, reviewer.id, ttl()).changes === 1;
export const release = (row, reviewer) => releaseStmt.run(row.id, reviewer.id).changes === 1;

const queueRows = db.prepare(`SELECT * FROM documents WHERE kind IN (${KINDS_SQL}) ORDER BY created_at ASC, rowid ASC LIMIT 500`);
const latestVersionNo = db.prepare('SELECT MAX(version_no) AS n FROM versions WHERE document_id = ?');

// The summary a reviewer sees before claiming: type, language, amount, waiting time.
// No names, addresses or story until the case is claimed.
export function summaryItem(row, reviewer) {
  const type = itemType(row);
  const fields = type === 'consultation' ? {} : JSON.parse(row.fields_json || '{}');
  const consult = type === 'consultation' && row.kind === 'consultation' ? JSON.parse(row.fields_json || '{}') : null;
  const by = holder(row);
  return {
    id: row.id,
    type,
    noticeKind: type === 'consultation' ? null : kindFromDocKind(row.kind),
    category: consult?.category ?? (type === 'consultation' ? 'other' : null),
    language: row.language,
    amount: type === 'consultation' ? null : noticeParties(kindFromDocKind(row.kind), fields).amount,
    status: row.status,
    // Waiting since: when the case last came to the reviewer (created or fixed by the citizen).
    waitingSince: utc(row.updated_at),
    version: type === 'consultation' ? null : latestVersionNo.get(row.id).n ?? 0,
    mine: by === reviewer.id || (by == null && row.claimed_by === reviewer.id && FINAL.has(row.status)),
    claimExpiresAt: by != null && OPEN.includes(row.status) ? new Date(Date.parse(utc(row.claimed_at)) + config.claimTtl * 1000).toISOString() : null,
    isSample: row.is_sample === 1,
  };
}

// Buckets for the reviewer's desk:
//   open      unclaimed (or expired) cases this reviewer may take
//   mine      cases this reviewer holds, their turn
//   waiting   this reviewer's cases waiting for the citizen's fix
//   done      cases this reviewer approved / handled
export function bucketOf(row, reviewer) {
  const by = holder(row);
  if (OPEN.includes(row.status) && by == null) return isEligible(reviewer, row) ? 'open' : null;
  if (row.claimed_by !== reviewer.id) return null;
  if (OPEN.includes(row.status)) return 'mine';
  if (row.status === 'changes_requested') return 'waiting';
  if (FINAL.has(row.status)) return 'done';
  return null;
}

export function queueFor(reviewer) {
  const out = { open: [], mine: [], waiting: [], done: [] };
  for (const row of queueRows.all()) {
    const b = bucketOf(row, reviewer);
    if (b) out[b].push(summaryItem(row, reviewer));
  }
  out.done.reverse(); // newest first
  return out;
}

// ---------- decisions (shared by the advocate API and the sample auto-approval) ----------
const insertReview = db.prepare('INSERT INTO reviews (document_id, action, note) VALUES (?, ?, ?)');
const setApproved = db.prepare("UPDATE documents SET status = 'approved', approved_by = ?, updated_at = datetime('now') WHERE id = ?");

// "Try a sample case": approved by the system account (no login), audited as automatic.
export const SAMPLE_NOTE = 'Sample document — auto-approved for the demo. Not reviewed by an advocate.';
export function autoApprove(id, system) {
  db.transaction(() => {
    insertReview.run(id, 'approve', SAMPLE_NOTE);
    setApproved.run(system.id, id);
    db.prepare("INSERT INTO audit (document_id, reviewer_id, actor, action, note, version_no) VALUES (?, ?, ?, 'auto_approved', ?, ?)").run(
      id,
      system.id,
      system.name,
      SAMPLE_NOTE,
      latestVersionNo.get(id).n ?? null,
    );
  })();
}
