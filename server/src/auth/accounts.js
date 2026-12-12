// Reviewer accounts (advocates and notaries). No public sign-up: the demo accounts are
// seeded on every start (README lists their passwords). Factual details only
// (Bar Council of India Rule 36): name, role, number, area of practice, languages.
import { db } from '../db.js';
import { hashPassword } from './passwords.js';

// Enrolment / registration numbers are compared trimmed and upper case.
export const normaliseNumber = (n) => String(n ?? '').trim().toUpperCase().slice(0, 64);

export const DEMO_ACCOUNTS = [
  {
    number: 'DEMO/0001/2026',
    password: 'arzi-demo-0001',
    name: 'R. Mehta (demo)',
    role: 'advocate',
    practice: 'Civil law: tenancy and money recovery',
    languages: ['hi', 'en'],
  },
  {
    number: 'DEMO/0002/2026',
    password: 'arzi-demo-0002',
    name: 'A. Kulkarni (demo)',
    role: 'advocate',
    practice: 'Civil law: money recovery and consumer matters',
    languages: ['mr', 'te', 'kn'],
  },
  {
    number: 'DEMO/0003/2026',
    password: 'arzi-demo-0003',
    name: 'S. Deshpande (demo)',
    role: 'notary',
    practice: 'Notary, Pune district',
    languages: ['hi', 'mr', 'en', 'te', 'kn'],
  },
];

// Approves the sample case automatically. It has no password, so nobody can sign in as it.
export const SYSTEM_NUMBER = 'SYSTEM';
const SYSTEM = { number: SYSTEM_NUMBER, name: 'Arzi demo (automatic)', role: 'system', practice: '', languages: [] };

const byNumber = db.prepare('SELECT * FROM reviewers WHERE number = ?');
const byId = db.prepare('SELECT * FROM reviewers WHERE id = ?');
const allReviewers = db.prepare("SELECT * FROM reviewers WHERE role IN ('advocate', 'notary')");
const insert = db.prepare(
  'INSERT INTO reviewers (number, name, role, practice, languages, pw_salt, pw_hash) VALUES (@number, @name, @role, @practice, @languages, @salt, @hash)',
);
const refresh = db.prepare('UPDATE reviewers SET name = @name, role = @role, practice = @practice, languages = @languages WHERE number = @number');

const shape = (r) => r && { ...r, languages: r.languages ? r.languages.split(',') : [] };
export const findByNumber = (n) => shape(byNumber.get(normaliseNumber(n)));
export const findById = (id) => (id == null ? null : shape(byId.get(id)));
export const reviewers = () => allReviewers.all().map(shape);
export const systemAccount = () => findByNumber(SYSTEM_NUMBER);

// What the browser may see about a reviewer (never the password fields).
export const publicReviewer = (r) =>
  r && { id: r.id, number: r.number, name: r.name, role: r.role, practice: r.practice, languages: r.languages };

// Creates missing accounts; keeps details of existing ones current. A password is
// hashed only when the account is first created.
export function seedAccounts() {
  for (const a of [...DEMO_ACCOUNTS, SYSTEM]) {
    const row = { number: a.number, name: a.name, role: a.role, practice: a.practice, languages: a.languages.join(',') };
    if (byNumber.get(a.number)) refresh.run(row);
    else {
      const pw = a.password ? hashPassword(a.password) : { salt: null, hash: null };
      insert.run({ ...row, ...pw });
    }
  }
  // Documents approved before accounts existed: the sample ones were automatic, the
  // others were approved by the single demo advocate / notary of round 2.
  const sys = systemAccount().id;
  const adv = findByNumber('DEMO/0001/2026').id;
  const notary = findByNumber('DEMO/0003/2026').id;
  db.prepare("UPDATE documents SET approved_by = ? WHERE approved_by IS NULL AND status IN ('approved', 'consented') AND is_sample = 1").run(sys);
  db.prepare("UPDATE documents SET approved_by = ? WHERE approved_by IS NULL AND status IN ('approved', 'consented') AND kind LIKE '%affidavit%'").run(notary);
  db.prepare("UPDATE documents SET approved_by = ? WHERE approved_by IS NULL AND status IN ('approved', 'consented')").run(adv);
}
