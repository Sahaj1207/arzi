// Lane 2 result: a problem that needs a lawyer. Nothing was drafted. Shows the case
// summary (citizen's language, and English for the advocate), what happens next,
// the documents to bring, and the free legal aid helpline 15100.
import { t } from '@arzi/shared';
import LegalAidCard from './LegalAidCard.jsx';
import Helplines from './Helplines.jsx';

function Section({ title, items, lang }) {
  if (!items?.length) return null;
  return (
    <div className="consult-section">
      <h3>{t(lang, title)}</h3>
      <ul>
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

function Summary({ side, lang, contentLang }) {
  return (
    <div className="consult-summary" lang={contentLang}>
      <Section title="consultFacts" items={side.facts} lang={lang} />
      <Section title="consultDates" items={side.dates} lang={lang} />
      <Section title="consultAmounts" items={side.amounts} lang={lang} />
      <Section title="consultPeople" items={side.people} lang={lang} />
      <Section title="consultDocs" items={side.documents} lang={lang} />
    </div>
  );
}

// status: 'saving' | 'saved' | 'notsaved' | 'failed'
export default function ConsultationView({ lang, category = 'other', status, summary, onRetry }) {
  return (
    <section className="consult" aria-live="polite">
      <p className="consult-kicker">{t(lang, `cat_${category}`)}</p>
      <h2 className="consult-title">{t(lang, 'consultTitle')}</h2>
      {status === 'saving' && <p className="muted">{t(lang, 'consultMaking')}</p>}
      {status === 'failed' && (
        <div className="save-failed" role="alert">
          <p className="warning">{t(lang, 'saveFailed')}</p>
          <button type="button" className="btn btn-primary btn-big" onClick={onRetry}>
            {t(lang, 'retry')}
          </button>
        </div>
      )}
      {status === 'notsaved' && <p className="muted">{t(lang, 'consultNotSavedNote')}</p>}

      {status === 'saved' && summary && (
        <>
          <p className="consult-note">{t(lang, 'consultSavedNote')}</p>
          <div className="card">
            <h3 className="card-title">{t(lang, 'consultYours')}</h3>
            <Summary side={summary.local} lang={lang} contentLang={lang} />
          </div>
          {lang !== 'en' && (
            <details className="card consult-english">
              <summary>{t(lang, 'consultEnglish')}</summary>
              <Summary side={summary.en} lang={lang} contentLang="en" />
            </details>
          )}
        </>
      )}

      <div className="card">
        <h3 className="card-title">{t(lang, 'consultWhatNext')}</h3>
        <ol className="consult-next">
          {status === 'saved' && <li>{t(lang, 'consultNext1')}</li>}
          {status === 'saved' && <li>{t(lang, 'consultNext2')}</li>}
          <li>{t(lang, 'consultNext3')}</li>
        </ol>
      </div>
      <LegalAidCard lang={lang} />
      <Helplines lang={lang} first="15100" only={['15100']} title={false} />
    </section>
  );
}
