// Shown after 2 failed voice attempts (or when voice cannot work at all).
// Big text box + Send. The answer goes through the same parser as speech.
// mode (Beta languages, which have no spoken-number or month parser yet):
//   'amount' → number keypad; 'date' | 'pending' | 'promise' → date picker
//   ('promise' also has "No date was fixed"). The picked value is sent as plain
//   English ("15 September 2026", "25000"), which every parser understands.
import { useEffect, useRef, useState } from 'react';
import { t, formatINR } from '@arzi/shared';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const isoToWords = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const todayIso = () => new Date().toISOString().slice(0, 10);

export default function KeyboardFallback({ lang, messageKey, onSubmit, error, mode = null }) {
  const [value, setValue] = useState('');
  const inputRef = useRef(null);
  const isDate = mode === 'date' || mode === 'pending' || mode === 'promise';

  useEffect(() => inputRef.current?.focus(), []);

  const submit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSubmit(isDate ? isoToWords(text) : text);
  };

  return (
    <form className={`keyboard ${mode ? `keyboard-${isDate ? 'date' : mode}` : ''}`} onSubmit={submit}>
      {messageKey && <p className="keyboard-help">{t(lang, messageKey)}</p>}
      <label className="sr-only" htmlFor="kb-answer">
        {t(lang, 'typeInstead')}
      </label>
      {mode === 'amount' ? (
        <>
          <input
            id="kb-answer"
            ref={inputRef}
            className="kb-amount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={value}
            placeholder="25000"
            onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 9))}
          />
          {value && <p className="kb-amount-preview" aria-live="polite">{formatINR(Number(value))}</p>}
        </>
      ) : isDate ? (
        <input id="kb-answer" ref={inputRef} className="kb-date" type="date" max={mode === 'promise' ? undefined : todayIso()} value={value} onChange={(e) => setValue(e.target.value)} />
      ) : (
        <textarea
          id="kb-answer"
          ref={inputRef}
          rows={2}
          value={value}
          placeholder={t(lang, 'typeInstead')}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
          }}
          lang={lang}
        />
      )}
      {error && (
        <p className="keyboard-error" role="alert">
          {error}
        </p>
      )}
      {/* Shown once there is something to send (no greyed-out button). */}
      {value.trim() && (
        <button type="submit" className="btn btn-primary">
          {t(lang, 'send')}
        </button>
      )}
      {mode === 'promise' && (
        <button type="button" className="btn" onClick={() => onSubmit('no date')}>
          {t(lang, 'noDateFixed')}
        </button>
      )}
    </form>
  );
}
