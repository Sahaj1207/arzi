// One short status line in the footer: where the voice goes now, in the chosen language.
// Updated live if a paid service fails and the session falls back.
import { useEffect, useState } from 'react';
import { interviewLanguage, textDir } from '@arzi/shared';
import { getAiConsent } from '../lib/prefs.js';
import { aiServiceFailed } from '../lib/ai.js';
import { lastSpeechService, currentEngine, onDeviceStatus } from '../voice/speechProvider.js';
import { hasSpeechRecognition } from '../voice/support.js';
import { voiceStatus } from '../lib/voiceStatus.js';

export default function ModeBadges({ config, lang }) {
  const [, refresh] = useState(0);
  const [picked, setPicked] = useState(false); // an interview has chosen its engine
  const [onDevice, setOnDevice] = useState(false);
  useEffect(() => {
    const bump = () => refresh((n) => n + 1);
    const onEngine = () => { setPicked(true); bump(); };
    const onChoice = () => { setPicked(false); bump(); }; // the next interview picks again
    window.addEventListener('arzi:speech-engine', onEngine);
    window.addEventListener('arzi:ai-fallback', bump);
    window.addEventListener('arzi:stt-provider', bump);
    window.addEventListener('arzi:ai-consent', onChoice);
    const timer = setInterval(bump, 3000);
    return () => {
      window.removeEventListener('arzi:speech-engine', onEngine);
      window.removeEventListener('arzi:ai-fallback', bump);
      window.removeEventListener('arzi:stt-provider', bump);
      window.removeEventListener('arzi:ai-consent', onChoice);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    let live = true;
    setPicked(false);
    if (hasSpeechRecognition()) onDeviceStatus(interviewLanguage(lang)).then((s) => live && setOnDevice(s === 'available'));
    return () => {
      live = false;
    };
  }, [lang]);
  if (!config) return null;

  const line = voiceStatus(lang, {
    chain: config.speechChain ?? [],
    consent: getAiConsent(),
    engine: picked ? currentEngine() : null,
    onDevice,
    local: (config.localSpeech?.languages ?? []).includes(interviewLanguage(lang)),
    failed: aiServiceFailed('stt'),
    current: lastSpeechService(),
  });
  return (
    <p className="status-line" lang={lang} dir={textDir(lang)}>
      <span className={`status-dot-small ${getAiConsent() === 'yes' ? 'is-ai' : ''}`} aria-hidden="true" />
      {line}
    </p>
  );
}
