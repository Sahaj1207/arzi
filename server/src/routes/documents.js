// Citizen-side documents API. No login: each request carries the anonymous
// userId from the browser, and a citizen can only read their own documents.
//
//   POST /api/documents          save a finished interview → draft v1, status pending_review
//   GET  /api/documents?userId=  the citizen's documents (history)
//   GET  /api/documents/:id?userId=   one document: status, fields, latest version, advocate notes
//   POST /api/documents/:id/revise    citizen fixed details after "request changes" → next version
//   POST /api/notes              "not a deposit problem" noted for an advocate
//   POST /api/documents/:id/consent?userId=&method=&transcript=   body: the recorded audio (optional)
//   GET  /api/documents/:id/consent-audio?userId=                 play the recording back
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import { LANGUAGES, INTERVIEW_READY_BETA, KIND_IDS, fieldsFor, docKindFor, kindFromDocKind, isValidFieldValue, NOTICE_DOC_KINDS, familyFor } from '@arzi/shared';
import { db } from '../db.js';
import { config } from '../config.js';
import { draftDocument } from '../drafting/index.js';
import { withReviewLine, withSampleLine, approvedSummary, draftFromTemplates } from '@arzi/shared/drafting/index';
import { findById } from '../auth/accounts.js';
import { anyReviewerFor } from '../queue.js';
// Every notice docKind ('deposit_notice', 'loan_notice', 'owed_notice', …), from code, for SQL.
const NOTICE_KINDS_SQL = NOTICE_DOC_KINDS.map((k) => `'${k}'`).join(', ');

export const documentsRouter = Router();
export const notesRouter = Router();

const LANG_CODES = new Set([...LANGUAGES.map((l) => l.code), ...INTERVIEW_READY_BETA]);
const USER_ID = /^[A-Za-z0-9-]{8,64}$/;

const bad = (res, error, status = 400) => res.status(status).json({ error });

// Extra facts from the story (AI mode): at most 4 short plain sentences.
function cleanFacts(facts) {
  if (!Array.isArray(facts)) return [];
  return facts
    .map((x) => ({ en: String(x?.en ?? '').trim().slice(0, 240), local: String(x?.local ?? '').trim().slice(0, 240) }))
    .filter((x) => x.en && x.local)
    .slice(0, 4);
}

function cleanTranscript(transcript) {
  if (!Array.isArray(transcript)) return [];
  return transcript.slice(0, 200).map((e) => ({
    q: String(e?.q ?? '').slice(0, 1000),
    a: String(e?.a ?? '').slice(0, 2000),
    via: e?.via === 'keyboard' ? 'keyboard' : 'voice',
  }));
}

const ensureUser = db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)');

// ---------- queries ----------
const insertDoc = db.prepare(`
  INSERT INTO documents (id, user_id, kind, language, status, transcript, fields_json, is_sample)
  VALUES (@id, @userId, @kind, @lang, @status, @transcript, @fields, @isSample)`);
const insertVersion = db.prepare(`
  INSERT INTO versions (document_id, version_no, notice_text, summary_text, author)
  VALUES (?, ?, ?, ?, ?)`);
const getDoc = db.prepare('SELECT * FROM documents WHERE id = ?');
const latestVersion = db.prepare(
  'SELECT * FROM versions WHERE document_id = ? ORDER BY version_no DESC LIMIT 1',
);
const reviewsFor = db.prepare('SELECT action, note, created_at FROM reviews WHERE document_id = ? ORDER BY id');
const docsForUser = db.prepare(
  `SELECT * FROM documents WHERE user_id = ? AND kind IN (${NOTICE_KINDS_SQL}) ORDER BY created_at DESC, rowid DESC LIMIT 100`,
);
const allVersions = db.prepare(
  'SELECT version_no, notice_text, summary_text, author, created_at FROM versions WHERE document_id = ? ORDER BY version_no',
);
const updateForRevision = db.prepare(`
  UPDATE documents SET status = 'pending_review', fields_json = ?, transcript = ?, updated_at = datetime('now'),
    -- the same reviewer keeps the case; their clock restarts now that the fix has arrived
    claimed_at = CASE WHEN claimed_by IS NULL THEN NULL ELSE datetime('now') END
  WHERE id = ?`);

const latestConsent = db.prepare(
  'SELECT c.*, v.version_no FROM consents c JOIN versions v ON v.id = c.version_id WHERE c.document_id = ? ORDER BY c.id DESC LIMIT 1',
);
const insertConsent = db.prepare(
  'INSERT INTO consents (document_id, version_id, audio_path, transcript, method) VALUES (?, ?, ?, ?, ?)',
);

// Audio types browsers record (Chrome/Android: webm, Firefox: ogg, Safari: mp4).
const AUDIO_TYPES = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' };
const EXT_TYPES = Object.fromEntries(Object.entries(AUDIO_TYPES).map(([type, ext]) => [ext, type]));
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

const APPROVED = new Set(['approved', 'consented']);
const shapeVersion = (v) => ({
  no: v.version_no,
  notice: v.notice_text,
  summary: v.summary_text,
  author: v.author,
  createdAt: v.created_at,
});

// Shapes a DB row into what the browser gets (shared with the advocate API).
//   raw: true → notice exactly as stored (for the advocate's editor)
//   versions: true → include every version (history, advocate)
export function serializeDocument(row, { withVersion = true, raw = false, versions = false } = {}) {
  const stored = JSON.parse(row.transcript || '{}');
  const out = {
    id: row.id,
    kind: row.kind,
    noticeKind: kindFromDocKind(row.kind), // 'deposit' | 'loan' | a family id ('owed', 'nameAffidavit')
    // 'notice' or 'affidavit'; an affidavit is written in the language the citizen chose.
    docType: familyFor(kindFromDocKind(row.kind))?.type ?? 'notice',
    status: row.status,
    language: row.language,
    problem: stored.problem ?? '',
    transcript: stored.entries ?? [],
    fields: JSON.parse(row.fields_json || '{}'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isSample: row.is_sample === 1,
  };
  // Who approved it (factual details only), or that it was approved automatically (sample).
  const approver = APPROVED.has(row.status) ? findById(row.approved_by) : null;
  out.autoApproved = approver?.role === 'system';
  out.reviewer = approver && !out.autoApproved
    ? { name: approver.name, role: approver.role, number: approver.number, practice: approver.practice }
    : null;
  // No reviewer account covers this language / document type: say so honestly.
  out.waitingForReviewer = row.status === 'pending_review' && !anyReviewerFor(row);
  out.documentLanguage = out.docType === 'affidavit' ? out.fields.affidavitLanguage?.code ?? 'en' : 'en';
  if (withVersion) {
    const v = latestVersion.get(row.id);
    out.version = v ? shapeVersion(v) : null;
    // Only a notice approved by an advocate carries "Reviewed by Advocate [their name]";
    // a sample approved automatically says so instead.
    // (An affidavit carries no such line: the notary seals the printed copy in person.)
    if (out.version && !raw && APPROVED.has(row.status) && out.docType === 'notice') {
      if (out.autoApproved) out.version.notice = withSampleLine(out.version.notice);
      else if (out.reviewer) out.version.notice = withReviewLine(out.version.notice, out.reviewer.name);
    }
    out.reviews = reviewsFor.all(row.id).map((r) => ({ action: r.action, note: r.note, createdAt: r.created_at }));
  }
  if (versions) out.versions = allVersions.all(row.id).map(shapeVersion);
  // Approved: "An advocate has checked this notice." instead of "checks … before it is final".
  if (APPROVED.has(row.status) && out.docType === 'notice') {
    const approved = [out.version, out.versions?.at(-1)].filter(Boolean);
    for (const v of approved) v.summary = approvedSummary(v.summary, { sample: out.autoApproved });
  }
  const c = latestConsent.get(row.id);
  out.consent = c
    ? { method: c.method, transcript: c.transcript, hasAudio: Boolean(c.audio_path), versionNo: c.version_no, createdAt: c.created_at }
    : null;
  return out;
}

export const getDocumentRow = (id) => getDoc.get(id);

// Saves a new notice (fields already validated) and drafts version 1.
// Used by the interview, the sample case and the startup seed.
// ai: { userId, ip } when the citizen agreed to AI services (enables name transliteration).
// facts: extra facts from the story (AI mode only); kept with the transcript so a
// redraft after "Request changes" keeps them.
// kind: 'deposit' (default) | 'loan'.
// noticeFields: the same details prepared for the English notice by "Better accuracy"
// (names in English letters); the summary keeps `fields` as the citizen said them.
export async function createDocument({ id = randomUUID(), userId, lang, kind = 'deposit', problem = '', transcript = [], fields, noticeFields = null, facts = [], isSample = false, meta = {}, ai = null }) {
  const clean = Object.fromEntries(fieldsFor(kind).map((f) => [f.id, fields[f.id]]));
  const storyFacts = cleanFacts(facts);
  const draft = noticeFields
    ? { ...draftFromTemplates({ fields: Object.fromEntries(fieldsFor(kind).map((f) => [f.id, noticeFields[f.id]])), summaryFields: clean, lang, kind, facts: storyFacts }) }
    : await draftDocument({ fields: clean, lang, kind, ai, facts: storyFacts });
  db.transaction(() => {
    ensureUser.run(userId);
    insertDoc.run({
      id,
      userId,
      kind: docKindFor(kind),
      lang,
      status: 'pending_review',
      transcript: JSON.stringify({ problem: String(problem).slice(0, 4000), entries: cleanTranscript(transcript), storyFacts, ...meta }),
      fields: JSON.stringify(clean),
      isSample: isSample ? 1 : 0,
    });
    insertVersion.run(id, 1, draft.notice, draft.summary, 'system');
  })();
  return getDoc.get(id);
}

// ---------- routes ----------
documentsRouter.post('/', async (req, res, next) => {
  try {
    const { userId, lang, kind = 'deposit', problem = '', transcript, fields, noticeFields = null, facts = [], sample = false, aiConsent = null } = req.body ?? {};
    if (!USER_ID.test(userId ?? '')) return bad(res, 'invalid_user');
    if (!LANG_CODES.has(lang)) return bad(res, 'invalid_language');
    if (!KIND_IDS.includes(kind)) return bad(res, 'invalid_kind');
    if (!fields || typeof fields !== 'object') return bad(res, 'missing_fields');
    for (const f of fieldsFor(kind)) {
      if (!isValidFieldValue(f, fields[f.id])) return bad(res, `invalid_field:${f.id}`);
      if (noticeFields && !isValidFieldValue(f, noticeFields[f.id])) return bad(res, `invalid_field:${f.id}`);
    }
    const row = await createDocument({
      noticeFields: noticeFields && typeof noticeFields === 'object' ? noticeFields : null,
      userId,
      lang,
      kind,
      problem,
      transcript,
      fields,
      // Story facts come from the AI, so only with the citizen's consent.
      facts: aiConsent === true ? facts : [],
      isSample: sample === true,
      // Whether the citizen allowed outside AI services this session (null = never asked: no keys).
      meta: { aiConsent: typeof aiConsent === 'boolean' ? aiConsent : null },
      // Templates only: the citizen saw this exact draft in "What the advocate will see"
      // (names already prepared by /api/ai/prepare when "Better accuracy" is on).
      ai: null,
    });
    res.status(201).json(serializeDocument(row));
  } catch (err) {
    next(err);
  }
});

// "Delete my documents" (DPDP Act: the citizen can erase their data). Removes every
// document of this anonymous user (notices, consultation requests), their versions,
// reviews and consent records, the consent recordings and PDFs on disk, and the
// user's usage counters. Cannot be undone; the app asks for confirmation first.
const docIdsForUser = db.prepare('SELECT id FROM documents WHERE user_id = ?');
const consentFilesFor = db.prepare('SELECT audio_path FROM consents WHERE document_id = ?');
const eraseStatements = [
  'DELETE FROM consents WHERE document_id = ?',
  'DELETE FROM reviews WHERE document_id = ?',
  'DELETE FROM versions WHERE document_id = ?',
  'DELETE FROM documents WHERE id = ?',
].map((sql) => db.prepare(sql));
const eraseUsage = db.prepare("DELETE FROM usage WHERE subject = ?");
const eraseUser = db.prepare('DELETE FROM users WHERE id = ?');
const eraseRecovery = db.prepare('DELETE FROM recovery_tokens WHERE user_id = ?'); // documents links

// Erases documents with their versions, reviews, consent recordings and PDFs.
function eraseDocuments(ids, extra = () => {}) {
  const files = ids.flatMap((id) => consentFilesFor.all(id).map((c) => c.audio_path).filter(Boolean));
  db.transaction(() => {
    for (const id of ids) for (const stmt of eraseStatements) stmt.run(id);
    extra();
  })();
  const pdfDir = path.join(config.dataDir, 'pdfs');
  const pdfs = fs.existsSync(pdfDir) ? fs.readdirSync(pdfDir).filter((f) => ids.some((id) => f.startsWith(id))) : [];
  for (const rel of [...files, ...pdfs.map((f) => path.join('pdfs', f))]) {
    try {
      fs.rmSync(path.join(config.dataDir, rel), { force: true });
    } catch (err) {
      console.warn('[delete] could not remove', rel, err.message);
    }
  }
  return { documents: ids.length, files: files.length + pdfs.length };
}

export function deleteUserData(userId) {
  const ids = docIdsForUser.all(userId).map((r) => r.id);
  return eraseDocuments(ids, () => {
    eraseUsage.run(`user:${userId}`);
    eraseRecovery.run(userId);
    eraseUser.run(userId);
  });
}

// One document (My documents: the "⋯" menu, or Select mode, which sends one
// request per document). Same 404 for "not found" and "not yours".
documentsRouter.delete('/:id', (req, res) => {
  const { userId } = req.query;
  if (!USER_ID.test(userId ?? '')) return bad(res, 'invalid_user');
  const row = getDoc.get(req.params.id);
  if (!row || row.user_id !== userId) return bad(res, 'not_found', 404);
  res.json({ deleted: eraseDocuments([row.id]) });
});

documentsRouter.delete('/', (req, res) => {
  const { userId } = req.query;
  if (!USER_ID.test(userId ?? '')) return bad(res, 'invalid_user');
  res.json({ deleted: deleteUserData(userId) });
});

documentsRouter.get('/', (req, res) => {
  const { userId } = req.query;
  if (!USER_ID.test(userId ?? '')) return bad(res, 'invalid_user');
  res.json(docsForUser.all(userId).map((row) => serializeDocument(row, { versions: true })));
});

documentsRouter.get('/:id', (req, res) => {
  const { userId } = req.query;
  const row = getDoc.get(req.params.id);
  // Same answer for "not found" and "not yours", so IDs cannot be probed.
  if (!row || row.user_id !== userId) return bad(res, 'not_found', 404);
  res.json(serializeDocument(row, { versions: true }));
});

// After the advocate asks for changes, the citizen corrects details by voice.
// The notice is redrafted from the corrected fields and becomes the next version.
documentsRouter.post('/:id/revise', async (req, res, next) => {
  try {
    const { userId, fields, transcript } = req.body ?? {};
    const row = getDoc.get(req.params.id);
    if (!row || row.user_id !== userId) return bad(res, 'not_found', 404);
    if (row.status !== 'changes_requested') return bad(res, 'not_editable', 409);
    if (!fields || typeof fields !== 'object') return bad(res, 'missing_fields');
    const kind = kindFromDocKind(row.kind);
    for (const f of fieldsFor(kind)) {
      if (!isValidFieldValue(f, fields[f.id])) return bad(res, `invalid_field:${f.id}`);
    }
    const clean = Object.fromEntries(fieldsFor(kind).map((f) => [f.id, fields[f.id]]));
    const stored = JSON.parse(row.transcript || '{}');
    const ai = stored.aiConsent === true ? { userId, ip: req.ip } : null;
    const draft = await draftDocument({ fields: clean, lang: row.language, kind, ai, facts: stored.storyFacts ?? [] });

    stored.entries = [...(stored.entries ?? []), ...cleanTranscript(transcript)].slice(-400);
    const nextNo = (latestVersion.get(row.id)?.version_no ?? 0) + 1;

    db.transaction(() => {
      insertVersion.run(row.id, nextNo, draft.notice, draft.summary, 'citizen');
      updateForRevision.run(JSON.stringify(clean), JSON.stringify(stored), row.id);
    })();
    res.json(serializeDocument(getDoc.get(row.id), { versions: true }));
  } catch (err) {
    next(err);
  }
});

// Spoken consent to the approved notice. The body is the raw audio recording
// (MediaRecorder output). method=button with an empty body is the fallback when
// the phone could not record (mic busy / no MediaRecorder).
documentsRouter.post(
  '/:id/consent',
  express.raw({ type: () => true, limit: MAX_AUDIO_BYTES }),
  (req, res) => {
    const { userId, method = 'voice', transcript = '' } = req.query;
    const row = getDoc.get(req.params.id);
    if (!row || row.user_id !== userId) return bad(res, 'not_found', 404);
    if (row.status !== 'approved') return bad(res, 'not_approved', 409);
    if (!['voice', 'button'].includes(method)) return bad(res, 'invalid_method');

    const audio = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const type = String(req.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase();
    let audioPath = '';
    if (audio.length > 0) {
      const ext = AUDIO_TYPES[type];
      if (!ext) return bad(res, 'unsupported_audio');
      audioPath = path.join('recordings', `${row.id}-${Date.now()}.${ext}`);
      fs.writeFileSync(path.join(config.dataDir, audioPath), audio);
    } else if (method === 'voice' && !String(transcript).trim()) {
      // A spoken "yes" needs either the recording or, if the phone could not record, the words heard.
      return bad(res, 'missing_audio');
    }

    const version = latestVersion.get(row.id);
    db.transaction(() => {
      insertConsent.run(row.id, version.id, audioPath, String(transcript).slice(0, 1000), method);
      db.prepare("UPDATE documents SET status = 'consented', updated_at = datetime('now') WHERE id = ?").run(row.id);
    })();
    res.status(201).json(serializeDocument(getDoc.get(row.id), { versions: true }));
  },
);

documentsRouter.get('/:id/consent-audio', (req, res) => {
  const row = getDoc.get(req.params.id);
  if (!row || row.user_id !== req.query.userId) return bad(res, 'not_found', 404);
  const c = latestConsent.get(row.id);
  if (!c?.audio_path) return bad(res, 'no_audio', 404);
  const file = path.join(config.dataDir, c.audio_path);
  if (!fs.existsSync(file)) return bad(res, 'no_audio', 404);
  res.type(EXT_TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream');
  res.sendFile(file);
});

notesRouter.post('/', (req, res) => {
  const { userId, lang, problem = '', transcript } = req.body ?? {};
  if (!USER_ID.test(userId ?? '')) return bad(res, 'invalid_user');
  if (!LANG_CODES.has(lang)) return bad(res, 'invalid_language');
  if (!String(problem).trim()) return bad(res, 'missing_problem');
  const id = randomUUID();
  db.transaction(() => {
    ensureUser.run(userId);
    insertDoc.run({
      id,
      userId,
      kind: 'advocate_note',
      lang,
      status: 'noted',
      transcript: JSON.stringify({ problem: String(problem).slice(0, 4000), entries: cleanTranscript(transcript) }),
      fields: '{}',
      isSample: 0,
    });
  })();
  res.status(201).json({ id, status: 'noted' });
});
