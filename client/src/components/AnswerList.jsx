// The notice's answers (7 deposit / 8 loan) as one compact list (label on the left, value on the right on
// wide screens; stacked on phones). The one being asked is marked.
// onChange(fieldId): every row gets a tap target, "Change a detail" (the preview page).
import { fieldsFor, displayFieldValue, t } from '@arzi/shared';

export default function AnswerList({ lang, fields, current, kind = 'deposit', title = true, onlyFilled = false, onChange = null }) {
  const rows = fieldsFor(kind).filter((f) => !onlyFilled || fields[f.id]);
  if (rows.length === 0) return null;
  return (
    <section className="answers" aria-label={t(lang, 'yourAnswers')}>
      {title && <h2>{t(lang, 'yourAnswers')}</h2>}
      <dl>
        {rows.map((f) => {
          const value = fields[f.id];
          return (
            <div key={f.id} className={`answer ${value ? 'is-filled' : ''} ${current === f.id ? 'is-current' : ''} ${onChange ? 'is-tappable' : ''}`}>
              <dt>{f.label[lang]}</dt>
              <dd className={`answer-${f.type}`} lang={lang}>
                {value ? displayFieldValue(f, value, lang) : '—'}
                {value?.same && <small> {t(lang, 'sameAsAbove')}</small>}
                {onChange && (
                  <button type="button" className="answer-edit" data-field={f.id} aria-label={`${t(lang, 'changeDetail')}: ${f.label[lang]}`} onClick={() => onChange(f.id)}>
                    <span aria-hidden="true">›</span>
                  </button>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
