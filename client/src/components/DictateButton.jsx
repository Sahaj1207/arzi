// "Dictate" for the advocate's text boxes: browser speech recognition (en-IN) that
// inserts what was said at the cursor of the given textarea, like typing would.
// Wispr Flow needs no special support: it types into whichever box has focus, and
// these are plain textareas whose onChange takes any inserted text.
import { useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Put `text` into the textarea at its cursor, through React's onChange (setter + input event).
function insertAtCursor(el, text) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? start;
  const before = el.value.slice(0, start);
  const spaced = (before && !/\s$/.test(before) ? ' ' : '') + text.trim();
  const next = before + spaced + el.value.slice(end);
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  setter.call(el, next);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  const caret = start + spaced.length;
  el.setSelectionRange(caret, caret);
}

export default function DictateButton({ target, label = 'Dictate' }) {
  const [on, setOn] = useState(false);
  const [error, setError] = useState('');
  const rec = useRef(null);

  useEffect(() => () => rec.current?.abort(), []);
  if (!Recognition) return null; // e.g. Firefox: typing or Wispr Flow still work

  const toggle = () => {
    if (on) return rec.current?.stop();
    const el = target.current;
    if (!el) return;
    el.focus();
    const r = new Recognition();
    r.lang = 'en-IN';
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        if (e.results[i].isFinal) insertAtCursor(el, e.results[i][0].transcript);
      }
    };
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'Microphone blocked.' : e.error === 'no-speech' ? '' : 'Dictation stopped.');
    r.onend = () => setOn(false);
    rec.current = r;
    setError('');
    setOn(true);
    r.start();
  };

  return (
    <span className="dictate">
      <button type="button" className={`dictate-btn ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={toggle}>
        <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
          <rect x="4" y="1" width="6" height="9" rx="3" fill="currentColor" />
          <path d="M1.5 7.5a5.5 5.5 0 0 0 11 0M7 13v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        {on ? 'Stop' : label}
      </button>
      {error && <span className="dictate-error">{error}</span>}
    </span>
  );
}
