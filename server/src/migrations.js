// Idempotent migrations: safe to run on every start, on a new database or on one made
// by any earlier version of Arzi (an old Docker volume must keep working).
// Every step checks before it changes anything.
const hasColumn = (db, table, column) => db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column);
const addColumn = (db, table, column, type) => {
  if (!hasColumn(db, table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
};

export function runMigrations(db) {
  // Round 2: random token for the share link (so the private userId is never shared).
  if (!hasColumn(db, 'documents', 'share_token')) {
    db.exec('ALTER TABLE documents ADD COLUMN share_token TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS documents_share_token ON documents(share_token)');
  // Round 2: 1 = made by "Try a sample case" or the startup seed (may be auto-approved).
  addColumn(db, 'documents', 'is_sample', 'INTEGER NOT NULL DEFAULT 0');

  // Finale: reviewer accounts, sessions, the review queue, the audit trail, recovery links.
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviewers (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      number      TEXT NOT NULL UNIQUE,          -- enrolment / registration number, trimmed, upper case
      name        TEXT NOT NULL,
      role        TEXT NOT NULL,                 -- advocate | notary | system
      practice    TEXT NOT NULL DEFAULT '',      -- area of practice (factual, Rule 36)
      languages   TEXT NOT NULL DEFAULT '',      -- languages reviewed, comma separated: hi,en
      pw_salt     TEXT,                          -- NULL = cannot sign in (the system account)
      pw_hash     TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash  TEXT PRIMARY KEY,              -- HMAC of the cookie token; the token itself is never stored
      reviewer_id INTEGER NOT NULL REFERENCES reviewers(id),
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,  -- append-only: rows are never updated or deleted by the app
      document_id TEXT NOT NULL,
      reviewer_id INTEGER REFERENCES reviewers(id),
      actor       TEXT NOT NULL,                 -- reviewer name at that moment
      action      TEXT NOT NULL,                 -- claimed | released | edited | changes_requested | approved | auto_approved | handled
      note        TEXT NOT NULL DEFAULT '',
      version_no  INTEGER,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS audit_document ON audit(document_id, id);

    CREATE TABLE IF NOT EXISTS recovery_tokens (
      token_hash  TEXT PRIMARY KEY,              -- HMAC of the /me/<token> link; the token itself is never stored
      user_id     TEXT NOT NULL REFERENCES users(id),
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      revoked_at  TEXT
    );
  `);
  // Who holds a case and since when (UTC), and who approved it. Existing documents start unclaimed.
  addColumn(db, 'documents', 'claimed_by', 'INTEGER REFERENCES reviewers(id)');
  addColumn(db, 'documents', 'claimed_at', 'TEXT');
  addColumn(db, 'documents', 'approved_by', 'INTEGER REFERENCES reviewers(id)');
}
