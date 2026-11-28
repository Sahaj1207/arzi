// "My documents": every notice made on this phone, newest first, with status,
// date, PDF, WhatsApp, the consent recording and earlier versions. Plus
// "Delete my documents" (DPDP Act): erases everything from the server, after a
// confirmation step.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { t, formatINR, noticeParties } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import DocumentActions from '../components/DocumentActions.jsx';
import ConsentRecord from '../components/ConsentRecord.jsx';
import Sheet from '../components/Sheet.jsx';

const day = (sql, lang) =>
  new Date(`${sql.replace(' ', 'T')}Z`).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { dateStyle: 'long' });

export default function History({ lang }) {
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState(false);
  // null | 'confirm' | 'deleting' | 'deleted' | 'failed'
  const [erase, setErase] = useState(null);

  const deleteAll = async () => {
    setErase('deleting');
    const r = await api(`/documents?userId=${encodeURIComponent(getUserId())}`, { method: 'DELETE' });
    if (!r.ok) return setErase('failed');
    setDocs([]);
    setErase('deleted');
  };

  useEffect(() => {
    api(`/documents?userId=${encodeURIComponent(getUserId())}`).then((r) => (r.ok ? setDocs(r.data) : setError(true)));
  }, []);

  return (
    <main className="doc">
      <h1 className="page-title">{t(lang, 'history')}</h1>
      {error && <p className="warning">{t(lang, 'offline')}</p>}
      {docs?.length === 0 && <p>{t(lang, 'noDocuments')}</p>}

      <ul className="history">
        {docs?.map((d) => {
          const dl = d.language;
          const older = d.versions.slice(0, -1).reverse();
          const p = noticeParties(d.noticeKind, d.fields);
          return (
            <li key={d.id} className="history-item" lang={dl}>
              <div className="history-head">
                <strong>
                  {p.fromName} → {p.toName}
                </strong>
                <span className="history-amount">{formatINR(p.amount ?? 0)}</span>
              </div>
              <p className="muted">
                <span className="chip">{t(dl, `kind_${d.noticeKind}`)}</span>{' '}
                <span className={`chip chip-${d.status}`}>{t(dl, `status_${d.status}`)}</span>{' '}
                {t(dl, 'madeOn', { date: day(d.createdAt, dl) })}
              </p>

              <Link className="btn" to={`/documents/${d.id}`}>
                {t(dl, 'openDocument')}
              </Link>
              <DocumentActions doc={d} />
              <ConsentRecord doc={d} />

              {older.length > 0 && (
                <details className="versions-log">
                  <summary>
                    {t(dl, 'earlierVersions')} ({older.length})
                  </summary>
                  {older.map((v) => (
                    <details key={v.no} className="version-item">
                      <summary>
                        {t(dl, 'version', { n: v.no })} · {t(dl, `author_${v.author}`)} · {day(v.createdAt, dl)}
                      </summary>
                      <pre className="notice-text" lang="en">{v.notice}</pre>
                    </details>
                  ))}
                </details>
              )}
            </li>
          );
        })}
      </ul>

      <Link className="btn btn-primary btn-big" to="/">
        {t(lang, 'newNotice')}
      </Link>

      {erase === 'deleted' && (
        <p className="muted" role="status">
          {t(lang, 'deleted')}
        </p>
      )}
      {erase === 'failed' && (
        <p className="warning" role="alert">
          {t(lang, 'deleteFailed')}
        </p>
      )}
      {docs?.length > 0 && (
        <button type="button" className="btn btn-warn btn-big" onClick={() => setErase('confirm')}>
          {t(lang, 'deleteAll')}
        </button>
      )}
      {(erase === 'confirm' || erase === 'deleting') && (
        <Sheet labelledBy="del-title" onClose={() => setErase(null)}>
          <h2 id="del-title" className="sheet-title">
            {t(lang, 'deleteAll')}
          </h2>
          <p className="sheet-body">{t(lang, 'deleteConfirm')}</p>
          <div className="sheet-actions">
            <button type="button" className="btn btn-danger btn-big" onClick={deleteAll} disabled={erase === 'deleting'} aria-busy={erase === 'deleting'}>
              {t(lang, 'deleteYes')}
            </button>
            <button type="button" className="btn btn-big" data-autofocus onClick={() => setErase(null)}>
              {t(lang, 'deleteNo')}
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
