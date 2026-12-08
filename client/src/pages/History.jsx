// "My documents": every notice made on this phone, newest first. Each row opens the
// document; "⋯" has Download PDF, Share and Delete (PDF and Share unlock after the
// spoken consent). "Select" deletes several at once. Deleting waits 5 s for Undo
// before anything leaves the server. "Delete all my documents" (DPDP Act erasure)
// stays as a small link at the bottom.
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { t, formatINR, noticeParties } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import { pdfUrl } from '../lib/share.js';
import Sheet from '../components/Sheet.jsx';
import { useToast } from '../components/Toast.jsx';
import { useShare } from '../components/ShareSheet.jsx';
import LockIcon from '../components/LockIcon.jsx';
import SaveLink from '../components/SaveLink.jsx';
import { storageMayNotPersist } from '../lib/userId.js';
import { listDrafts, deleteDraft, clearDrafts } from '../lib/localStore.js';

const day = (sql, lang) =>
  new Date(`${sql.replace(' ', 'T')}Z`).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { dateStyle: 'medium' });

const FILTERS = {
  all: () => true,
  action: (d) => d.status === 'changes_requested' || d.status === 'approved',
  ready: (d) => d.status === 'consented',
};
const FILTER_LABEL = { all: 'filterAll', action: 'filterAction', ready: 'filterReady' };

// Deletions waiting out the Undo time. Module-level so they still happen if the
// person leaves this page; sent with keepalive if the tab closes first.
const pending = new Set();
const removeOnServer = (id, keepalive = false) =>
  api(`/documents/${id}?userId=${encodeURIComponent(getUserId())}`, { method: 'DELETE', keepalive });
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    for (const id of pending) removeOnServer(id, true);
    pending.clear();
  });
}

export default function History({ lang }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState(false);
  const [hidden, setHidden] = useState(() => new Set(pending)); // deleted, Undo still possible
  const [filter, setFilter] = useState('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [menuFor, setMenuFor] = useState(null); // the doc whose "⋯" sheet is open
  const [confirm, setConfirm] = useState(null); // ids waiting for "Delete?" confirmation
  // Delete everything: null | 'confirm' | 'deleting' | 'failed'
  const [erase, setErase] = useState(null);

  const [consults, setConsults] = useState([]); // consultation requests and where each stands
  const [privateMode, setPrivateMode] = useState(false);
  const [drafts, setDrafts] = useState([]); // kept on this phone, not sent yet
  useEffect(() => {
    listDrafts().then(setDrafts).catch(() => {});
    api(`/documents?userId=${encodeURIComponent(getUserId())}`).then((r) => (r.ok ? setDocs(r.data) : setError(true)));
    api(`/consultations?userId=${encodeURIComponent(getUserId())}`).then((r) => r.ok && setConsults(r.data));
    storageMayNotPersist().then(setPrivateMode);
  }, []);

  const visible = useMemo(
    () =>
      (docs ?? [])
        .filter((d) => !hidden.has(d.id))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0)),
    [docs, hidden],
  );
  const shown = visible.filter(FILTERS[filter]);

  const deleteNow = (ids) => {
    setConfirm(null);
    setMenuFor(null);
    setSelecting(false);
    setSelected(new Set());
    ids.forEach((id) => pending.add(id));
    setHidden((h) => new Set([...h, ...ids]));
    const restore = (failed) => {
      ids.forEach((id) => pending.delete(id));
      setHidden((h) => new Set([...h].filter((id) => !ids.includes(id))));
      if (failed) toast(t(lang, 'deleteFailed'));
    };
    toast(t(lang, ids.length === 1 ? 'toastDeleted' : 'toastDeletedN', { n: ids.length }), {
      action: { label: t(lang, 'undo'), onClick: () => restore(false) },
      onExpire: async () => {
        const mine = ids.filter((id) => pending.has(id));
        mine.forEach((id) => pending.delete(id));
        const results = await Promise.all(mine.map((id) => removeOnServer(id)));
        const failed = mine.filter((_, i) => !results[i].ok);
        if (failed.length) restore(true);
        else setDocs((list) => list?.filter((d) => !mine.includes(d.id)) ?? list);
      },
    });
  };

  const deleteAll = async () => {
    setErase('deleting');
    const r = await api(`/documents?userId=${encodeURIComponent(getUserId())}`, { method: 'DELETE' });
    if (!r.ok) return setErase('failed');
    await clearDrafts().catch(() => {});
    setDrafts([]);
    setDocs([]);
    setErase(null);
    toast(t(lang, 'deleted'));
  };

  const toggle = (id) =>
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const hasDocs = visible.length > 0 || drafts.length > 0;
  const removeDraft = async (id) => {
    await deleteDraft(id).catch(() => {});
    setDrafts((list) => list.filter((d) => d.id !== id));
    toast(t(lang, 'toastDeleted'));
  };

  return (
    <main className="doc docs-page">
      <div className="page-head">
        <h1 className="page-title">{selecting ? t(lang, 'selectedCount', { n: selected.size }) : t(lang, 'history')}</h1>
        {hasDocs && (
          <button
            type="button"
            className="btn btn-link head-action"
            onClick={() => {
              setSelecting((v) => !v);
              setSelected(new Set());
            }}
          >
            {selecting ? t(lang, 'deleteNo') : t(lang, 'select')}
          </button>
        )}
      </div>
      {error && <p className="warning">{t(lang, 'offline')}</p>}
      {privateMode && (hasDocs || consults.length > 0) && <p className="template-note private-note">{t(lang, 'privateNote')}</p>}

      {docs && !hasDocs && !error && (
        <section className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M9 13h6M9 17h4" />
            </svg>
          </div>
          <h2>{t(lang, 'emptyTitle')}</h2>
          <p className="muted">{t(lang, 'emptyBody')}</p>
          <Link className="btn btn-primary btn-big" to="/">
            {t(lang, 'newNotice')}
          </Link>
        </section>
      )}

      {drafts.length > 0 && !selecting && (
        <ul className="doc-list draft-list" aria-label={t(lang, 'draftNotSent')}>
          {drafts.map((d) => (
            <DraftRow key={d.id} draft={d} onDelete={() => removeDraft(d.id)} />
          ))}
        </ul>
      )}

      {hasDocs && (
        <>
          <div className="segmented" role="tablist" aria-label={t(lang, 'history')}>
            {Object.keys(FILTERS).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={filter === key ? 'on' : ''}
                onClick={() => setFilter(key)}
              >
                {t(lang, FILTER_LABEL[key])}
                <span className="segmented-count">{visible.filter(FILTERS[key]).length}</span>
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <p className="muted empty-filtered">{t(lang, 'emptyFiltered')}</p>
          ) : (
            <ul className="doc-list">
              {shown.map((d) => (
                <DocRow
                  key={d.id}
                  doc={d}
                  selecting={selecting}
                  checked={selected.has(d.id)}
                  onToggle={() => toggle(d.id)}
                  onMenu={() => setMenuFor(d)}
                />
              ))}
            </ul>
          )}

          {!selecting && <SaveLink lang={lang} />}
          {!selecting && (
            <Link className="btn btn-primary btn-big" to="/">
              {t(lang, 'newNotice')}
            </Link>
          )}
          {!selecting && (
            <button type="button" className="btn btn-link delete-all-link" onClick={() => setErase('confirm')}>
              {t(lang, 'deleteAllLink')}
            </button>
          )}
        </>
      )}

      {consults.length > 0 && !selecting && (
        <section className="consult-status" aria-labelledby="consult-status-title">
          <h2 id="consult-status-title" className="card-title">
            {t(lang, 'consultTitle')}
          </h2>
          <ul className="doc-list">
            {consults.map((c) => (
              <li key={c.id} className="doc-row consult-row">
                <span className={`chip chip-${c.state}`}>
                  {t(lang, c.state === 'handled' ? 'consultHandled' : c.state === 'picked_up' ? 'consultPickedUp' : 'consultWaiting')}
                </span>
                <small className="muted">{day(c.createdAt, lang)}</small>
              </li>
            ))}
          </ul>
          {!hasDocs && <SaveLink lang={lang} />}
        </section>
      )}

      {selecting && (
        <div className="select-bar">
          <button type="button" className="btn btn-danger btn-big" disabled={selected.size === 0} onClick={() => setConfirm([...selected])}>
            {t(lang, 'deleteSelected', { n: selected.size })}
          </button>
        </div>
      )}

      {menuFor && (
        <DocMenu
          doc={menuFor}
          onOpen={() => navigate(`/documents/${menuFor.id}`)}
          onDelete={() => setConfirm([menuFor.id])}
          onClose={() => setMenuFor(null)}
        />
      )}

      {confirm && (
        <Sheet labelledBy="del-some-title" onClose={() => setConfirm(null)}>
          <h2 id="del-some-title" className="sheet-title">
            {confirm.length === 1 ? t(lang, 'deleteOneTitle') : t(lang, 'deleteManyTitle', { n: confirm.length })}
          </h2>
          <p className="sheet-body">{t(lang, 'deleteSomeBody')}</p>
          <div className="sheet-actions">
            <button type="button" className="btn btn-danger btn-big" onClick={() => deleteNow(confirm)}>
              {t(lang, 'deleteOne')}
            </button>
            <button type="button" className="btn btn-big" data-autofocus onClick={() => setConfirm(null)}>
              {t(lang, 'deleteNo')}
            </button>
          </div>
        </Sheet>
      )}

      {erase && (
        <Sheet labelledBy="del-title" onClose={() => setErase(null)}>
          <h2 id="del-title" className="sheet-title">
            {t(lang, 'deleteAllLink')}
          </h2>
          <p className="sheet-body">{t(lang, 'deleteConfirm')}</p>
          {erase === 'failed' && (
            <p className="warning" role="alert">
              {t(lang, 'deleteFailed')}
            </p>
          )}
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

// A draft kept on this phone ("Not sent yet"): opens "What the advocate will see".
function DraftRow({ draft, onDelete }) {
  const dl = draft.lang ?? 'en';
  const p = noticeParties(draft.kind, draft.fields ?? {});
  return (
    <li className="doc-row" lang={dl}>
      <Link className="doc-row-main" to={`/draft/${draft.id}`}>
        <span className="doc-row-text">
          <span className="doc-row-top">
            <span className="doc-row-names">{partiesTitle(p) || t(dl, `kind_${draft.kind}`)}</span>
            {p.amount != null && <span className="doc-row-amount">{formatINR(p.amount)}</span>}
          </span>
          <span className="doc-row-meta">
            <span className="chip chip-draft">{t(dl, 'draftNotSent')}</span>
            <span className="doc-row-sub">{t(dl, 'draftKept')}</span>
          </span>
        </span>
      </Link>
      <button type="button" className="doc-row-more" aria-label={t(dl, 'deleteOne')} onClick={onDelete}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );
}

// "Priya → Rajesh" for a notice; just the name for an affidavit (no other party).
const partiesTitle = (p) => (p.toName ? `${p.fromName} → ${p.toName}` : p.fromName);

// One row. The whole row is a link to the document; in Select mode it is a checkbox.
// "⋯" sits beside the link (a button inside a link is not allowed).
function DocRow({ doc, selecting, checked, onToggle, onMenu }) {
  const dl = doc.language;
  const p = noticeParties(doc.noticeKind, doc.fields);
  const body = (
    <>
      <span className="doc-row-top">
        <span className="doc-row-names">
          {partiesTitle(p)}
        </span>
        {p.amount != null && <span className="doc-row-amount">{formatINR(p.amount)}</span>}
      </span>
      <span className="doc-row-meta">
        <span className={`chip chip-${doc.status}`}>{t(dl, `chip_${doc.status}`)}</span>
        <span className="doc-row-sub">
          {t(dl, `kind_${doc.noticeKind}`)} · {day(doc.createdAt, dl)}
        </span>
      </span>
    </>
  );
  return (
    <li className={`doc-row ${selecting ? 'is-selecting' : ''} ${checked ? 'is-checked' : ''}`} lang={dl}>
      {selecting ? (
        <label className="doc-row-main">
          <input type="checkbox" className="doc-check" checked={checked} onChange={onToggle} />
          <span className="doc-row-text">{body}</span>
        </label>
      ) : (
        <>
          <Link className="doc-row-main" to={`/documents/${doc.id}`}>
            <span className="doc-row-text">{body}</span>
          </Link>
          <button type="button" className="doc-row-more" aria-label={`${t(dl, 'moreActions')}: ${partiesTitle(p)}`} onClick={onMenu}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="4" cy="10" r="1.8" fill="currentColor" />
              <circle cx="10" cy="10" r="1.8" fill="currentColor" />
              <circle cx="16" cy="10" r="1.8" fill="currentColor" />
            </svg>
          </button>
        </>
      )}
    </li>
  );
}

// The "⋯" action sheet. Download and Share stay locked until the spoken consent.
function DocMenu({ doc, onOpen, onDelete, onClose }) {
  const dl = doc.language;
  const ready = doc.status === 'consented';
  const { share, sheet } = useShare(doc, ready);
  const p = noticeParties(doc.noticeKind, doc.fields);
  if (sheet) return sheet;
  return (
    <Sheet labelledBy="menu-title" onClose={onClose}>
      <h2 id="menu-title" className="sheet-title" lang={dl}>
        {partiesTitle(p)}
      </h2>
      {!ready && (
        <p className="sheet-note locked-note" lang={dl}>
          <LockIcon /> {t(dl, 'lockedHint')}
        </p>
      )}
      <div className="action-list" lang={dl}>
        <button type="button" onClick={onOpen}>
          {t(dl, 'openDocument')}
        </button>
        {ready ? (
          <a href={pdfUrl(doc)} target="_blank" rel="noopener" onClick={onClose}>
            {t(dl, 'downloadPdf')}
          </a>
        ) : (
          <button type="button" disabled>
            <LockIcon /> {t(dl, 'downloadPdf')}
          </button>
        )}
        <button type="button" disabled={!ready} onClick={share}>
          {!ready && <LockIcon />} {t(dl, 'share')}
        </button>
        <button type="button" className="danger" onClick={onDelete}>
          {t(dl, 'deleteOne')}
        </button>
      </div>
      <button type="button" className="btn btn-big sheet-cancel" onClick={onClose}>
        {t(dl, 'deleteNo')}
      </button>
    </Sheet>
  );
}
