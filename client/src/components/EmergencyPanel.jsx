// Lane 3: shown the moment violence, a threat or online fraud is mentioned.
// Drafting stops. Shows 112 (emergency), 1930 (cyber fraud) and 15100 (free legal aid),
// with the most relevant number first.
import { t } from '@arzi/shared';
import Helplines from './Helplines.jsx';

export default function EmergencyPanel({ lang, kind = 'emergency', onClose }) {
  const cyber = kind === 'cyber';
  return (
    <section className="emergency" role="alertdialog" aria-labelledby="emg-title" aria-describedby="emg-body">
      <h2 id="emg-title">{t(lang, cyber ? 'helplinesTitle' : 'emergencyTitle')}</h2>
      <p id="emg-body">{t(lang, cyber ? 'cyberStop' : 'emergency')}</p>
      <Helplines lang={lang} first={cyber ? '1930' : '112'} title={false} />
      <button type="button" className="btn btn-big" onClick={onClose}>
        {t(lang, 'startOver')}
      </button>
    </section>
  );
}
