// The three helplines Arzi points people to. Tap to call (tel: links).
//   112   — police, ambulance, any emergency
//   1930  — national cyber crime helpline (online / UPI fraud)
//   15100 — NALSA, free legal aid
// `first` puts the most relevant number at the top.
import { t } from '@arzi/shared';

const LINES = [
  { n: '112', key: 'help112', tone: 'red' },
  { n: '1930', key: 'help1930', tone: 'red' },
  { n: '15100', key: 'help15100', tone: 'accent' },
];

export default function Helplines({ lang, first = '112', only = null, title = true }) {
  const lines = LINES.filter((l) => !only || only.includes(l.n)).sort((a, b) => (a.n === first ? -1 : b.n === first ? 1 : 0));
  return (
    <section className="helplines" aria-label={t(lang, 'helplinesTitle')}>
      {title && <h2>{t(lang, 'helplinesTitle')}</h2>}
      <ul>
        {lines.map((l) => (
          <li key={l.n}>
            <a className={`helpline helpline-${l.tone}`} href={`tel:${l.n}`} aria-label={`${t(lang, 'callNow', { n: l.n })}: ${t(lang, l.key)}`}>
              <span className="helpline-number" translate="no">
                {l.n}
              </span>
              <span className="helpline-label">{t(lang, l.key)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
