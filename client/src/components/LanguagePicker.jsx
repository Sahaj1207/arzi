// "Which language would you like to continue in?" — first screen on the first visit
// (before the walkthrough and the Privacy & AI sheet) and the header's "Change language".
// Every language in its own script with the English name below, in two groups. The
// browser's language is highlighted as a suggestion; Arzi never picks for the user.
// Beta languages are chosen directly; they carry only a small "Beta" tag.
import { useMemo, useState } from 'react';
import { LANGUAGES, BETA_LANGUAGES, isBeta, t, textDir } from '@arzi/shared';
import Sheet from './Sheet.jsx';

const matches = (l, q) => {
  if (!q) return true;
  const s = q.trim().toLowerCase();
  return [l.label, l.englishLabel, l.code].some((x) => x.toLowerCase().includes(s));
};

export default function LanguagePicker({ current, suggested, onChoose, onClose }) {
  const [q, setQ] = useState('');
  // Titles: English, plus the current language (or, on the first visit, the suggested one).
  const other = current ?? suggested;
  const second = other && other !== 'en' ? other : null;
  const full = useMemo(() => LANGUAGES.filter((l) => matches(l, q)), [q]);
  const betas = useMemo(() => BETA_LANGUAGES.filter((l) => matches(l, q)), [q]);

  const row = (l) => (
    <li key={l.code}>
      <button
        type="button"
        className={`lang-row ${l.code === current ? 'is-current' : ''} ${l.code === suggested ? 'is-suggested' : ''}`}
        aria-pressed={l.code === current}
        onClick={() => onChoose(l.code)}
        translate="no"
      >
        <span className="lang-row-name notranslate" lang={l.code} dir={textDir(l.code)}>{l.label}</span>
        <span className="lang-row-en" lang="en">{l.englishLabel}</span>
        {isBeta(l.code) && <span className="lang-row-beta" lang="en">{t('en', 'langPickBeta')}</span>}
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
      {full.length + betas.length > 0 && (
        <ul className="lang-list">{[...full, ...betas].map(row)}</ul>
      )}
      {!full.length && !betas.length && <p className="sheet-note">{t('en', 'langPickNone')}</p>}
    </Sheet>
  );
}
