// Append-only audit trail of everything a reviewer (or the automatic sample approval)
// does to a case: claimed, released (with reason), edited, changes_requested,
// approved, auto_approved, handled. Rows are only ever inserted.
import { db } from './db.js';

const insert = db.prepare('INSERT INTO audit (document_id, reviewer_id, actor, action, note, version_no) VALUES (?, ?, ?, ?, ?, ?)');
const forDoc = db.prepare('SELECT * FROM audit WHERE document_id = ? ORDER BY id');

export function audit(documentId, reviewer, action, { note = '', versionNo = null } = {}) {
  insert.run(documentId, reviewer?.id ?? null, reviewer?.name ?? 'unknown', action, String(note).slice(0, 1000), versionNo);
}

export const auditTrail = (documentId) =>
  forDoc.all(documentId).map((a) => ({
    action: a.action,
    actor: a.actor,
    note: a.note,
    versionNo: a.version_no,
    at: `${a.created_at.replace(' ', 'T')}Z`, // stored in UTC
  }));
