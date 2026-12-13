// A citizen's document: status, plain-language summary, the English notice and
// their details. Polls the server every 5 s so the status changes by itself
// when the advocate approves or asks for changes, and says the news aloud.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { t, familyFor, languageName } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import { speak } from '../voice/tts.js';
import AnswerList from '../components/AnswerList.jsx';
import Stamp from '../components/Stamp.jsx';
import SaveLink from '../components/SaveLink.jsx';
import FixDetails from '../components/FixDetails.jsx';
import ReadBack from '../components/ReadBack.jsx';
import ConsentRecord from '../components/ConsentRecord.jsx';
import { useToast } from '../components/Toast.jsx';
import { useShare } from '../components/ShareSheet.jsx';
import LockIcon from '../components/LockIcon.jsx';
import { pdfUrl } from '../lib/share.js';

const POLL_MS = 5000;
const STEPS = ['step_drafted', 'step_reviewed', 'step_agreed', 'step_ready'];
const AFFIDAVIT_STEPS = ['step_drafted_affidavit', 'step_reviewed_notary', 'step_agreed', 'step_ready_print'];
// How many steps are done for each status (the next one is the current step).
const DONE = { pending_review: 1, changes_requested: 1, approved: 2, consented: 4 };

// Drafted → Reviewed by advocate → You agreed → Ready to send.
function StepTracker({ lang, status, affidavit = false, autoApproved = false }) {
  const done = DONE[status] ?? 0;
  // A sample approved automatically never claims a review it did not get.
  const steps = (affidavit ? AFFIDAVIT_STEPS : STEPS).map((k, i) => (i === 1 && autoApproved ? 'step_autoApproved' : k));
  return (
    <ol className="steps" aria-label={t(lang, 'stepsLabel')}>
      {steps.map((key, i) => {
        const state = i < done ? 'done' : i === done ? (status === 'changes_requested' ? 'attention' : 'now') : 'todo';
        return (
          <li key={key} className={`step step-${state}`} aria-current={state === 'now' || state === 'attention' ? 'step' : undefined}>
            <span className="step-dot" aria-hidden="true">
              {state === 'done' ? (
                <svg width="12" height="12" viewBox="0 0 12 12">
                  <path d="m2.5 6.2 2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : state === 'attention' ? (
                '!'
              ) : (
                i + 1
              )}
            </span>
            <span className="step-label">
              {t(lang, key)}
              {state !== 'todo' && <span className="sr-only"> ({t(lang, state === 'done' ? 'stepDone' : 'stepNow')})</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
const SPOKEN = { pending_review: 'sentSpoken', approved: 'approvedSpoken', changes_requested: 'changesSpoken' };

// The reviewing advocate, with factual details only (Bar Council of India Rule 36:
// no ratings, rankings, success claims or "top lawyer" labels).
function AdvocateCard({ lang, advocate }) {
  return (
    <section className="card advocate-card" aria-labelledby="adv-card-title">
      <h2 id="adv-card-title" className="card-title">
        {t(lang, 'reviewingAdvocate')}
      </h2>
      <p className="advocate-name">{advocate.name}</p>
      <dl className="advocate-facts" lang="en">
        <div>
          <dt>{t(lang, 'enrolment')}</dt>
          <dd>{advocate.enrolment}</dd>
        </div>
        <div>
          <dt>{t(lang, 'practiceArea')}</dt>
          <dd>{advocate.practice}</dd>
        </div>
      </dl>
    </section>
  );
}

// The checking notary (affidavits): factual details only, like the advocate.
function NotaryCard({ lang, notary }) {
  return (
    <section className="card advocate-card" aria-labelledby="notary-card-title">
      <h2 id="notary-card-title" className="card-title">
        {t(lang, 'reviewingNotary')}
      </h2>
      <p className="advocate-name">{notary.name}</p>
      <dl className="advocate-facts" lang="en">
        <div>
          <dt>{t(lang, 'notaryReg')}</dt>
          <dd>{notary.registration}</dd>
        </div>
        <div>
          <dt>{t(lang, 'notaryArea')}</dt>
          <dd>{notary.area}</dd>
        </div>
      </dl>
    </section>
  );
}

// After an affidavit is checked: stamp paper guidance and two ways to get it notarised.
function NextSteps({ lang, family }) {
  const n = family.nextSteps[lang] ?? family.nextSteps.en;
  return (
    <section className="next-steps" aria-labelledby="next-title">
      <h2 id="next-title">{n.title}</h2>
      <p className="next-stamp">{n.stamp}</p>
      <div className="next-paths">
        <div className="next-path">
          <h3>{n.partnerTitle}</h3>
          <ol>
            {n.partner.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
        </div>
        <div className="next-path">
          <h3>{n.selfTitle}</h3>
          <ol>
            {n.self.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
        </div>
      </div>
      <p className="muted next-demo">{n.demoNote}</p>
    </section>
  );
}

// After a notice is agreed: how to send it, what to keep, and what to do if it is ignored.
function NoticeNextSteps({ lang }) {
  return (
    <section className="next-steps" aria-labelledby="next-title">
      <h2 id="next-title">{t(lang, 'next_title')}</h2>
      <div className="next-path">
        <ol>
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n}>{t(lang, `next_${n}`)}</li>
          ))}
        </ol>
      </div>
      <p className="muted next-demo">{t(lang, 'next_note')}</p>
    </section>
  );
}

// A read-back point "हिंदी ‖ English": the main line and, below it, the other language.
export function BilingualLine({ line, altLang }) {
  const [main, alt] = line.split(' ‖ ');
  return (
    <>
      {main}
      {alt && (
        <span className="alt-line" lang={altLang}>
          {alt}
        </span>
      )}
    </>
  );
}

export default function DocumentStatus({ lang, config }) {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null); // 'notFound' | 'offline'
  const [fixing, setFixing] = useState(false);
  const [reading, setReading] = useState(false);
  const lastStatus = useRef(null);
  const toast = useToast();
  const { share, sheet: shareSheet } = useShare(doc, doc?.status === 'consented');
  const demo = useLocation().state ?? {}; // { sample } or { autoReadBack } from the home screen
  const demoDone = useRef(false);
  const demoTimer = useRef(null);
  useEffect(() => () => clearTimeout(demoTimer.current), []); // only on leaving the page

  // Sample case: the demo advocate approves it after a short, visible pause, then the
  // read-back starts by itself. "Skip to an approved document" opens the read-back directly.
  useEffect(() => {
    if (!doc || demoDone.current) return;
    if (demo.sample && doc.status === 'pending_review') {
      demoDone.current = true;
      demoTimer.current = setTimeout(async () => {
        const r = await api(`/documents/${doc.id}/demo-approve?userId=${encodeURIComponent(getUserId())}`, { method: 'POST' });
        if (r.ok) {
          lastStatus.current = r.data.status; // the read-back speaks next, not the announcement
          setDoc(r.data);
          setReading(true);
        }
      }, 3500);
      return;
    }
    if (demo.autoReadBack && doc.status === 'approved') {
      demoDone.current = true;
      lastStatus.current = doc.status;
      setReading(true);
    }
  }, [doc, demo.sample, demo.autoReadBack]);

  useEffect(() => {
    let stopped = false;
    let timer;
    const load = async () => {
      const r = await api(`/documents/${id}?userId=${encodeURIComponent(getUserId())}`);
      if (stopped) return;
      if (r.ok) {
        setDoc(r.data);
        setError(null);
        // Announce the status when it first loads and whenever it changes.
        if (r.data.status !== lastStatus.current) {
          lastStatus.current = r.data.status;
          const key = r.data.autoApproved && r.data.status === 'approved'
            ? 'approvedSpokenSample'
            : SPOKEN[r.data.status] && `${SPOKEN[r.data.status]}${r.data.docType === 'affidavit' ? 'Notary' : ''}`;
          if (key && !demo.autoReadBack) speak(t(r.data.language, key), r.data.language);
        }
      } else {
        setError(r.status === 404 ? 'notFound' : 'offline');
      }
      // Keep polling until the advocate has decided (and on network errors).
      if (!r.ok ? r.status !== 404 : r.data.status === 'pending_review' || r.data.status === 'changes_requested') {
        timer = setTimeout(load, POLL_MS);
      }
    };
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id]);

  if (error === 'notFound') {
    return (
      <main className="doc">
        <p className="warning">{t(lang, 'notFound')}</p>
        <Link className="btn btn-primary btn-big" to="/">{t(lang, 'newNotice')}</Link>
      </main>
    );
  }
  if (!doc) return <main className="doc"><p>{t(lang, error === 'offline' ? 'offline' : 'saving')}</p></main>;

  const dl = doc.language;
  const lastNote = [...doc.reviews].reverse().find((r) => r.action === 'request_changes' && r.note);

  const ready = doc.status === 'consented';
  const family = familyFor(doc.noticeKind);
  const affidavit = doc.docType === 'affidavit';
  const docLangName = languageName(doc.documentLanguage, dl);
  const altLang = doc.documentLanguage !== dl ? doc.documentLanguage : 'en';
  const older = (doc.versions ?? []).slice(0, -1).reverse();

  return (
    <main className="doc">
      <StepTracker lang={dl} status={doc.status} affidavit={affidavit} autoApproved={doc.autoApproved} />

      <div className={`status status-${doc.status}`} role="status" aria-live="polite">
        {(doc.status === 'approved' || ready) && !doc.autoApproved ? (
          <Stamp size={44} className="status-stamp" />
        ) : (
          <span className="status-dot" aria-hidden="true" />
        )}
        <span>
          {t(dl, doc.autoApproved && doc.status === 'approved' ? 'status_autoApproved' : `status_${doc.status}${affidavit ? '_notary' : ''}`)}
          {(doc.status === 'approved' || ready) && !doc.autoApproved && <small className="status-verified">{t(dl, affidavit ? 'notaryBadge' : 'verifiedBadge')}</small>}
        </span>
      </div>
      {affidavit && <p className="template-note">{t(dl, 'templateNote')}</p>}
      {family?.formatNote && <p className="template-note">{family.formatNote[dl] ?? family.formatNote.en}</p>}
      {doc.status === 'pending_review' && (
        <p className="muted">
          {t(dl, demo.sample ? 'demoAdvocateChecking' : doc.waitingForReviewer ? 'waitingForReviewer' : 'waitingAdvocate')}
        </p>
      )}
      {doc.autoApproved && (doc.status === 'approved' || ready) && <p className="template-note">{t(dl, 'sampleAutoApproved')}</p>}
      {error === 'offline' && <p className="muted">{t(dl, 'offline')}</p>}

      {doc.status === 'changes_requested' && lastNote && (
        <section className="note">
          <h2>{t(dl, 'advocateNote')}</h2>
          <p>{lastNote.note}</p>
        </section>
      )}

      {/* One primary action per state; secondary actions are small text buttons. */}
      {!reading && !fixing && (
        <div className="primary-actions">
          {doc.status === 'changes_requested' && (
            <button type="button" className="btn btn-primary btn-big" onClick={() => setFixing(true)}>
              {t(dl, 'fixDetails')}
            </button>
          )}
          {doc.status === 'approved' && (
            <>
              <button type="button" className="btn btn-primary btn-big" onClick={() => setReading(true)}>
                {t(dl, 'listenAndAgree')}
              </button>
              <p className="locked-note">
                <LockIcon /> {t(dl, 'lockedHint')}
              </p>
              <div className="text-actions">
                <button type="button" className="btn btn-link" disabled>
                  <LockIcon /> {t(dl, 'downloadPdf')}
                </button>
                <button type="button" className="btn btn-link" disabled>
                  <LockIcon /> {t(dl, 'share')}
                </button>
              </div>
            </>
          )}
          {ready && (
            <>
              <a className="btn btn-primary btn-big" href={pdfUrl(doc)} target="_blank" rel="noopener">
                {t(dl, 'downloadPdf')}
              </a>
              <div className="text-actions">
                {affidavit && (
                  <a className="btn btn-link" href={`/api/documents/${doc.id}/docx?userId=${encodeURIComponent(getUserId())}`} download>
                    {t(dl, 'downloadWord')}
                  </a>
                )}
                <button type="button" className="btn btn-link" onClick={share}>
                  {t(dl, 'share')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {shareSheet}

      {reading && doc.status === 'approved' && (
        <ReadBack
          doc={doc}
          onClose={() => setReading(false)}
          onDone={(updated) => {
            lastStatus.current = updated.status;
            setDoc(updated);
            setReading(false);
            if (updated.status === 'consented') toast(t(dl, 'pdfReady'));
          }}
        />
      )}

      {fixing && (
        <FixDetails
          doc={doc}
          note={lastNote?.note ?? ''}
          onCancel={() => setFixing(false)}
          onDone={(updated) => {
            lastStatus.current = updated.status; // Arzi already said "sent back"
            setDoc(updated);
            setFixing(false);
          }}
        />
      )}

      {affidavit && (doc.status === 'approved' || ready) && !reading && !fixing && <NextSteps lang={dl} family={family} />}
      {!affidavit && ready && !reading && !fixing && <NoticeNextSteps lang={dl} />}
      {(doc.status === 'approved' || ready) && !reading &&
        doc.reviewer &&
        (affidavit ? (
          <NotaryCard lang={dl} notary={{ name: doc.reviewer.name, registration: doc.reviewer.number, area: doc.reviewer.practice }} />
        ) : (
          <AdvocateCard lang={dl} advocate={{ name: doc.reviewer.name, enrolment: doc.reviewer.number, practice: doc.reviewer.practice }} />
        ))}
      {!reading && <ConsentRecord doc={doc} />}
      {!reading && !fixing && <SaveLink lang={dl} />}

      {doc.version && !fixing && !reading && (
        <>
          <section className="summary" lang={dl}>
            <h2>{t(dl, 'summaryHeading')}</h2>
            <ol>
              {doc.version.summary.split('\n').map((line, i) => (
                <li key={i}>
                  <BilingualLine line={line} altLang={altLang} />
                </li>
              ))}
            </ol>
          </section>

          <section className="notice">
            <h2>
              {affidavit ? t(dl, 'affidavitHeading', { lang: docLangName }) : t(dl, 'noticeHeading')}{' '}
              <small className="muted">· {t(dl, 'version', { n: doc.version.no })}</small>
            </h2>
            <pre className="notice-text" lang={doc.documentLanguage ?? 'en'}>{doc.version.notice}</pre>
          </section>
        </>
      )}

      {!fixing && (
        <section>
          <h2>{t(dl, 'detailsHeading')}</h2>
          <AnswerList lang={dl} fields={doc.fields} kind={doc.noticeKind} current={null} title={false} />
        </section>
      )}

      {older.length > 0 && !fixing && !reading && (
        <details className="versions-log">
          <summary>
            {t(dl, 'earlierVersions')} ({older.length})
          </summary>
          {older.map((v) => (
            <details key={v.no} className="version-item">
              <summary>
                {t(dl, 'version', { n: v.no })} · {t(dl, `author_${v.author}`)}
              </summary>
              <pre className="notice-text" lang="en">{v.notice}</pre>
            </details>
          ))}
        </details>
      )}

      <Link className="btn btn-link new-notice-link" to="/">
        {t(dl, 'newNotice')}
      </Link>
    </main>
  );
}
