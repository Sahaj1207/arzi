// Where the voice is going right now, on the interview screen:
// "Voice stays on this phone" / "Processed by Arzi, not stored" /
// "Sent to Sarvam AI / Groq (you turned this on)" / … Follows the speech engine as it changes.
import { useEffect, useState } from 'react';
import { t } from '@arzi/shared';
import { currentEngine, privacyChip, lastSpeechService, serverSpeechChain } from '../voice/speechProvider.js';

export default function PrivacyChip({ lang, engine: fixed }) {
  const [engine, setEngine] = useState(fixed ?? currentEngine());
  const [service, setService] = useState(lastSpeechService());
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    if (fixed) return undefined;
    const on = (e) => setEngine(e.detail.engine);
    const heard = (e) => setService(e.detail.provider);
    const slow = (e) => setWaking(Boolean(e.detail.slow));
    window.addEventListener('arzi:speech-slow', slow);
    window.addEventListener('arzi:speech-engine', on);
    window.addEventListener('arzi:stt-provider', heard);
    setEngine(currentEngine());
    return () => {
      window.removeEventListener('arzi:speech-engine', on);
      window.removeEventListener('arzi:stt-provider', heard);
      window.removeEventListener('arzi:speech-slow', slow);
    };
  }, [fixed]);
  const chip = privacyChip(engine, service, serverSpeechChain());
  if (!chip) return null;
  const outside = engine === 'server' || engine === 'browser';
  return (
    <p className={`privacy-chip ${outside ? 'is-outside' : ''}`} role="status" data-engine={engine}>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path fill="currentColor" d={outside ? 'M12 2 3 6v6c0 5 3.8 9.7 9 11 5.2-1.3 9-6 9-11V6l-9-4Zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z' : 'M12 1a5 5 0 0 0-5 5v4H5v13h14V10h-2V6a5 5 0 0 0-5-5Zm-3 9V6a3 3 0 0 1 6 0v4H9Z'} />
      </svg>
      {waking && engine === 'arzi' ? t(lang, 'wakingSpeech') : t(lang, chip.key, chip.vars)}
    </p>
  );
}
