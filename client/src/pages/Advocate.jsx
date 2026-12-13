// Reviewer desk for advocates and notaries (English UI, laptop or phone).
//   /advocate/login      sign in with an enrolment / registration number + password
//                        ("Use demo account" fills one of the 3 demo accounts, DEMO_MODE only)
//   /advocate            the queue: Open queue / My cases / Waiting for citizen / Done.
//                        Open cases show a summary only (type, language, amount, waiting time)
//                        until claimed; claiming is atomic (409 → "Someone else just took this case").
//   /advocate/case/:id   one case: the citizen's own words beside the editable draft,
//                        Approve / Request changes / Release, and the audit trail.
//                        Consultation requests: the case summary, Handled / Release.
//   /advocate/:id        round-2 links → /advocate/case/:id
// Bar Council of India Rule 36: no ratings, rankings or "best match": cases are taken
// from a neutral queue, citizens never choose a reviewer.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fieldsFor, noticeParties, LANGUAGES, displayFieldValue, formatINR, FAMILIES, indianScripts, storyConflicts } from '@arzi/shared';
import { advocateApi, authApi, ist, ago } from '../lib/advocateApi.js';
import DictateButton from '../components/DictateButton.jsx';
import { useToast } from '../components/Toast.jsx';

const KIND_LABEL = { deposit: 'Deposit notice', loan: 'Money-lent notice', ...Object.fromEntries(FAMILIES.map((f) => [f.id, f.label.en])) };
const CATEGORY_LABEL = {
  property: 'Property or land',
  family: 'Family matter',
  employment: 'Job or salary',
  cheque: 'Cheque bounce',
  consumer: 'Consumer complaint',
  certificate: 'Certificate (EWS, income, caste)',
  other: 'Other legal problem',
};
const STATUS_LABEL = {
  pending_review: 'Waiting for review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  consented: 'Approved + citizen agreed',
  requested: 'Consultation request',
  noted: 'Consultation request',
  handled: 'Handled',
};
const TILES = [
  ['open', 'Open queue'],
  ['mine', 'My cases'],
  ['waiting', 'Waiting for citizen'],
  ['done', 'Done'],
];
const AUDIT_LABEL = {
  claimed: 'Claimed',
  released: 'Released',
  edited: 'Edited',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  auto_approved: 'Auto-approved (sample)',
  handled: 'Handled',
};
// What the interview does not ask, by notice type, so the advocate does not assume it was checked.
const NOT_ASKED = {
  deposit: [
    'Rent, electricity or other bills still unpaid',
    'Damage or deductions the landlord has claimed',
    'Written agreement, and whether the notice period was served',
    'Proof that the deposit was paid',
    'Time limit for going to court',
  ],
  loan: [
    'Any part already repaid',
    'Written record: messages, receipt or transfer details',
    'Whether the borrower disputes the loan',
    'Time limit for going to court',
  ],
  owed: [
    'Any part already paid',
    'Proof: contract, offer letter, receipt or messages',
    'Whether the other side disputes the amount',
    'Exact legal name of the organisation',
    'Time limit for going to court',
  ],
};
const TAKEN = 'Someone else just took this case.';

const langName = (code) => LANGUAGES.find((l) => l.code === code)?.englishLabel ?? code;
const langList = (codes = []) => codes.map(langName).join(', ');
const typeLabel = (item) =>
  item.type === 'consultation' ? `Consultation: ${CATEGORY_LABEL[item.category] ?? item.category}` : KIND_LABEL[item.noticeKind] ?? item.noticeKind;
const roleLabel = (role) => (role === 'notary' ? 'Notary' : 'Advocate');

// The signed-in reviewer: undefined while loading, null when signed out.
function useReviewer() {
  const [reviewer, setReviewer] = useState(undefined);
  useEffect(() => {
    authApi('/me').then((r) => setReviewer(r.ok ? r.data.reviewer : null));
  }, []);
  return [reviewer, setReviewer];
}

export default function Advocate({ view = 'queue' }) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [reviewer, setReviewer] = useReviewer();
  const onAuthFail = useCallback(() => setReviewer(null), [setReviewer]);

  if (view === 'legacy') return <Navigate to={`/advocate/case/${id}`} replace />;
  if (view === 'login') return <Login onSignedIn={setReviewer} reviewer={reviewer} />;
  if (reviewer === undefined) {
    return (
      <main className="adv">
        <p className="muted">Loading…</p>
      </main>
    );
  }
  if (reviewer === null) return <Navigate to="/advocate/login" replace state={{ from: location.pathname }} />;

  const signOut = async () => {
    await authApi('/logout', { method: 'POST', body: {} });
    setReviewer(null);
    navigate('/advocate/login', { replace: true });
  };

  return (
    <main className="adv">
      <div className="adv-top">
        <h1>Review desk</h1>
        <button type="button" className="btn btn-link" onClick={signOut}>
          Sign out
        </button>
      </div>
      <p className="muted adv-identity">
        {roleLabel(reviewer.role)} {reviewer.name} · No. {reviewer.number} · {reviewer.practice} · Reviews: {langList(reviewer.languages)}
      </p>
      {view === 'case' ? <CaseView id={id} reviewer={reviewer} onAuthFail={onAuthFail} /> : <Queue onAuthFail={onAuthFail} />}
    </main>
  );
}

// ---------- sign in ----------
function Login({ onSignedIn, reviewer }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [number, setNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState([]);
  const to = location.state?.from?.startsWith('/advocate') ? location.state.from : '/advocate';

  useEffect(() => {
    authApi('/demo-accounts').then((r) => r.ok && setDemo(r.data));
  }, []);
  if (reviewer) return <Navigate to={to} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await authApi('/login', { method: 'POST', body: { number, password } });
    setBusy(false);
    if (r.ok) {
      onSignedIn(r.data.reviewer);
      return navigate(to, { replace: true });
    }
    setError(
      r.status === 429
        ? 'Too many wrong tries. Try again in 10 minutes.'
        : r.status === 401
          ? 'Wrong number or password.'
          : r.status === 0
            ? 'No connection. Check the internet and try again.'
            : 'Enter your number and password.',
    );
  };

  return (
    <main className="adv adv-gate">
      <h1>Review desk</h1>
      <p className="muted">For advocates and notaries who review Arzi documents.</p>
      <form onSubmit={submit} className="pin-form">
        <label htmlFor="number">Enrolment / registration number</label>
        <input id="number" autoComplete="username" value={number} onChange={(e) => setNumber(e.target.value)} autoFocus autoCapitalize="characters" />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && (
          <p className="keyboard-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-big" disabled={!number.trim() || !password || busy} aria-busy={busy}>
          Sign in
        </button>
      </form>
      {demo.length > 0 && (
        <section className="demo-accounts" aria-labelledby="demo-title">
          <h2 id="demo-title">Use demo account</h2>
          <p className="muted">Fictional accounts for the prototype. Tap one to fill the form, then Sign in.</p>
          <div className="demo-account-list">
            {demo.map((a) => (
              <button
                key={a.number}
                type="button"
                className="btn demo-account"
                onClick={() => {
                  setNumber(a.number);
                  setPassword(a.password);
                  setError('');
                }}
              >
                <strong>{a.name}</strong>
                <span>
                  {roleLabel(a.role)} · {a.number} · {langList(a.languages)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

// ---------- the queue ----------
function Queue({ onAuthFail }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('open');
  const [q, setQ] = useState(null);
  const [error, setError] = useState(false);
  const [claiming, setClaiming] = useState(null);

  const load = useCallback(async () => {
    const r = await advocateApi('/queue');
    if (r.status === 401) return onAuthFail();
    if (!r.ok) return setError(true);
    setError(false);
    setQ(r.data);
  }, [onAuthFail]);

  useEffect(() => {
    let timer;
    let stopped = false;
    const tick = async () => {
      await load();
      if (!stopped) timer = setTimeout(tick, 10000); // new cases appear without reloading
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [load]);

  const claim = async (item) => {
    setClaiming(item.id);
    const r = await advocateApi(`/items/${item.id}/claim`, { method: 'POST', body: {} });
    setClaiming(null);
    if (r.status === 401) return onAuthFail();
    if (r.ok) return navigate(`/advocate/case/${item.id}`);
    toast(r.status === 409 ? TAKEN : 'Could not claim this case. Please try again.');
    load();
  };

  const items = q?.[tab] ?? [];
  return (
    <>
      <div className="adv-tiles" role="tablist" aria-label="Cases">
        {TILES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`adv-tile adv-tile-${key} ${tab === key ? 'is-on' : ''}`}
            onClick={() => setTab(key)}
          >
            <span className="adv-tile-count">{q ? q.counts[key] : '–'}</span>
            <span className="adv-tile-label">{label}</span>
          </button>
        ))}
      </div>
      <div className="adv-list-head">
        <h2>{TILES.find(([k]) => k === tab)[1]}</h2>
      </div>
      {tab === 'open' && <p className="muted field-note">Cases for your role and languages, oldest first. Details appear after you claim one.</p>}
      {error && (
        <p className="warning" role="alert">
          Could not load the queue. Check the connection; it retries every 10 seconds.
        </p>
      )}
      {!q && !error && <p className="muted">Loading…</p>}
      {q && items.length === 0 && <p className="muted adv-empty">Nothing here right now.</p>}
      {items.length > 0 && (
        <ul className="adv-list">
          {items.map((item) => (
            <li key={item.id}>
              <QueueRow item={item} tab={tab} claiming={claiming === item.id} onClaim={() => claim(item)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function QueueRow({ item, tab, claiming, onClaim }) {
  const meta = (
    <span className="adv-item-meta">
      {tab !== 'open' && <span className={`chip chip-${item.status}`}>{STATUS_LABEL[item.status] ?? item.status}</span>}
      <span>{langName(item.language)}</span>
      {item.version > 1 && <span>· v{item.version}</span>}
      {item.isSample && <span>· sample</span>}
    </span>
  );
  const since = ago(item.waitingSince);
  const label = tab === 'done' ? `Updated ${since === 'just now' ? since : `${since} ago`}` : tab === 'waiting' ? `With the citizen ${since}` : `Waiting ${since}`;
  const wait = <span className={`adv-item-wait ${tab === 'open' ? 'is-waiting' : ''}`}>{label}</span>;
  if (tab === 'open') {
    return (
      <div className="adv-item adv-item-open">
        <span className="adv-item-main">{typeLabel(item)}</span>
        <span className="adv-item-amount">{item.amount ? formatINR(item.amount) : ''}</span>
        {meta}
        {wait}
        <button type="button" className="btn btn-primary adv-claim" onClick={onClaim} disabled={claiming} aria-busy={claiming}>
          Claim
        </button>
      </div>
    );
  }
  return (
    <Link className="adv-item" to={`/advocate/case/${item.id}`}>
      <span className="adv-item-main">{typeLabel(item)}</span>
      <span className="adv-item-amount">{item.amount ? formatINR(item.amount) : ''}</span>
      {meta}
      {tab === 'mine' && item.claimExpiresAt ? <span className="adv-item-wait is-waiting">Yours until {ist(item.claimExpiresAt)}</span> : wait}
    </Link>
  );
}

// ---------- one case ----------
function CaseView({ id, reviewer, onAuthFail }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [locked, setLocked] = useState(null); // { error, summary } before claiming
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const r = await advocateApi(`/items/${id}`);
    if (r.status === 401) return onAuthFail();
    if (r.ok) {
      setLocked(null);
      return setItem(r.data);
    }
    setItem(null);
    if (r.status === 403) return setLocked({ error: r.error, summary: r.data?.summary });
    setMessage(r.status === 404 ? 'Case not found.' : 'Could not load this case. Check the connection.');
  }, [id, onAuthFail]);

  useEffect(() => {
    load();
  }, [load]);

  const back = (
    <Link to="/advocate" className="btn btn-link">
      ‹ Back to the queue
    </Link>
  );

  if (locked) {
    const claim = async () => {
      const r = await advocateApi(`/items/${id}/claim`, { method: 'POST', body: {} });
      if (r.status === 401) return onAuthFail();
      if (r.ok) {
        setLocked(null);
        return setItem(r.data);
      }
      toast(r.status === 409 ? TAKEN : 'Could not claim this case.');
      load();
    };
    return (
      <article className="review">
        {back}
        {locked.error === 'claim_first' && locked.summary ? (
          <section className="card claim-card">
            <h2>{typeLabel(locked.summary)}</h2>
            <p className="adv-item-meta">
              <span>{langName(locked.summary.language)}</span>
              {locked.summary.amount ? <span>· {formatINR(locked.summary.amount)}</span> : null}
              <span>· Waiting {ago(locked.summary.waitingSince)}</span>
            </p>
            <p className="muted">Claim this case to see the citizen’s words and the draft. Only you can act on it while you hold it.</p>
            <button type="button" className="btn btn-primary btn-big" onClick={claim}>
              Claim
            </button>
          </section>
        ) : (
          <p className="warning" role="alert">
            {locked.error === 'taken'
              ? 'Another reviewer holds this case.'
              : locked.error === 'not_eligible'
                ? 'This case is for a reviewer with another role or language.'
                : 'You cannot open this case.'}
          </p>
        )}
      </article>
    );
  }
  if (!item) return <p className="muted">{message || 'Loading…'}</p>;

  // Shared by every action: 401 → sign in; 403 → no longer yours; 409 → reload.
  const act = async (path, body, done) => {
    const r = await advocateApi(`/items/${id}/${path}`, { method: 'POST', body });
    if (r.status === 401) return onAuthFail();
    if (r.ok) return done(r.data);
    if (r.status === 403) {
      toast('This case is no longer yours (your claim ran out). Reloaded.');
      return load();
    }
    if (r.error === 'stale_version') {
      toast('A newer version exists. Reloaded the latest one.');
      return load();
    }
    if (r.status === 409) {
      toast('This case has already been decided.');
      return load();
    }
    return { error: r.error };
  };

  return (
    <article className="review">
      {back}
      {item.type === 'consultation' ? (
        <Consultation item={item} act={act} navigate={navigate} toast={toast} />
      ) : (
        <Review key={item.version.no} doc={item} reviewer={reviewer} act={act} navigate={navigate} toast={toast} />
      )}
      <Release item={item} act={act} navigate={navigate} toast={toast} />
      <AuditTrail audit={item.audit} />
    </article>
  );
}

function Release({ item, act, navigate, toast }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (!['pending_review', 'changes_requested', 'requested', 'noted'].includes(item.status)) return null;
  return (
    <section className="release">
      {open ? (
        <div className="decide">
          <label htmlFor="release-reason">Reason (optional), e.g. conflict of interest</label>
          <input id="release-reason" className="editor" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="decide-buttons">
            <button
              type="button"
              className="btn btn-big"
              onClick={() =>
                act('release', { reason }, () => {
                  toast('Released. The case is back in the queue.');
                  navigate('/advocate');
                })
              }
            >
              Release case
            </button>
            <button type="button" className="btn btn-link" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-link" onClick={() => setOpen(true)}>
          Release this case back to the queue
        </button>
      )}
    </section>
  );
}

function AuditTrail({ audit }) {
  if (!audit?.length) return null;
  return (
    <section className="audit" aria-labelledby="audit-title">
      <h3 id="audit-title">Audit trail</h3>
      <ol className="source-card audit-list">
        {audit.map((a, i) => (
          <li key={i}>
            <strong>{AUDIT_LABEL[a.action] ?? a.action}</strong> · {a.actor} · {ist(a.at)}
            {a.versionNo ? ` · v${a.versionNo}` : ''}
            {a.note && <>: “{a.note}”</>}
          </li>
        ))}
      </ol>
    </section>
  );
}

// A consultation request: the case summary in English, and in the citizen's language.
function SummaryLists({ side }) {
  const rows = [
    ['What happened', side.facts],
    ['Dates', side.dates],
    ['Amounts', side.amounts],
    ['People involved', side.people],
    ['Documents to bring', side.documents],
  ].filter(([, items]) => items?.length);
  return rows.map(([title, items]) => (
    <div key={title} className="consult-section">
      <h3>{title}</h3>
      <ul>
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  ));
}

function Consultation({ item, act, navigate, toast }) {
  const c = item.consultation;
  const open = item.status === 'requested' || item.status === 'noted';
  return (
    <>
      <header>
        <h2>{typeLabel(item.summary)}</h2>
        <p className="adv-item-meta">
          <span className={`chip chip-${item.status}`}>{STATUS_LABEL[item.status]}</span>
          <span>{langName(item.language)}</span>
          {c?.mode === 'ai' && <span>· AI summary</span>}
        </p>
      </header>
      <div className="consult-body">
        {c ? <SummaryLists side={c.en} /> : <p>{item.problem}</p>}
        {c && item.language !== 'en' && (
          <details>
            <summary>In the citizen’s language ({langName(item.language)})</summary>
            <div lang={item.language}>
              <SummaryLists side={c.local} />
            </div>
          </details>
        )}
      </div>
      {open && (
        <div className="decide-buttons">
          <button
            type="button"
            className="btn btn-primary btn-big"
            onClick={() =>
              act('handled', {}, () => {
                toast('Marked as handled.');
                navigate('/advocate');
              })
            }
          >
            Handled
          </button>
        </div>
      )}
    </>
  );
}

function Review({ doc, reviewer, act, navigate, toast }) {
  const [notice, setNotice] = useState(doc.version.notice);
  const [summary, setSummary] = useState(doc.version.summary);
  const [note, setNote] = useState('');
  const [viewNo, setViewNo] = useState(null); // older version being viewed
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const noticeRef = useRef(null);
  const summaryRef = useRef(null);
  const noteRef = useRef(null);

  const pending = doc.status === 'pending_review';
  const edited = notice !== doc.version.notice || summary !== doc.version.summary;
  const older = viewNo !== null ? doc.versions.find((v) => v.no === viewNo) : null;

  const decide = async (action) => {
    if (action === 'request-changes' && !note.trim()) return setMessage('Write a short note for the citizen first.');
    setBusy(true);
    setMessage('');
    // The version these edits started from: if a newer one exists, the server says 409.
    const body = { note: note.trim(), version: doc.version.no };
    if (edited) Object.assign(body, { notice, summary });
    const out = await act(action, body, () => {
      toast(action === 'approve' ? 'Approved.' : 'Sent back to the citizen. The case stays with you.');
      navigate('/advocate');
    });
    setBusy(false);
    if (out?.error) setMessage(`Could not save (${out.error}).`);
  };

  const parties = noticeParties(doc.noticeKind, doc.fields);
  // The citizen's own words: the story, then every answer they gave (not Arzi's questions).
  const answers = doc.transcript.filter((e) => e.a && e.a.trim());
  const affidavit = doc.docType === 'affidavit';
  // An English document with names still in another script (no AI: Arzi never transliterates
  // by itself). Checked on the text being edited, so the banner goes away once it is fixed.
  const scripts = doc.documentLanguage === 'en' && pending ? indianScripts(notice) : [];
  const toFix = new Set(
    scripts.length
      ? fieldsFor(doc.noticeKind)
          .filter((f) => ['name', 'address', 'relative', 'text', 'note'].includes(f.type) && indianScripts(doc.fields[f.id]?.text).length && notice.includes(doc.fields[f.id].text))
          .map((f) => f.id)
      : [],
  );

  // The amount or name in the story is not the one the citizen confirmed (shown even after
  // they were asked which is right: the advocate reads both).
  const differs = new Map(storyConflicts(doc.noticeKind, doc.fields, doc.problem).map((c) => [c.field, c.story]));

  return (
    <>
      <header>
        <h2>{parties.toName ? `${parties.fromName} → ${parties.toName}` : parties.fromName}</h2>
        {affidavit && (
          <p className="role-label">
            Reviewing as <strong>Notary</strong>. Template not yet reviewed by a notary; prototype only. Approving checks the draft only; the
            citizen still signs in front of a notary.
          </p>
        )}
        <p className="adv-item-meta">
          <span className={`chip chip-${doc.status}`}>{STATUS_LABEL[doc.status]}</span>
          <span>{KIND_LABEL[doc.noticeKind]}</span>
          {!affidavit && <span>· {parties.amount ? formatINR(parties.amount) : '—'}</span>}
          {affidavit && <span>· Affidavit in {langName(doc.documentLanguage)}</span>}
          <span>· {langName(doc.language)}</span>
          <span>· Version {doc.version.no}</span>
          <span>· Received {ist(`${doc.createdAt.replace(' ', 'T')}Z`)}</span>
        </p>
        {pending && doc.summary?.claimExpiresAt && <p className="muted">Yours until {ist(doc.summary.claimExpiresAt)}; then it returns to the queue.</p>}
        {doc.status === 'changes_requested' && (
          <p className="muted">Waiting for the citizen’s fix. The case stays with you; the clock restarts when it arrives.</p>
        )}
      </header>

      {scripts.length > 0 && (
        <p className="script-banner" role="alert">
          Names or addresses are in {scripts.join(' and ')}. Write them in English letters before approving.
        </p>
      )}

      <div className="review-grid">
        {/* Left: what the citizen actually said, in their own words and language. */}
        <aside className="review-source" aria-labelledby="source-title">
          <h3 id="source-title">The citizen’s own words ({langName(doc.language)})</h3>
          <div className="source-card">
            {doc.problem && (
              <blockquote lang={doc.language} className="source-story">
                {doc.problem}
              </blockquote>
            )}
            {answers.length > 0 && (
              <ol className="source-answers">
                {answers.map((e, i) => (
                  <li key={i}>
                    <span className="source-q">{e.q}</span>
                    <span className="source-a" lang={doc.language}>
                      {e.a}{' '}
                      {e.via === 'keyboard' && (
                        <span className="chip typed-badge" lang="en" role="note" aria-label="Typed by the citizen, not spoken">
                          typed
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {!doc.problem && answers.length === 0 && <p className="muted">No recorded words (sample or typed case).</p>}
          </div>

          <h3>Details (confirmed by the citizen)</h3>
          <dl className="facts">
            {fieldsFor(doc.noticeKind).map((f) => (
              <div key={f.id} className={toFix.has(f.id) || differs.has(f.id) ? 'needs-english' : undefined}>
                <dt>
                  {f.advocateLabel}
                  {toFix.has(f.id) && <span className="needs-english-tag"> · write in English letters</span>}
                  {differs.has(f.id) && (
                    <span className="needs-english-tag" role="note">
                      {' '}
                      · Story and details differ (story: {displayFieldValue(f, differs.get(f.id), 'en')})
                    </span>
                  )}
                </dt>
                <dd lang={doc.language}>{displayFieldValue(f, doc.fields[f.id], 'en') || '—'}</dd>
              </div>
            ))}
          </dl>

          {pending && NOT_ASKED[doc.noticeKind] && (
            <>
              <h3>Not asked by Arzi: consider before approving</h3>
              <div className="source-card">
                <ul>
                  {NOT_ASKED[doc.noticeKind].map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className="muted">If one matters here, ask the citizen with “Request changes”.</p>
              </div>
            </>
          )}
        </aside>

        {/* Right: the draft, editable by typing, Dictate, or Wispr Flow. */}
        <section className="review-draft" aria-labelledby="draft-title">
          {doc.versions.length > 1 && (
            <div className="versions" role="tablist" aria-label="Versions">
              {doc.versions.map((v) => (
                <button
                  key={v.no}
                  type="button"
                  className={`tab ${(viewNo ?? doc.version.no) === v.no ? 'tab-on' : ''}`}
                  onClick={() => setViewNo(v.no === doc.version.no ? null : v.no)}
                >
                  v{v.no} · {v.author}
                </button>
              ))}
            </div>
          )}

          {older ? (
            <>
              <h3 id="draft-title">Version {older.no} (read only)</h3>
              <pre className="notice-text">{older.notice}</pre>
              <pre className="notice-text" lang={doc.language}>
                {older.summary}
              </pre>
            </>
          ) : (
            <>
              <div className="field-head">
                <h3 id="draft-title">
                  {affidavit ? `Affidavit, ${langName(doc.documentLanguage)}` : 'Legal notice'} {pending ? '(you can edit)' : ''}
                </h3>
                {pending && <DictateButton target={noticeRef} />}
              </div>
              <textarea
                ref={noticeRef}
                className="editor editor-notice"
                aria-labelledby="draft-title"
                value={notice}
                onChange={(e) => setNotice(e.target.value)}
                readOnly={!pending}
                rows={22}
                spellCheck
                autoCorrect="on"
                autoCapitalize="sentences"
              />
              <p className="muted field-note">
                {affidavit
                  ? 'Check that the names, documents and purpose match what the citizen said. No line is added: the notary seals the printed copy in person.'
                  : `“Reviewed by Advocate ${reviewer.name}” is added automatically when you approve.`}
              </p>

              <div className="field-head">
                <h3 id="summary-title">Plain-language summary for the citizen ({langName(doc.language)})</h3>
                {pending && doc.language === 'en' && <DictateButton target={summaryRef} />}
              </div>
              <textarea
                ref={summaryRef}
                className="editor"
                aria-labelledby="summary-title"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                readOnly={!pending}
                rows={7}
                lang={doc.language}
              />
            </>
          )}

          {pending && (
            <div className="decide">
              <div className="field-head">
                <label htmlFor="note">Note for the citizen (needed for “Request changes”)</label>
                <DictateButton target={noteRef} />
              </div>
              <textarea
                id="note"
                ref={noteRef}
                className="editor"
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Say or type it, e.g. Please confirm the exact date you moved out."
                spellCheck
                autoCapitalize="sentences"
              />
              <p className="muted field-note">Click in any box and speak with Wispr Flow, or use Dictate. Arzi reads this note aloud to the citizen.</p>
              {message && (
                <p className="keyboard-error" role="alert">
                  {message}
                </p>
              )}
              <div className="decide-buttons">
                <button type="button" className="btn btn-primary btn-big" disabled={busy} onClick={() => decide('approve')}>
                  {edited ? 'Save edits and approve' : 'Approve'}
                </button>
                <button type="button" className="btn btn-big btn-warn" disabled={busy} onClick={() => decide('request-changes')}>
                  Request changes
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
