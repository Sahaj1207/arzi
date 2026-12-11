// The "Voice:" part of the footer status line (English, for judges and testers).
const NAME = { sarvam: 'Sarvam', groq: 'Groq' };
const ENGINE = { ondevice: 'on-device speech (this phone)', arzi: "Arzi's own speech (not stored)", keyboard: 'typing', browser: 'browser speech (Google)' };

// The "Voice:" part of the line, from what is really in use. Pure, so it is unit-tested.
//   chain: server speech order with a key ('sarvam', 'groq'); consent: 'yes' | 'no';
//   engine: the interview's engine once picked (null before); local: Arzi's speech service runs.
export function voiceStatus({ chain = [], consent = 'no', engine = null, failed = false, current = null, local = false }) {
  const names = chain.map((p) => NAME[p] ?? p);
  if (consent === 'yes') {
    if (engine && engine !== 'server' && engine !== 'browser') return `${ENGINE[engine] ?? engine}`;
    if (failed) return `browser speech (${names.join(' and ')} unavailable, switched automatically)`;
    if (current && current !== chain[0]) return `${NAME[current]} (backup; ${names[0]} unavailable), then browser`;
    return [...names, 'browser'].join(' → ');
  }
  const why = names.length ? ` (AI not chosen: Privacy & AI to use ${names.join(' and ')})` : '';
  if (engine) return `${ENGINE[engine] ?? engine}${why}`;
  return `${local ? "on-device speech, else Arzi's own speech, else typing" : 'on-device speech where the phone has it, else typing'}${why}`;
}
