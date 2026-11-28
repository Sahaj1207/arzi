// A citizen's document: status, plain-language summary, the English notice and
// their details. Polls the server every 5 s so the status changes by itself
// when the advocate approves or asks for changes, and says the news aloud.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { t } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import { speak } from '../voice/tts.js';
import AnswerList from '../components/AnswerList.jsx';
import Stamp from '../components/Stamp.jsx';
import FixDetails from '../components/FixDetails.jsx';
import ReadBack from '../components/ReadBack.jsx';
import ConsentRecord from '../components/ConsentRecord.jsx';
import DocumentActions from '../components/DocumentActions.jsx';

const POLL_MS = 5000;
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

export default function DocumentStatus({ lang, config }) {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null); // 'notFound' | 'offline'
  const [fixing, setFixing] = useState(false);
  const [reading, setReading] = useState(false);
  const lastStatus = useRef(null);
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
          const key = SPOKEN[r.data.status];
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

  return (
    <main className="doc">
      <div className={`status status-${doc.status}`} role="status" aria-live="polite">
        {doc.status === 'approved' || doc.status === 'consented' ? (
          <Stamp size={44} className="status-stamp" />
        ) : (
          <span className="status-dot" aria-hidden="true" />
        )}
        <span>
          {t(dl, `status_${doc.status}`)}
          {(doc.status === 'approved' || doc.status === 'consented') && (
            <small className="status-verified">{t(dl, 'verifiedBadge')}</small>
          )}
        </span>
      </div>
      {(doc.status === 'approved' || doc.status === 'consented') && config?.advocate && (
        <AdvocateCard lang={dl} advocate={config.advocate} />
      )}
      {doc.status === 'pending_review' && (
        <p className="muted">{t(dl, demo.sample ? 'demoAdvocateChecking' : 'autoUpdate')}</p>
      )}
      {error === 'offline' && <p className="muted">{t(dl, 'offline')}</p>}

      {doc.status === 'changes_requested' && lastNote && (
        <section className="note">
          <h2>{t(dl, 'advocateNote')}</h2>
          <p>{lastNote.note}</p>
        </section>
      )}

      {doc.status === 'approved' && !reading && (
        <button type="button" className="btn btn-primary btn-big" onClick={() => setReading(true)}>
          {t(dl, 'listenAndAgree')}
        </button>
      )}

      {reading && doc.status === 'approved' && (
        <ReadBack
          doc={doc}
          onClose={() => setReading(false)}
          onDone={(updated) => {
            lastStatus.current = updated.status;
            setDoc(updated);
            setReading(false);
          }}
        />
      )}

      <ConsentRecord doc={doc} />
      {!reading && <DocumentActions doc={doc} />}

      {doc.status === 'changes_requested' && !fixing && (
        <button type="button" className="btn btn-primary btn-big" onClick={() => setFixing(true)}>
          {t(dl, 'fixDetails')}
        </button>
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

      {doc.version && !fixing && !reading && (
        <>
          <section className="summary" lang={dl}>
            <h2>{t(dl, 'summaryHeading')}</h2>
            <ol>
              {doc.version.summary.split('\n').map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </section>

          <section className="notice">
            <h2>
              {t(dl, 'noticeHeading')} <small className="muted">· {t(dl, 'version', { n: doc.version.no })}</small>
            </h2>
            <pre className="notice-text" lang="en">{doc.version.notice}</pre>
          </section>
        </>
      )}

      {!fixing && (
        <section>
          <h2>{t(dl, 'detailsHeading')}</h2>
          <AnswerList lang={dl} fields={doc.fields} kind={doc.noticeKind} current={null} title={false} />
        </section>
      )}

      <Link className="btn btn-big" to="/history">{t(dl, 'history')}</Link>
      <Link className="btn btn-big" to="/">{t(dl, 'newNotice')}</Link>
    </main>
  );
}
