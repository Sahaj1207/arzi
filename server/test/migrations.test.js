// A database from round 2 (no accounts, no claims, an approved notice) must keep working:
// migrations add what is missing, old documents start unclaimed, old approvals keep a
// named reviewer, and running the migrations again changes nothing.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { setupServer } from './helpers.js';
import { FIELDS_OK } from './fixtures.js';

// Build the old database before the app opens it.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-old-'));
const old = new Database(path.join(dir, 'arzi.db'));
old.exec(`
  CREATE TABLE users (id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE documents (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), kind TEXT NOT NULL DEFAULT 'deposit_notice',
    language TEXT NOT NULL, status TEXT NOT NULL, transcript TEXT NOT NULL DEFAULT '', fields_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE versions (id INTEGER PRIMARY KEY AUTOINCREMENT, document_id TEXT NOT NULL REFERENCES documents(id), version_no INTEGER NOT NULL,
    notice_text TEXT NOT NULL, summary_text TEXT NOT NULL, author TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (document_id, version_no));
  CREATE TABLE reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, document_id TEXT NOT NULL REFERENCES documents(id), action TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  INSERT INTO users (id) VALUES ('old-citizen-0001');
  INSERT INTO documents (id, user_id, language, status, fields_json) VALUES ('old-pending', 'old-citizen-0001', 'en', 'pending_review', '${JSON.stringify(FIELDS_OK)}');
  INSERT INTO documents (id, user_id, language, status, fields_json) VALUES ('old-approved', 'old-citizen-0001', 'en', 'approved', '${JSON.stringify(FIELDS_OK)}');
  INSERT INTO versions (document_id, version_no, notice_text, summary_text, author) VALUES ('old-pending', 1, 'LEGAL NOTICE (old)', 'summary', 'system');
  INSERT INTO versions (document_id, version_no, notice_text, summary_text, author) VALUES ('old-approved', 1, 'LEGAL NOTICE (old, approved)', 'summary', 'system');
`);
old.close();

const s = setupServer({ DATA_DIR: dir });
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('an old database opens: new columns and tables exist, old cases start unclaimed', async () => {
  const { db } = await import('../src/db.js');
  const cols = db.prepare('PRAGMA table_info(documents)').all().map((c) => c.name);
  for (const c of ['share_token', 'is_sample', 'claimed_by', 'claimed_at', 'approved_by']) assert.ok(cols.includes(c), c);
  for (const t of ['reviewers', 'sessions', 'audit', 'recovery_tokens']) {
    assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t), t);
  }
  const a = await s.signIn('DEMO/0001/2026');
  assert.ok((await a.get('/queue')).body.open.some((i) => i.id === 'old-pending'));
  assert.equal((await a.post('/items/old-pending/claim')).status, 200);
  assert.equal((await a.post('/items/old-pending/approve', { version: 1 })).status, 200);
});

test('an approval from before accounts keeps a named reviewer line', async () => {
  const doc = await fetch(`${s.base}/documents/old-approved?userId=old-citizen-0001`).then((r) => r.json());
  assert.equal(doc.status, 'approved');
  assert.match(doc.version.notice, /Reviewed by Advocate R\. Mehta \(demo\)$/);
});

test('running the migrations again changes nothing', async () => {
  const { db } = await import('../src/db.js');
  const { runMigrations } = await import('../src/migrations.js');
  const before = db.prepare("SELECT sql FROM sqlite_master ORDER BY name").all();
  runMigrations(db);
  runMigrations(db);
  assert.deepEqual(db.prepare("SELECT sql FROM sqlite_master ORDER BY name").all(), before);
});
