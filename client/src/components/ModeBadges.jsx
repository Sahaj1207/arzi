// One small status line for the footer: which speech service and mode are on,
// updated live if a paid service fails and the session falls back.
// Technical information for judges and testers, so it is always in English.
import { useEffect, useState } from 'react';
import { getAiConsent } from '../lib/prefs.js';
import { aiServiceFailed } from '../lib/ai.js';
import { lastSpeechService, currentEngine } from '../voice/speechProvider.js';
import { voiceStatus } from '../lib/voiceStatus.js';

export default function ModeBadges({ config }) {
  const [, refresh] = useState(0);
  const [picked, setPicked] = useState(false); // an interview has chosen its engine
  useEffect(() => {
    const bump = () => refresh((n) => n + 1);
    const onEngine = () => { setPicked(true); bump(); };
    window.addEventListener('arzi:speech-engine', onEngine);
    window.addEventListener('arzi:ai-fallback', bump);
    window.addEventListener('arzi:stt-provider', bump);
    window.addEventListener('arzi:ai-consent', bump);
    const timer = setInterval(bump, 3000);
    return () => {
      window.removeEventListener('arzi:speech-engine', onEngine);
      window.removeEventListener('arzi:ai-fallback', bump);
      window.removeEventListener('arzi:stt-provider', bump);
      window.removeEventListener('arzi:ai-consent', bump);
      clearInterval(timer);
    };
  }, []);
  if (!config) return null;

  const engine = currentEngine();
  const voice = voiceStatus({
    chain: config.speechChain ?? [],
    consent: getAiConsent(),
    engine: picked ? engine : null,
    failed: aiServiceFailed('stt'),
    current: lastSpeechService(),
    local: (config.localSpeech?.languages?.length ?? 0) > 0,
  });
  const chain = config.speechChain ?? [];
  const ticked = getAiConsent() === 'yes';
  const mode = config.mode === 'ai' ? (ticked ? 'AI' : 'demo (AI not chosen)') : chain.length ? 'demo drafting' : 'demo (no AI keys)';

  return (
    <p className="status-line" lang="en">
      <span className={`status-dot-small ${config.mode === 'ai' && ticked ? 'is-ai' : ''}`} aria-hidden="true" />
      Voice: {voice}. Mode: {mode}.
    </p>
  );
}
