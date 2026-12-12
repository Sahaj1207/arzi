// The footer's one-line voice status: where the voice goes now, in the citizen's language
// ("Voice: typing, nothing sent" / "Voice: Sarvam AI → Groq"). Pure, so it is unit-tested.
import { t } from '@arzi/shared';

const NAME = { sarvam: 'Sarvam AI', groq: 'Groq' };
const ENGINE = { ondevice: 'footOnDevice', arzi: 'footArzi', keyboard: 'footTyping', browser: 'googleSpeech' };

//   chain: server speech order with a key ('sarvam', 'groq'); consent: 'yes' | 'no';
//   engine: the interview's engine once picked (null before);
//   onDevice: this phone can recognise the language by itself; local: Arzi's speech service runs;
//   failed: the AI services failed this session; current: the one that heard the last answer.
export function voiceStatus(lang, { chain = [], consent = 'no', engine = null, onDevice = false, local = false, failed = false, current = null }) {
  const services = chain.slice(Math.max(0, chain.indexOf(current))); // a failed first service is left out
  const cloud = consent === 'yes' && !failed && services.length > 0 && (!engine || engine === 'server');
  const next = consent === 'yes' ? 'browser' : onDevice ? 'ondevice' : local ? 'arzi' : 'keyboard';
  const how = cloud ? services.map((s) => NAME[s] ?? s).join(' → ') : t(lang, ENGINE[engine] ?? ENGINE[next]);
  return t(lang, 'footVoice', { how });
}
