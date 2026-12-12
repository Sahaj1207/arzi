// "What the advocate will see" (/draft/:id). The interview's result waits here, on this
// phone only (IndexedDB), until the citizen taps "Send for review". Then exactly this
// package is sent: the confirmed details, the story in their words, the draft notice and
// the summary. "Change a detail" (or a tap on one) asks that detail again and comes back here
// with a new preview. "Not now" keeps it on the phone (My documents → "Not sent yet").
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { t, interviewLanguage } from '@arzi/shared';
import { draftFromTemplates } from '@arzi/shared/drafting/index';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import { getDraft, saveDraft, deleteDraft } from '../lib/localStore.js';
import { aiAllowed } from '../lib/ai.js';
import AnswerList from '../components/AnswerList.jsx';
import EditDraft from '../components/EditDraft.jsx';
import { useToast } from '../components/Toast.jsx';

// The story in the citizen's words: the first long answer, plus every other answer.
export const storyText = (d) => d.problem || d.transcript?.find((e) => e.a)?.a || '';

export function previewOf(d) {
  return draftFromTemplates({
    fields: d.noticeFields ?? d.fields,
    summaryFields: d.fields,
    lang: d.lang,
    kind: d.kind,
    facts: d.facts ?? [],
    today: new Date(),
  });
}

// "Better accuracy" on: names in English letters etc. BEFORE the preview.
async function prepare(d) {
  const r = await api('/ai/prepare', { method: 'POST', body: { userId: getUserId(), lang: d.lang, kind: d.kind, fields: d.fields, aiConsent: 'yes' } });
  return { ...d, prepared: true, noticeFields: r.ok ? r.data.fields : null };
}

export default function SendReview({ lang }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [draft, setDraft] = useState(undefined); // undefined = loading, null = gone
  const [edit, setEdit] = useState(null); // null | { startWith: field id | 'which', lang }
  const [state, setState] = useState(null); // null | 'preparing' | 'sending' | 'failed'

  useEffect(() => {
    let live = true;
    getDraft(id).then(async (d) => {
      if (!live) return;
      if (!d) return setDraft(null);
      if (aiAllowed() && !d.prepared) {
        setState('preparing');
        d = await prepare(d);
        await saveDraft(d);
        if (live) setState(null);
      }
      if (live) setDraft(d);
    });
    return () => {
      live = false;
    };
  }, [id]);

  const preview = useMemo(() => (draft ? previewOf(draft) : null), [draft]);

  if (draft === undefined || state === 'preparing') return <main className="doc"><p className="muted" role="status">{t(lang, 'preparing')}</p></main>;
  if (draft === null)
    return (
      <main className="doc">
        <p>{t(lang, 'draftGone')}</p>
        <Link to="/history" className="btn">{t(lang, 'history')}</Link>
      </main>
    );

  const L = draft.lang;
  const change = (startWith) => {
    setEdit({ startWith, lang: interviewLanguage(L) });
    window.scrollTo(0, 0);
  };
  // The corrected details replace the draft on this phone; the preview is built again.
  const changed = async (o) => {
    setEdit(null);
    let d = { ...draft, lang: o.lang, fields: o.fields, transcript: [...(draft.transcript ?? []), ...o.transcript], prepared: false, noticeFields: null };
    await saveDraft(d);
    if (aiAllowed()) {
      setState('preparing');
      d = await prepare(d);
      await saveDraft(d);
    }
    setState(null);
    setDraft(d);
    window.scrollTo(0, 0);
  };
  if (edit)
    return (
      <main className="home is-talking">
        <EditDraft
          draft={draft}
          startWith={edit.startWith}
          lang={edit.lang}
          setLang={(code) => setEdit((e) => e && { ...e, lang: code })}
          onDone={changed}
          onCancel={() => setEdit(null)}
        />
      </main>
    );
  const send = async () => {
    setState('sending');
    const r = await api('/documents', {
      method: 'POST',
      body: {
        userId: getUserId(),
        lang: draft.lang,
        kind: draft.kind,
        problem: draft.problem,
        transcript: draft.transcript,
        fields: draft.fields,
        noticeFields: draft.noticeFields ?? undefined,
        facts: draft.facts ?? [],
        aiConsent: draft.aiConsent,
      },
    });
    if (!r.ok) return setState('failed');
    await deleteDraft(draft.id);
    navigate(`/documents/${r.data.id}`, { replace: true });
  };
  const keep = () => {
    toast(t(lang, 'draftKept'));
    navigate('/history');
  };

  return (
    <main className="doc send-review">
      <h1 className="doc-title">{t(lang, 'previewTitle')}</h1>
      <p className="muted">{t(lang, 'previewIntro')}</p>

      <section className="preview-block">
        <h2>{t(lang, 'previewDetails')}</h2>
        <AnswerList lang={L} fields={draft.fields} kind={draft.kind} title={false} onlyFilled onChange={state === 'sending' ? null : change} />
        <button type="button" className="btn btn-big change-detail-btn" onClick={() => change('which')} disabled={state === 'sending'}>
          {t(lang, 'changeDetail')}
        </button>
      </section>

      {storyText(draft) && (
        <section className="preview-block">
          <h2>{t(lang, 'previewStory')}</h2>
          <p className="preview-story" lang={L}>{storyText(draft)}</p>
        </section>
      )}

      <section className="preview-block">
        <h2>{t(lang, 'previewSummary')}</h2>
        <div className="preview-summary" lang={L}>{preview.summary}</div>
      </section>

      <section className="preview-block">
        <h2>{t(lang, 'previewNotice')}</h2>
        <pre className="notice-text preview-notice" lang="en">{preview.notice}</pre>
      </section>

      {state === 'failed' && <p className="warning" role="alert">{t(lang, 'sendFailed')}</p>}
      <div className="send-actions">
        <button type="button" className="btn btn-primary btn-big send-review-btn" onClick={send} disabled={state === 'sending'} aria-busy={state === 'sending'}>
          {t(lang, 'sendForReview')}
        </button>
        <button type="button" className="btn btn-big" onClick={keep} disabled={state === 'sending'}>
          {t(lang, 'keepOnPhone')}
        </button>
      </div>
    </main>
  );
}
