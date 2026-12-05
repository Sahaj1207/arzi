// Reviewer API (advocates and notaries). Every route needs a signed-in reviewer
// (401) and accepts JSON only (415). A case must be claimed before its details are
// shown or changed; only the reviewer holding it, who must also be eligible, may
// edit, approve, request changes or release it (403).
//
//   GET  /api/advocate/queue                  { open, mine, waiting, done, counts }
//   GET  /api/advocate/items/:id              full case (holder) or 403 claim_first + summary
//   POST /api/advocate/items/:id/claim        atomic; 409 taken if someone else holds it
//   POST /api/advocate/items/:id/release      { reason? } → back to the queue
//   POST /api/advocate/items/:id/edit         { notice?, summary?, version } → new version
//   POST /api/advocate/items/:id/approve      { notice?, summary?, version? }
//   POST /api/advocate/items/:id/request-changes  { note, notice?, summary?, version? }
//   POST /api/advocate/items/:id/handled      consultation requests: done
// version = the version number the edits started from; a newer one exists → 409 stale_version.
import { Router } from 'express';
import { fieldsFor, kindFromDocKind } from '@arzi/shared';
import { db } from '../db.js';
import { serializeDocument, getDocumentRow } from './documents.js';
import { requireReviewer, jsonOnly } from '../auth/middleware.js';
import { publicReviewer } from '../auth/accounts.js';
import { audit, auditTrail } from '../audit.js';
import { claim, release, holder, isEligible, itemType, queueFor, summaryItem, OPEN, FINAL, CONSULT_KINDS } from '../queue.js';

export const advocateRouter = Router();
advocateRouter.use(jsonOnly, requireReviewer);

const latestVersion = db.prepare('SELECT * FROM versions WHERE document_id = ? ORDER BY version_no DESC LIMIT 1');
const insertVersion = db.prepare(
  'INSERT INTO versions (document_id, version_no, notice_text, summary_text, author) VALUES (?, ?, ?, ?, ?)',
);
const insertReview = db.prepare('INSERT INTO reviews (document_id, action, note) VALUES (?, ?, ?)');
const setStatus = db.prepare("UPDATE documents SET status = ?, updated_at = datetime('now') WHERE id = ?");
const setApproved = db.prepare("UPDATE documents SET status = 'approved', approved_by = ?, updated_at = datetime('now') WHERE id = ?");

const bad = (res, error, status = 400, extra = {}) => res.status(status).json({ error, ...extra });

const inQueue = (row) => row && (CONSULT_KINDS.includes(row.kind) || itemType(row) !== 'consultation');

// Everything the holder of a case sees.
function fullItem(row, reviewer) {
  const type = itemType(row);
  const base = { type, summary: summaryItem(row, reviewer), audit: auditTrail(row.id), reviewer: publicReviewer(reviewer) };
  if (type === 'consultation') {
    const s = JSON.parse(row.transcript || '{}');
    const consult = row.kind === 'consultation' ? JSON.parse(row.fields_json || '{}') : null;
    return { ...base, id: row.id, status: row.status, language: row.language, problem: s.problem ?? '', consultation: consult };
  }
  return {
    ...base,
    ...serializeDocument(row, { raw: true, versions: true }),
    fieldOrder: fieldsFor(kindFromDocKind(row.kind)).map((f) => f.id),
  };
}

// The case, if this reviewer may act on it now; otherwise sends the error and returns null.
function heldCase(req, res) {
  const row = getDocumentRow(req.params.id);
  if (!inQueue(row)) return bad(res, 'not_found', 404) && null;
  const r = req.reviewer;
  if (!isEligible(r, row)) return bad(res, 'not_eligible', 403) && null;
  if (holder(row) !== r.id) return bad(res, 'not_claimer', 403) && null;
  return row;
}

// Saves the reviewer's edits as a new version. Returns an error code or null.
function saveEdits(row, body, reviewer) {
  const v = latestVersion.get(row.id);
  const { notice, summary, version } = body ?? {};
  const edited = typeof notice === 'string' || typeof summary === 'string';
  if (version != null && Number(version) !== v.version_no) return 'stale_version';
  if (edited && version == null) return 'version_required';
  const newNotice = typeof notice === 'string' ? notice.trim() : v.notice_text;
  const newSummary = typeof summary === 'string' ? summary.trim() : v.summary_text;
  if (!newNotice || newNotice.length > 20000 || newSummary.length > 10000) return 'invalid_text';
  if (newNotice === v.notice_text && newSummary === v.summary_text) return null; // nothing changed
  insertVersion.run(row.id, v.version_no + 1, newNotice, newSummary, 'advocate');
  audit(row.id, reviewer, 'edited', { versionNo: v.version_no + 1 });
  return null;
}
const errStatus = (e) => (e === 'stale_version' ? 409 : 400);

// ---------- routes ----------
advocateRouter.get('/queue', (req, res) => {
  const q = queueFor(req.reviewer);
  res.json({ ...q, counts: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, v.length])), reviewer: publicReviewer(req.reviewer) });
});

advocateRouter.get('/items/:id', (req, res) => {
  const row = getDocumentRow(req.params.id);
  if (!inQueue(row)) return bad(res, 'not_found', 404);
  const r = req.reviewer;
  const by = holder(row);
  if (by === r.id) return res.json(fullItem(row, r));
  if (!isEligible(r, row)) return bad(res, 'not_eligible', 403);
  // Before claiming: the summary only.
  return bad(res, by == null ? 'claim_first' : 'taken', 403, { summary: by == null ? summaryItem(row, r) : null });
});

advocateRouter.post('/items/:id/claim', (req, res) => {
  const row = getDocumentRow(req.params.id);
  if (!inQueue(row)) return bad(res, 'not_found', 404);
  const r = req.reviewer;
  if (!isEligible(r, row)) return bad(res, 'not_eligible', 403);
  if (!OPEN.includes(row.status)) return bad(res, 'not_open', 409);
  if (holder(row) === r.id) return res.json(fullItem(row, r)); // already yours
  if (!claim(row, r)) return bad(res, 'taken', 409);
  audit(row.id, r, 'claimed');
  res.json(fullItem(getDocumentRow(row.id), r));
});

advocateRouter.post('/items/:id/release', (req, res) => {
  const row = heldCase(req, res);
  if (!row) return;
  const reason = String(req.body?.reason ?? '').trim();
  if (reason.length > 500) return bad(res, 'reason_too_long');
  if (FINAL.has(row.status)) return bad(res, 'not_open', 409);
  release(row, req.reviewer);
  audit(row.id, req.reviewer, 'released', { note: reason });
  res.json({ ok: true });
});

advocateRouter.post('/items/:id/edit', (req, res) => {
  const row = heldCase(req, res);
  if (!row) return;
  if (itemType(row) === 'consultation') return bad(res, 'not_a_document');
  if (row.status !== 'pending_review') return bad(res, 'not_pending', 409);
  if (req.body?.version == null) return bad(res, 'version_required');
  let error = null;
  db.transaction(() => {
    error = saveEdits(row, req.body, req.reviewer);
  })();
  if (error) return bad(res, error, errStatus(error));
  res.json(fullItem(getDocumentRow(row.id), req.reviewer));
});

function decide(action) {
  return (req, res) => {
    const row = heldCase(req, res);
    if (!row) return;
    if (itemType(row) === 'consultation') return bad(res, 'not_a_document');
    if (row.status !== 'pending_review') return bad(res, 'not_pending', 409);
    const note = String(req.body?.note ?? '').trim();
    if (action === 'request_changes' && !note) return bad(res, 'note_required');
    if (note.length > 1000) return bad(res, 'note_too_long');

    const r = req.reviewer;
    let error = null;
    db.transaction(() => {
      error = saveEdits(row, req.body, r);
      if (error) return;
      insertReview.run(row.id, action, note);
      const v = latestVersion.get(row.id).version_no;
      if (action === 'approve') {
        setApproved.run(r.id, row.id);
        audit(row.id, r, 'approved', { note, versionNo: v });
      } else {
        // The same reviewer keeps the case while the citizen fixes it (the clock stops).
        setStatus.run('changes_requested', row.id);
        audit(row.id, r, 'changes_requested', { note, versionNo: v });
      }
    })();
    if (error) return bad(res, error, errStatus(error));
    res.json(fullItem(getDocumentRow(row.id), r));
  };
}
advocateRouter.post('/items/:id/approve', decide('approve'));
advocateRouter.post('/items/:id/request-changes', decide('request_changes'));

advocateRouter.post('/items/:id/handled', (req, res) => {
  const row = heldCase(req, res);
  if (!row) return;
  if (itemType(row) !== 'consultation') return bad(res, 'not_a_consultation');
  const note = String(req.body?.note ?? '').trim().slice(0, 1000);
  db.transaction(() => {
    setStatus.run('handled', row.id);
    audit(row.id, req.reviewer, 'handled', { note });
  })();
  res.json(fullItem(getDocumentRow(row.id), req.reviewer));
});
