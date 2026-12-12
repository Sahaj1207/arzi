// First visit: a 3-screen walkthrough (Skip / Next), then the one-time
// "Before you start" consent sheet (only when the server has AI keys).
// Both can be opened again from the footer ("How it works", "Privacy & AI").
// Also: the short "Arzi needs your microphone" note shown before the browser's
// own permission prompt.
import { useState } from 'react';
import { t } from '@arzi/shared';
import Sheet from './Sheet.jsx';

const STEPS = [
  { title: 'walk1Title', body: 'walk1Body', icon: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z' },
  { title: 'walk2Title', body: 'walk2Body', icon: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z' },
  { title: 'walk3Title', body: 'walk3Body', icon: 'M3 10v4h4l5 5V5L7 10H3Zm13.5 2A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4Z' },
];

export function Walkthrough({ lang, onDone }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <Sheet labelledBy="walk-title" onClose={onDone} className="sheet-walk">
      <div className="walk-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="30" height="30">
          <path fill="currentColor" d={step.icon} />
        </svg>
      </div>
      <p className="walk-count" aria-hidden="true">
        {i + 1} / {STEPS.length}
      </p>
      <h2 id="walk-title" className="sheet-title">
        {t(lang, step.title)}
      </h2>
      <p className="sheet-body">{t(lang, step.body)}</p>
      <div className="walk-dots" aria-hidden="true">
        {STEPS.map((_, k) => (
          <span key={k} className={k === i ? 'on' : ''} />
        ))}
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary btn-big" data-autofocus onClick={() => (last ? onDone() : setI(i + 1))}>
          {t(lang, last ? 'walkDone' : 'walkNext')}
        </button>
        {!last && (
          <button type="button" className="btn btn-link" onClick={onDone}>
            {t(lang, 'walkSkip')}
          </button>
        )}
      </div>
    </Sheet>
  );
}

// "Sarvam AI and Groq", "A, B and C"
export const joinNames = (names, and) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}`;

// With Arzi's own speech service (docker compose --profile local): "Privacy & AI" is
// the "Better accuracy" switch. Off by default: speech stays on the
// phone (or is processed by Arzi and not stored) and nothing goes to Sarvam, Groq or
// Google. Turning it on names every outside service that will hear the person.
export function ConsentSheet({ lang, providers, current, onChoose, onClose }) {
  const on = current === 'yes';
  return (
    <Sheet labelledBy="consent-title" onClose={onClose} className="sheet-consent">
      <h2 id="consent-title" className="sheet-title">
        {t(lang, 'betterTitle')}
      </h2>
      <p className="sheet-status" role="status"><strong>{t(lang, on ? 'betterIsOn' : 'betterIsOff')}</strong></p>
      <p className="sheet-note">{t(lang, 'betterOff')}</p>
      {providers.length > 0 && (
        <p className="sheet-body">{t(lang, providers.includes('Sarvam AI') ? 'betterBody' : 'betterBodySpeech', { providers: joinNames(providers, t(lang, 'and')) })}</p>
      )}
      <p className="sheet-note">{t(lang, 'consentSheetDpdp')}</p>
      <div className="sheet-actions">
        {providers.length > 0 &&
          (on ? (
            <button type="button" className="btn btn-big" data-autofocus onClick={() => onChoose(false)}>
              {t(lang, 'betterTurnOff')}
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-big" onClick={() => onChoose(true)}>
              {t(lang, 'betterOn')}
            </button>
          ))}
        <button type="button" className="btn btn-link" data-autofocus={on ? undefined : ''} onClick={onClose}>
          {t(lang, on || !providers.length ? 'back' : 'betterKeepOff')}
        </button>
      </div>
    </Sheet>
  );
}

// No Arzi speech service (e.g. the live link): the one-time "Before you start" sheet
// on the first visit, naming the outside services. "Accept & continue" = Sarvam → Groq →
// browser speech; "Use without AI" = typing, or Chrome on-device speech where it has
// the language. Opened again from "Privacy & AI" (then it can be closed).
export function BeforeYouStart({ lang, providers, current, required, onChoose, onClose }) {
  return (
    <Sheet labelledBy="consent-title" onClose={required ? undefined : onClose} className="sheet-consent">
      <h2 id="consent-title" className="sheet-title">
        {t(lang, 'consentSheetTitle')}
      </h2>
      <p className="sheet-body">{t(lang, 'consentSheetBody', { providers: joinNames(providers, t(lang, 'and')) })}</p>
      {/* The DPDP line lives in "Privacy & AI" (this sheet opened from the footer). */}
      {!required && <p className="sheet-note">{t(lang, 'consentSheetDpdp')}</p>}
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary btn-big" data-consent="accept" data-autofocus={current !== 'no' ? '' : undefined} onClick={() => onChoose(true)}>
          {t(lang, 'consentAccept')}
          {current === 'yes' && ' ✓'}
        </button>
        <button type="button" className="btn btn-big" data-consent="decline" data-autofocus={current === 'no' ? '' : undefined} onClick={() => onChoose(false)}>
          {t(lang, 'consentDecline')}
          {current === 'no' && ' ✓'}
        </button>
      </div>
    </Sheet>
  );
}

export function MicNote({ lang, onOk, onClose }) {
  return (
    <Sheet labelledBy="mic-title" onClose={onClose} className="sheet-mic">
      <div className="walk-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="30" height="30">
          <path fill="currentColor" d={STEPS[0].icon} />
        </svg>
      </div>
      <h2 id="mic-title" className="sheet-title">
        {t(lang, 'micNoteTitle')}
      </h2>
      <p className="sheet-body">{t(lang, 'micNoteBody')}</p>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary btn-big" data-autofocus onClick={onOk}>
          {t(lang, 'micNoteOk')}
        </button>
      </div>
    </Sheet>
  );
}
