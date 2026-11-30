// /advocate — the demo advocate's review desk (English UI, laptop or phone).
//   PIN gate (default 1234) → summary row (counts, also the filters) → list → open
//   one to see the citizen's own words beside the draft, the details (deposit or money-lent notice), every version, and
//   edit the notice. Then Approve, or Request changes with a short note (the
//   citizen fixes by voice). "Consultation requests" lists lane-2 problems
//   (no draft): the case summary in English and in the citizen's language.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fieldsFor, noticeParties, LANGUAGES, displayFieldValue, formatINR, FAMILIES } from '@arzi/shared';
import { advocateApi, clearPin, getPin, setPin } from '../lib/advocateApi.js';
import DictateButton from '../components/DictateButton.jsx';

const STATUS_LABEL = {
  pending_review: 'Waiting for review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  consented: 'Approved + consent',
};
// The summary row: each tile is also the filter for the list below it.
const TILES = [
  ['pending_review', 'Waiting for review'],
  ['changes_requested', 'Changes requested'],
  ['approved', 'Approved'],
  ['consult', 'Consultation requests'],
];
const KIND_LABEL = { deposit: 'Deposit notice', loan: 'Money-lent notice', ...Object.fromEntries(FAMILIES.map((f) => [f.id, f.label.en])) };

// "2 h", "3 d": how long since a time stored by SQLite (UTC).
function ago(sqlTime, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(`${sqlTime.replace(' ', 'T')}Z`).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} d`;
}
// What the time on a row means, by status.
const waitLabel = (d) =>
  ago(d.updatedAt) === 'just now'
    ? d.status === 'pending_review'
      ? 'New'
      : 'Just now'
    : d.status === 'pending_review'
    ? `Waiting ${ago(d.updatedAt)}`
    : d.status === 'changes_requested'
      ? `With the citizen ${ago(d.updatedAt)}`
      : `Approved ${ago(d.updatedAt)} ago`;
const CATEGORY_LABEL = {
  property: 'Property or land',
  family: 'Family matter',
  employment: 'Job or salary',
  cheque: 'Cheque bounce',
  consumer: 'Consumer complaint',
  certificate: 'Certificate (EWS, income, caste)',
  other: 'Other legal problem',
};

// One consultation request: the case summary in English (for the advocate), and
// in the citizen's language below it.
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

function ConsultItem({ c }) {
  return (
    <li>
      <details className="adv-consult">
        <summary className="adv-item">
          <span className="adv-item-main">{c.summary?.en?.facts?.[0] ?? c.problem}</span>
          <span className="muted">
            <span className="chip chip-consult">{CATEGORY_LABEL[c.category] ?? c.category}</span> {langName(c.language)} · {when(c.createdAt)}
            {c.summary?.mode === 'ai' ? ' · AI summary' : ''}
          </span>
        </summary>
        {c.summary ? (
          <div className="consult-body">
            <SummaryLists side={c.summary.en} />
            {c.language !== 'en' && (
              <details>
                <summary>In the citizen’s language ({langName(c.language)})</summary>
                <div lang={c.language}>
                  <SummaryLists side={c.summary.local} />
                </div>
              </details>
            )}
          </div>
        ) : (
          <p className="consult-body">{c.problem}</p>
        )}
      </details>
    </li>
  );
}
const langName = (code) => LANGUAGES.find((l) => l.code === code)?.englishLabel ?? code;
const when = (sqlTime) => new Date(`${sqlTime.replace(' ', 'T')}Z`).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function Advocate({ config }) {
  const [authed, setAuthed] = useState(Boolean(getPin()));
  const { id } = useParams();

  const logout = useCallback(() => {
    clearPin();
    setAuthed(false);
  }, []);

  if (!authed) return <PinGate onOk={() => setAuthed(true)} demoPin={config?.demoPin} />;
  return (
    <main className="adv">
      <div className="adv-top">
        <h1>Review desk</h1>
        <button type="button" className="btn btn-link" onClick={logout}>
          Lock
        </button>
      </div>
      {config?.advocate && (
        <p className="muted adv-identity">
          Notices: Advocate {config.advocate.name} · Enrolment no. {config.advocate.enrolment} · Practice: {config.advocate.practice}
        </p>
      )}
      {config?.notary && (
        <p className="muted adv-identity">
          Affidavits: Notary (demo) {config.notary.name} · {config.notary.registration} · Area: {config.notary.area}
        </p>
      )}
      {id ? <Review id={id} onAuthFail={logout} /> : <DraftList onAuthFail={logout} />}
    </main>
  );
}

function PinGate({ onOk, demoPin }) {
  const [pin, setPinValue] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const r = await advocateApi('/login', { method: 'POST' }, pin);
    if (r.ok) {
      setPin(pin);
      onOk();
    } else {
      setError(r.status === 429 ? 'Too many wrong PINs. Try again in 10 minutes.' : 'Wrong PIN.');
    }
  };

  return (
    <main className="adv adv-gate">
      <h1>Review desk</h1>
      <form onSubmit={submit} className="pin-form">
        <label htmlFor="pin">Enter PIN</label>
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPinValue(e.target.value)}
          autoFocus
        />
        {/* Shown only with the built-in demo PIN (hidden when ADVOCATE_PIN is set). */}
        {demoPin && (
          <p className="pin-hint">
            Demo PIN: <strong>{demoPin}</strong>
          </p>
        )}
        {error && <p className="keyboard-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={!pin}>
          Open
        </button>
        <p className="muted">Prototype with one demo advocate. Anyone with the PIN can review sample cases.</p>
      </form>
    </main>
  );
}

function DraftList({ onAuthFail }) {
  const [tab, setTab] = useState('pending_review'); // a tile key, or '' for all notices
  const [items, setItems] = useState(null);
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let stopped = false;
    let timer;
    const load = async () => {
      const [r, c] = await Promise.all([
        advocateApi(tab === 'consult' ? '/consultations' : `/documents${tab ? `?status=${tab}` : ''}`),
        advocateApi('/summary'),
      ]);
      if (stopped) return;
      if ([r.status, c.status].some((x) => x === 401 || x === 429)) return onAuthFail();
      if (r.ok) setItems(r.data);
      if (c.ok) setCounts(c.data);
      timer = setTimeout(load, 10000); // new drafts appear without reloading
    };
    setItems(null);
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [tab, onAuthFail]);

  const title = tab === '' ? 'All notices' : TILES.find(([k]) => k === tab)?.[1];

  return (
    <>
      <div className="adv-tiles" role="tablist" aria-label="Filter">
        {TILES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`adv-tile adv-tile-${key} ${tab === key ? 'is-on' : ''}`}
            onClick={() => setTab(key)}
          >
            <span className="adv-tile-count">{counts ? counts[key] : '–'}</span>
            <span className="adv-tile-label">{label}</span>
          </button>
        ))}
      </div>

      <div className="adv-list-head">
        <h2>{title}</h2>
        {tab !== '' && tab !== 'consult' && (
          <button type="button" className="btn btn-link" onClick={() => setTab('')}>
            Show all notices
          </button>
        )}
      </div>

      {items === null && <p className="muted">Loading…</p>}
      {items?.length === 0 && <p className="muted adv-empty">Nothing here right now.</p>}

      {tab === 'consult' ? (
        items?.length > 0 && (
          <ul className="adv-list">
            {items.map((c) => (
              <ConsultItem key={c.id} c={c} />
            ))}
          </ul>
        )
      ) : (
        items?.length > 0 && (
          <ul className="adv-list">
            {items.map((d) => (
              <li key={d.id}>
                <Link className="adv-item" to={`/advocate/${d.id}`}>
                  <span className="adv-item-main">{d.to ? `${d.from} → ${d.to}` : d.from}</span>
                  <span className="adv-item-amount">{d.amount ? formatINR(d.amount) : ''}</span>
                  <span className="adv-item-meta">
                    {tab === '' && <span className={`chip chip-${d.status}`}>{STATUS_LABEL[d.status] ?? d.status}</span>}
                    <span>{KIND_LABEL[d.noticeKind]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{langName(d.language)}</span>
                    {d.version > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>v{d.version}</span>
                      </>
                    )}
                  </span>
                  <span className={`adv-item-wait ${d.status === 'pending_review' ? 'is-waiting' : ''}`}>{waitLabel(d)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )
      )}
    </>
  );
}

function Review({ id, onAuthFail }) {
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [notice, setNotice] = useState('');
  const [summary, setSummary] = useState('');
  const [note, setNote] = useState('');
  const [viewNo, setViewNo] = useState(null); // older version being viewed
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const noticeRef = useRef(null);
  const summaryRef = useRef(null);
  const noteRef = useRef(null);

  const load = useCallback(async () => {
    const r = await advocateApi(`/documents/${id}`);
    if (r.status === 401 || r.status === 429) return onAuthFail();
    if (!r.ok) return setMessage('Document not found.');
    setDoc(r.data);
    setNotice(r.data.version.notice);
    setSummary(r.data.version.summary);
    setViewNo(null);
  }, [id, onAuthFail]);

  useEffect(() => {
    load();
  }, [load]);

  if (!doc) return <p className="muted">{message || 'Loading…'}</p>;

  const pending = doc.status === 'pending_review';
  const edited = notice !== doc.version.notice || summary !== doc.version.summary;
  const older = viewNo !== null ? doc.versions.find((v) => v.no === viewNo) : null;

  const decide = async (action) => {
    if (action === 'request-changes' && !note.trim()) return setMessage('Write a short note for the citizen first.');
    setBusy(true);
    setMessage('');
    const body = { note: note.trim() };
    if (edited) Object.assign(body, { notice, summary });
    const r = await advocateApi(`/documents/${id}/${action}`, { method: 'POST', body });
    setBusy(false);
    if (r.status === 401) return onAuthFail();
    if (!r.ok) return setMessage(r.error === 'not_pending' ? 'This draft was already decided.' : `Could not save (${r.error}).`);
    navigate('/advocate');
  };

  const parties = noticeParties(doc.noticeKind, doc.fields);
  // The citizen's own words: the story, then every answer they gave (not Arzi's questions).
  const answers = doc.transcript.filter((e) => e.a && e.a.trim());
  const affidavit = doc.docType === 'affidavit';

  return (
    <article className="review">
      <Link to="/advocate" className="btn btn-link">
        ‹ All drafts
      </Link>
      <header>
        <h2>{parties.toName ? `${parties.fromName} → ${parties.toName}` : parties.fromName}</h2>
        {affidavit && (
          <p className="role-label">
            Reviewing as <strong>Notary (demo)</strong>: {doc.notary?.name} · {doc.notary?.registration}. Template not yet reviewed by a notary;
            prototype only. Approving checks the draft only; the citizen still signs in front of a notary.
          </p>
        )}
        <p className="adv-item-meta">
          <span className={`chip chip-${doc.status}`}>{STATUS_LABEL[doc.status]}</span>
          <span>{KIND_LABEL[doc.noticeKind]}</span>
          <span aria-hidden="true">·</span>
          {!affidavit && (
            <>
              <span>{parties.amount ? formatINR(parties.amount) : '—'}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {affidavit && (
            <>
              <span>Affidavit in {langName(doc.documentLanguage)}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{langName(doc.language)}</span>
          <span aria-hidden="true">·</span>
          <span>Version {doc.version.no}</span>
          <span aria-hidden="true">·</span>
          <span>Received {when(doc.createdAt)}</span>
        </p>
      </header>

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
                      {e.a}
                      {e.via === 'keyboard' && <span className="chip">typed</span>}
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
              <div key={f.id}>
                <dt>{f.advocateLabel}</dt>
                <dd lang={doc.language}>{displayFieldValue(f, doc.fields[f.id], 'en') || '—'}</dd>
              </div>
            ))}
          </dl>

          {doc.reviews.length > 0 && (
            <>
              <h3>Earlier decisions</h3>
              <ul className="source-card decisions">
                {doc.reviews.map((r, i) => (
                  <li key={i}>
                    {r.action === 'approve' ? 'Approved' : 'Changes requested'} · {when(r.createdAt)}
                    {r.note && <>: “{r.note}”</>}
                  </li>
                ))}
              </ul>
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
              <pre className="notice-text" lang={doc.language}>{older.summary}</pre>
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
                  : `“Reviewed by Advocate ${doc.advocateName}” is added automatically when you approve.`}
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
              {message && <p className="keyboard-error" role="alert">{message}</p>}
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
          {!pending && message && <p className="keyboard-error">{message}</p>}
        </section>
      </div>
    </article>
  );
}
