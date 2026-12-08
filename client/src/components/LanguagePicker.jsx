// "Which language would you like to continue in?" — first screen on the first visit
// (before the walkthrough and the Privacy & AI sheet) and the header's "Change language".
// Every language in its own script with the English name below, in two groups. The
// browser's language is highlighted as a suggestion; Arzi never picks for the user.
// Choosing a Beta language shows the Beta note (in that language and English) first.
import { useMemo, useState } from 'react';
import { LANGUAGES, BETA_LANGUAGES, isBeta, t, textDir, interviewLanguage } from '@arzi/shared';
import Sheet from './Sheet.jsx';

const matches = (l, q) => {
  if (!q) return true;
  const s = q.trim().toLowerCase();
  return [l.label, l.englishLabel, l.code].some((x) => x.toLowerCase().includes(s));
};

export default function LanguagePicker({ current, suggested, onChoose, onClose }) {
  const [q, setQ] = useState('');
  const [beta, setBeta] = useState(null); // a Beta language waiting for "Continue"
  // Titles: English, plus the current language (or, on the first visit, the suggested one).
  const other = current ?? suggested;
  const second = other && other !== 'en' ? other : null;
  const full = useMemo(() => LANGUAGES.filter((l) => matches(l, q)), [q]);
  const betas = useMemo(() => BETA_LANGUAGES.filter((l) => matches(l, q)), [q]);

  const pick = (code) => (isBeta(code) ? setBeta(code) : onChoose(code));

  if (beta) {
    const l = BETA_LANGUAGES.find((x) => x.code === beta);
    return (
      <Sheet labelledBy="lang-beta-title" onClose={() => setBeta(null)} className="sheet-lang">
        <h2 id="lang-beta-title" className="sheet-title" lang={l.code} dir={l.dir}>{l.label}</h2>
        <p className="beta-note" lang={l.code} dir={l.dir}>{t(l.code, 'betaNote')}</p>
        <p className="beta-note beta-note-en" lang="en">{t('en', 'betaNote')}</p>
        {interviewLanguage(l.code) === 'en' && (
          <p className="beta-note"><strong lang={l.code} dir={l.dir}>{t(l.code, 'betaQuestionsEnglish')}</strong> <span lang="en">({t('en', 'betaQuestionsEnglish')})</span></p>
        )}
        <div className="sheet-actions">
          <button type="button" className="btn btn-primary" data-autofocus onClick={() => onChoose(beta)}>
            <span lang={l.code} dir={l.dir}>{t(l.code, 'walkNext')}</span>
            {t(l.code, 'walkNext') !== t('en', 'walkNext') && <span lang="en"> · {t('en', 'walkNext')}</span>}
          </button>
          <button type="button" className="btn-link" onClick={() => setBeta(null)}>
            ‹ <span lang={l.code} dir={l.dir}>{t(l.code, 'back')}</span>
          </button>
        </div>
      </Sheet>
    );
  }

  const row = (l) => (
    <li key={l.code}>
      <button
        type="button"
        className={`lang-row ${l.code === current ? 'is-current' : ''} ${l.code === suggested ? 'is-suggested' : ''}`}
        aria-pressed={l.code === current}
        onClick={() => pick(l.code)}
        translate="no"
      >
        <span className="lang-row-name notranslate" lang={l.code} dir={textDir(l.code)}>{l.label}</span>
        <span className="lang-row-en" lang="en">{l.englishLabel}</span>
        {l.code === suggested && <span className="lang-row-tag">{t('en', 'langPickSuggested')}</span>}
      </button>
    </li>
  );

  return (
    <Sheet labelledBy="lang-title" onClose={onClose} className="sheet-lang">
      <h2 id="lang-title" className="sheet-title" lang="en">{t('en', 'langPickTitle')}</h2>
      {second && t(second, 'langPickTitle') !== t('en', 'langPickTitle') && (
        <p className="lang-title-2" lang={second} dir={textDir(second)}>{t(second, 'langPickTitle')}</p>
      )}
      <input
        type="search"
        className="lang-search"
        placeholder={`${t('en', 'langPickSearch')}${second ? ` · ${t(second, 'langPickSearch')}` : ''}`}
        aria-label={t('en', 'langPickSearch')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {full.length > 0 && (
        <section aria-labelledby="lang-full">
          <h3 id="lang-full" className="lang-group">{t('en', 'langPickFull')}</h3>
          <ul className="lang-list">{full.map(row)}</ul>
        </section>
      )}
      {betas.length > 0 && (
        <section aria-labelledby="lang-beta">
          <h3 id="lang-beta" className="lang-group">{t('en', 'langPickBeta')}</h3>
          <ul className="lang-list">{betas.map(row)}</ul>
        </section>
      )}
      {!full.length && !betas.length && <p className="sheet-note">{t('en', 'langPickNone')}</p>}
    </Sheet>
  );
}
