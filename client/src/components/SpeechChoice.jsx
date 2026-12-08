// One-time choice when this phone has no private speech for the language (no on-device
// pack, no Arzi speech service, e.g. on the live link): "Private: type your answers" or
// "Voice with Sarvam AI" (or Google speech when the server has no Sarvam key).
// Never a silent fall to typing. Remembered on the device; changed under Privacy & AI.
import { t } from '@arzi/shared';
import Sheet from './Sheet.jsx';

export default function SpeechChoice({ lang, provider, onPrivate, onVoice, onClose }) {
  return (
    <Sheet labelledBy="speech-choice-title" onClose={onClose} className="sheet-choice">
      <h2 id="speech-choice-title" className="sheet-title">{t(lang, 'speechChoiceTitle')}</h2>
      <p className="sheet-body">{t(lang, 'speechChoiceBody')}</p>
      <div className="speech-choice">
        <button type="button" className="btn btn-primary" data-choice="private" data-autofocus onClick={onPrivate}>
          <span>{t(lang, 'speechChoicePrivate')}</span>
          <small>{t(lang, 'speechChoicePrivateSub')}</small>
        </button>
        {provider && (
          <button type="button" className="btn" onClick={onVoice}>
            <span>{t(lang, 'speechChoiceVoice', { provider })}</span>
            <small>{t(lang, 'speechChoiceVoiceSub', { provider })}</small>
          </button>
        )}
      </div>
    </Sheet>
  );
}
