// Reviewer accounts and the review queue: sign-in, sessions, eligibility, atomic claims,
// claimer-only actions, stale versions, request changes → citizen fix → version 2,
// audit trail, spoken consent.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';
import { FIELDS_OK } from './fixtures.js';

const s = setupServer();
const USER = 'citizen-adv-0001';
const req = (method, url, body, headers = {}) =>
  fetch(s.base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
const json = async (p) => (await p).json();
const login = (number, password) => req('POST', '/auth/login', { number, password });

beforeEach(async () => {
  const { loginLimiter } = await import('../src/auth/middleware.js');
  loginLimiter.reset();
});

async function newDocument(lang = 'en') {
  return json(req('POST', '/documents', { userId: USER, lang, problem: 'deposit not returned', fields: FIELDS_OK }));
}

// ---------- sign-in ----------
test('sign in: correct password works (number trimmed, any case); wrong password or number alone does not', async () => {
  const ok = await login('  demo/0001/2026 ', 'arzi-demo-0001');
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.doesNotMatch(cookie, /Secure/); // plain http (docker compose up)
  assert.equal((await ok.json()).reviewer.name, 'R. Mehta (demo)');

  assert.equal((await login('DEMO/0001/2026', 'wrong')).status, 401);
  assert.equal((await login('DEMO/0001/2026', '')).status, 400); // the number alone never signs in
  assert.equal((await login('NOBODY/1', 'arzi-demo-0001')).status, 401);
  assert.equal((await login('SYSTEM', 'anything')).status, 401); // the system account has no password
});

test('the session cookie is Secure on HTTPS (behind the proxy)', async () => {
  const r = await req('POST', '/auth/login', { number: 'DEMO/0002/2026', password: 'arzi-demo-0002' }, { 'X-Forwarded-Proto': 'https' });
  assert.match(r.headers.get('set-cookie'), /Secure/);
});

test('sign-in rate limit: 10 wrong tries per number, then 429 even with the right password', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login('DEMO/0001/2026', `wrong-${i}`)).status, 401);
  assert.equal((await login('DEMO/0001/2026', 'arzi-demo-0001')).status, 429);
  // Another number from the same IP is still fine (the IP limit is 100).
  assert.equal((await login('DEMO/0002/2026', 'arzi-demo-0002')).status, 200);
});

test('sign-in rate limit: 100 wrong tries per IP across many numbers', async () => {
  for (let i = 0; i < 100; i++) await login(`GUESS/${i}`, 'x');
  assert.equal((await login('DEMO/0003/2026', 'arzi-demo-0003')).status, 429);
});

test('every advocate endpoint needs a session (401), and sign-out ends it', async () => {
  const doc = await newDocument();
  const paths = [
    ['GET', '/advocate/queue'],
    ['GET', `/advocate/items/${doc.id}`],
    ['POST', `/advocate/items/${doc.id}/claim`],
    ['POST', `/advocate/items/${doc.id}/release`],
    ['POST', `/advocate/items/${doc.id}/edit`],
    ['POST', `/advocate/items/${doc.id}/approve`],
    ['POST', `/advocate/items/${doc.id}/request-changes`],
    ['POST', `/advocate/items/${doc.id}/handled`],
  ];
  for (const [m, p] of paths) assert.equal((await req(m, p, m === 'POST' ? {} : null)).status, 401, `${m} ${p}`);
  for (const [m, p] of paths) assert.equal((await req(m, p, m === 'POST' ? {} : null, { Cookie: 'arzi_reviewer=forged' })).status, 401, p);

  const r = await login('DEMO/0001/2026', 'arzi-demo-0001');
  const cookie = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await req('GET', '/advocate/queue', null, { Cookie: cookie })).status, 200);
  assert.equal((await req('POST', '/auth/logout', {}, { Cookie: cookie })).status, 200);
  assert.equal((await req('GET', '/advocate/queue', null, { Cookie: cookie })).status, 401);
});

test('the advocate and auth APIs accept JSON only (415)', async () => {
  const r = await fetch(`${s.base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'number=DEMO' });
  assert.equal(r.status, 415);
  const adv = await s.signIn('DEMO/0001/2026');
  const doc = await newDocument();
  const c = await fetch(`${s.base}/advocate/items/${doc.id}/claim`, { method: 'POST', headers: { Cookie: adv.cookie, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'a=1' });
  assert.equal(c.status, 415);
});

// ---------- queue, eligibility, claims ----------
test('eligibility: language and type decide who sees and may claim a case', async () => {
  const hi = await newDocument('hi');
  const mr = await newDocument('mr');
  const a1 = await s.signIn('DEMO/0001/2026'); // advocate hi, en
  const a2 = await s.signIn('DEMO/0002/2026'); // advocate mr, te
  const notary = await s.signIn('DEMO/0003/2026'); // notary, all languages

  const q1 = (await a1.get('/queue')).body;
  assert.ok(q1.open.some((i) => i.id === hi.id));
  assert.ok(!q1.open.some((i) => i.id === mr.id));
  // Before claiming: a summary only (type, language, amount, waiting time), no names.
  const item = q1.open.find((i) => i.id === hi.id);
  assert.deepEqual([item.type, item.language, item.amount], ['notice', 'hi', 150000]);
  assert.ok(item.waitingSince.endsWith('Z'));
  assert.ok(!JSON.stringify(item).includes('Ramesh'));
  const peek = await a1.get(`/items/${hi.id}`);
  assert.equal(peek.status, 403);
  assert.equal(peek.body.error, 'claim_first');
  assert.ok(!JSON.stringify(peek.body).includes('Ramesh'));

  assert.equal((await a1.post(`/items/${mr.id}/claim`)).status, 403); // wrong language
  assert.equal((await notary.post(`/items/${hi.id}/claim`)).status, 403); // notices need an advocate
  assert.equal((await a2.post(`/items/${mr.id}/claim`)).status, 200);
});

test('two reviewers claim at the same moment: exactly one wins, the other gets 409', async () => {
  const doc = await newDocument('en');
  const a1 = await s.signIn('DEMO/0001/2026');
  // DEMO/0001 is the only advocate for English, so race two sessions of the same account
  // against a second English reviewer made for this test.
  const { db } = await import('../src/db.js');
  const { hashPassword } = await import('../src/auth/passwords.js');
  const pw = hashPassword('second-en-pass');
  db.prepare("INSERT OR IGNORE INTO reviewers (number, name, role, practice, languages, pw_salt, pw_hash) VALUES ('TEST/9/2026', 'T. Second (test)', 'advocate', 'Civil', 'en', ?, ?)").run(pw.salt, pw.hash);
  const r = await login('TEST/9/2026', 'second-en-pass');
  const cookie2 = r.headers.get('set-cookie').split(';')[0];
  const claim2 = () => req('POST', `/advocate/items/${doc.id}/claim`, {}, { Cookie: cookie2 });

  const [x, y] = await Promise.all([a1.post(`/items/${doc.id}/claim`), claim2()]);
  assert.deepEqual([x.status, y.status].sort(), [200, 409]);
  const loser = x.status === 409 ? a1 : null;
  if (loser) assert.equal((await a1.get(`/items/${doc.id}`)).body.error, 'taken');
  // The audit trail has exactly one claim.
  const winner = x.status === 200 ? a1 : null;
  const view = winner ? await a1.get(`/items/${doc.id}`) : await json(req('GET', `/advocate/items/${doc.id}`, null, { Cookie: cookie2 }));
  const audit = winner ? view.body.audit : view.audit;
  assert.equal(audit.filter((a) => a.action === 'claimed').length, 1);
});

test('only the reviewer holding a case may edit, approve, request changes or release it (403)', async () => {
  const doc = await newDocument('en');
  const a1 = await s.signIn('DEMO/0001/2026');
  const a2 = await s.signIn('DEMO/0002/2026');
  // Unclaimed: nobody may act yet.
  assert.equal((await a1.post(`/items/${doc.id}/approve`, { version: 1 })).status, 403);
  const c = await a1.post(`/items/${doc.id}/claim`);
  assert.equal(c.status, 200);
  assert.equal(c.body.problem, 'deposit not returned'); // full details after claiming
  for (const action of ['edit', 'approve', 'request-changes', 'release']) {
    assert.equal((await a2.post(`/items/${doc.id}/${action}`, { version: 1, note: 'x', notice: 'y' })).status, 403, action);
  }
});

test('release with a reason puts the case back in the queue', async () => {
  const doc = await newDocument('en');
  const a1 = await s.signIn('DEMO/0001/2026');
  await a1.post(`/items/${doc.id}/claim`);
  assert.ok(!(await a1.get('/queue')).body.open.some((i) => i.id === doc.id));
  assert.ok((await a1.get('/queue')).body.mine.some((i) => i.id === doc.id));
  assert.equal((await a1.post(`/items/${doc.id}/release`, { reason: 'Conflict of interest' })).status, 200);
  const q = (await a1.get('/queue')).body;
  assert.ok(q.open.some((i) => i.id === doc.id));
  assert.ok(!q.mine.some((i) => i.id === doc.id));
  const again = await a1.post(`/items/${doc.id}/claim`);
  const rel = again.body.audit.find((a) => a.action === 'released');
  assert.equal(rel.note, 'Conflict of interest');
  assert.equal(rel.actor, 'R. Mehta (demo)');
});

// ---------- decisions ----------
test('approve: the review line names the approving account; cannot decide twice', async () => {
  const doc = await newDocument();
  assert.doesNotMatch(doc.version.notice, /Reviewed by Advocate/);
  const out = await s.review(doc.id, 'approve');
  assert.equal(out.status, 200);
  assert.equal(out.body.status, 'approved');
  assert.equal(out.body.versions.length, 1); // no edits → no new version

  const citizen = await json(req('GET', `/documents/${doc.id}?userId=${USER}`));
  assert.equal(citizen.status, 'approved');
  assert.match(citizen.version.notice, /Reviewed by Advocate R\. Mehta \(demo\)$/);
  assert.equal(citizen.reviewer.number, 'DEMO/0001/2026');
  assert.equal(citizen.autoApproved, false);
  assert.equal((await out.reviewer.post(`/items/${doc.id}/approve`, { version: 1 })).status, 409);
  // Done cases stay readable for the reviewer who approved them.
  assert.ok((await out.reviewer.get('/queue')).body.done.some((i) => i.id === doc.id));
});

test('edits carry the version they started from: a stale version is refused (409)', async () => {
  const doc = await newDocument();
  const a1 = await s.signIn('DEMO/0001/2026');
  await a1.post(`/items/${doc.id}/claim`);
  const edited = doc.version.notice.replace('Sir/Madam,', 'Dear Sir,');
  const e = await a1.post(`/items/${doc.id}/edit`, { notice: edited, version: 1 });
  assert.equal(e.status, 200);
  assert.equal(e.body.versions.at(-1).author, 'advocate');
  // A second tab still on version 1:
  const stale = await a1.post(`/items/${doc.id}/approve`, { notice: `${edited} more`, version: 1 });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, 'stale_version');
  // Edits without a version are refused too.
  assert.equal((await a1.post(`/items/${doc.id}/approve`, { notice: edited })).status, 400);
  const ok = await a1.post(`/items/${doc.id}/approve`, { version: 2 });
  assert.equal(ok.status, 200);
  assert.match(ok.body.version.notice, /Dear Sir,/);
  assert.deepEqual(
    ok.body.audit.map((a) => a.action),
    ['claimed', 'edited', 'approved'],
  );
});

test('request changes: note needed, same advocate keeps the case, citizen fix → version 2 back to them', async () => {
  const doc = await newDocument('hi');
  const a1 = await s.signIn('DEMO/0001/2026');
  await a1.post(`/items/${doc.id}/claim`);
  assert.equal((await a1.post(`/items/${doc.id}/request-changes`, { note: ' ', version: 1 })).status, 400);
  const r = await a1.post(`/items/${doc.id}/request-changes`, { note: 'Please confirm the deposit amount.', version: 1 });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'changes_requested');
  assert.ok((await a1.get('/queue')).body.waiting.some((i) => i.id === doc.id));

  const seen = await json(req('GET', `/documents/${doc.id}?userId=${USER}`));
  assert.equal(seen.reviews.at(-1).note, 'Please confirm the deposit amount.');

  const fixedFields = { ...FIELDS_OK, depositAmount: { amount: 120000 } };
  assert.equal((await req('POST', `/documents/${doc.id}/revise`, { userId: 'intruder-000001', fields: fixedFields })).status, 404);
  const revised = await json(
    req('POST', `/documents/${doc.id}/revise`, { userId: USER, fields: fixedFields, transcript: [{ q: 'कौन सी जानकारी?', a: 'रकम बदलो', via: 'voice' }] }),
  );
  assert.equal(revised.status, 'pending_review');
  assert.equal(revised.version.no, 2);
  assert.equal(revised.version.author, 'citizen');
  assert.match(revised.version.notice, /₹1,20,000 \(Rupees One Lakh Twenty Thousand only\)/);
  assert.equal(revised.transcript.at(-1).a, 'रकम बदलो');
  assert.equal((await req('POST', `/documents/${doc.id}/revise`, { userId: USER, fields: fixedFields })).status, 409);

  // Still with the same advocate (not back in the open queue), now their turn again.
  const q = (await a1.get('/queue')).body;
  assert.ok(q.mine.some((i) => i.id === doc.id && i.version === 2));
  assert.ok(!q.open.some((i) => i.id === doc.id));
  const ok = await a1.post(`/items/${doc.id}/approve`, { version: 2 });
  assert.equal(ok.status, 200);
  assert.deepEqual(
    ok.body.audit.map((a) => [a.action, a.actor]),
    [
      ['claimed', 'R. Mehta (demo)'],
      ['changes_requested', 'R. Mehta (demo)'],
      ['approved', 'R. Mehta (demo)'],
    ],
  );
  assert.ok(ok.body.audit.every((a) => a.at.endsWith('Z'))); // stored in UTC
});

test('consultation requests: claim, see the summary, mark handled; the citizen sees where it stands', async () => {
  const c = await json(req('POST', '/consultations', { userId: USER, lang: 'en', category: 'property', problem: 'My brother took my share of the land.' }));
  const status = async () => (await json(req('GET', `/consultations?userId=${USER}`))).find((x) => x.id === c.id).state;
  assert.equal(await status(), 'waiting');
  const a1 = await s.signIn('DEMO/0001/2026');
  const claimed = await a1.post(`/items/${c.id}/claim`);
  assert.equal(claimed.status, 200);
  assert.equal(claimed.body.type, 'consultation');
  assert.equal(claimed.body.consultation.category, 'property');
  assert.equal(await status(), 'picked_up');
  assert.equal((await a1.post(`/items/${c.id}/approve`, { version: 1 })).status, 400); // not a document
  assert.equal((await a1.post(`/items/${c.id}/handled`, {})).status, 200);
  assert.equal(await status(), 'handled');
});

// ---------- spoken consent (unchanged citizen flow) ----------
const consent = (id, { method = 'voice', transcript = '', audio, type = 'audio/webm', userId = USER } = {}) =>
  fetch(`${s.base}/documents/${id}/consent?${new URLSearchParams({ userId, method, transcript })}`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: audio,
  });

test('spoken consent: recording saved, playable, status consented', async () => {
  const doc = await newDocument('mr');
  const fakeAudio = Buffer.from('OggS-fake-webm-bytes-for-test');
  assert.equal((await consent(doc.id, { audio: fakeAudio, transcript: 'हो' })).status, 409); // not approved yet

  await s.review(doc.id, 'approve'); // Marathi → DEMO/0002

  assert.equal((await consent(doc.id, { audio: fakeAudio, userId: 'intruder-000001' })).status, 404);
  assert.equal((await consent(doc.id, { audio: fakeAudio, type: 'text/html' })).status, 400);
  const r = await consent(doc.id, { audio: fakeAudio, transcript: 'हो, मला समजले आणि मी सहमत आहे' });
  assert.equal(r.status, 201);
  const saved = await r.json();
  assert.equal(saved.status, 'consented');
  assert.deepEqual(
    { method: saved.consent.method, hasAudio: saved.consent.hasAudio, versionNo: saved.consent.versionNo },
    { method: 'voice', hasAudio: true, versionNo: 1 },
  );
  assert.match(saved.version.notice, /Reviewed by Advocate A\. Kulkarni \(demo\)/);

  const audio = await fetch(`${s.base}/documents/${doc.id}/consent-audio?userId=${USER}`);
  assert.equal(audio.status, 200);
  assert.equal(audio.headers.get('content-type'), 'audio/webm');
  assert.equal(Buffer.from(await audio.arrayBuffer()).toString(), fakeAudio.toString());
  assert.equal((await consent(doc.id, { audio: fakeAudio, transcript: 'हो' })).status, 409);
});

test('button consent works without audio (mic could not record)', async () => {
  const doc = await newDocument();
  await s.review(doc.id, 'approve');
  assert.equal((await consent(doc.id, { method: 'voice', type: 'application/octet-stream' })).status, 400);
  const r = await consent(doc.id, { method: 'button', type: 'application/octet-stream' });
  assert.equal(r.status, 201);
  const saved = await r.json();
  assert.equal(saved.consent.method, 'button');
  assert.equal(saved.consent.hasAudio, false);
  assert.equal((await fetch(`${s.base}/documents/${doc.id}/consent-audio?userId=${USER}`)).status, 404);
});
