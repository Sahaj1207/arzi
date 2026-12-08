// Gate 1 measurement (test only): accuracy and speed of the local indic-asr service.
//   node scripts/lab/asr-bench.mjs <clipDir>
// Makes test clips once with Sarvam text-to-speech (fixed test sentences only, no user
// data; needs SARVAM_API_KEY in .env), adds a noisy copy (white noise, 10 dB SNR), then
// sends each clip to http://127.0.0.1:8090 and prints WER/CER and timing.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/lab/asr-bench.mjs <clipDir>');
fs.mkdirSync(dir, { recursive: true });
const ASR = process.env.ASR_URL || 'http://127.0.0.1:8090';

export const SENTENCES = {
  hi: [
    'मेरा नाम सुनीता शर्मा है और मैं दिल्ली में रहती हूँ',
    'मकान मालिक ने मेरा बीस हज़ार रुपये का डिपॉज़िट वापस नहीं किया',
    'मैंने पिछले साल मार्च के महीने में घर खाली कर दिया था',
    'मेरा पता गली नंबर चार शास्त्री नगर नई दिल्ली है',
    'उसने कहा था कि वह दो हफ्ते में मेरे पैसे लौटा देगा',
  ],
  kn: [
    'ನನ್ನ ಹೆಸರು ರಮೇಶ್ ಗೌಡ ಮತ್ತು ನಾನು ಬೆಂಗಳೂರಿನಲ್ಲಿ ವಾಸಿಸುತ್ತೇನೆ',
    'ಮನೆ ಮಾಲೀಕರು ನನ್ನ ಇಪ್ಪತ್ತು ಸಾವಿರ ರೂಪಾಯಿ ಮುಂಗಡ ಹಣವನ್ನು ವಾಪಸ್ ಕೊಟ್ಟಿಲ್ಲ',
    'ನಾನು ಕಳೆದ ವರ್ಷ ಮಾರ್ಚ್ ತಿಂಗಳಲ್ಲಿ ಮನೆ ಖಾಲಿ ಮಾಡಿದೆ',
    'ನನ್ನ ವಿಳಾಸ ನಾಲ್ಕನೇ ಅಡ್ಡ ರಸ್ತೆ ಜಯನಗರ ಬೆಂಗಳೂರು',
    'ಅವರು ಎರಡು ವಾರದಲ್ಲಿ ಹಣ ಕೊಡುತ್ತೇನೆ ಎಂದು ಹೇಳಿದ್ದರು',
  ],
  ta: [
    'என் பெயர் லட்சுமி நான் சென்னையில் வசிக்கிறேன்',
    'வீட்டு உரிமையாளர் என் இருபதாயிரம் ரூபாய் முன்பணத்தை திருப்பித் தரவில்லை',
    'நான் கடந்த ஆண்டு மார்ச் மாதத்தில் வீட்டை காலி செய்தேன்',
    'என் முகவரி நான்காவது தெரு அண்ணா நகர் சென்னை',
    'இரண்டு வாரத்தில் பணம் தருவதாக அவர் சொன்னார்',
  ],
  en: [
    'My name is Rahul Verma and I live in Pune',
    'My landlord has not returned my security deposit of twenty thousand rupees',
    'I moved out of the flat in March last year',
    'My address is flat seven Green Park Society Baner Pune',
    'He promised that he would return the money in two weeks',
  ],
};

function key() {
  const line = fs.readFileSync('.env', 'utf8').split(/\r?\n/).find((l) => l.startsWith('SARVAM_API_KEY='));
  return line?.split('=').slice(1).join('=').replace(/["']/g, '').trim();
}

async function tts(text, lang) {
  const r = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: { 'api-subscription-key': key(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language_code: `${lang}-IN`, model: 'bulbul:v3', speaker: 'priya', pace: 1, speech_sample_rate: 16000, output_audio_codec: 'wav' }),
  });
  if (!r.ok) throw new Error(`tts ${lang}: ${r.status} ${await r.text()}`);
  return Buffer.from((await r.json()).audios[0], 'base64');
}

// 16-bit PCM WAV: add white noise at the given SNR (dB). Seeded so runs repeat.
function addNoise(wav, snrDb = 10) {
  const out = Buffer.from(wav);
  const off = wav.indexOf('data') + 8;
  const n = (wav.length - off) >> 1;
  let p = 0;
  for (let i = 0; i < n; i++) p += wav.readInt16LE(off + 2 * i) ** 2;
  const sigma = Math.sqrt(p / n / 10 ** (snrDb / 10));
  let seed = 42;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < n; i++) {
    const g = Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const v = Math.max(-32768, Math.min(32767, Math.round(wav.readInt16LE(off + 2 * i) + g * sigma)));
    out.writeInt16LE(v, off + 2 * i);
  }
  return out;
}

const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[।॥.,!?;:"'()\-]/g, ' ').replace(/\s+/g, ' ').trim();
function dist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const wer = (ref, hyp) => dist(norm(ref).split(' '), norm(hyp).split(' ').filter(Boolean)) / norm(ref).split(' ').length;
const cer = (ref, hyp) => dist([...norm(ref).replace(/ /g, '')], [...norm(hyp).replace(/ /g, '')]) / norm(ref).replace(/ /g, '').length;

// English is not in IndicConformer (22 Indic languages only), so it is not sent.
const langs = (process.env.LANGS || 'hi,kn,ta').split(',');
const rows = [];
for (const lang of langs) {
  for (const [i, ref] of SENTENCES[lang].entries()) {
    const clean = path.join(dir, `${lang}-${i + 1}.wav`);
    if (!fs.existsSync(clean)) fs.writeFileSync(clean, await tts(ref, lang));
    const noisy = path.join(dir, `${lang}-${i + 1}-noisy.wav`);
    if (!fs.existsSync(noisy)) fs.writeFileSync(noisy, addNoise(fs.readFileSync(clean)));
    for (const [cond, file] of [['clean', clean], ['noisy', noisy]]) {
      const t = Date.now();
      const r = await fetch(`${ASR}/transcribe?lang=${lang}`, { method: 'POST', body: fs.readFileSync(file) }).then((x) => x.json());
      rows.push({ lang, i: i + 1, cond, ref, hyp: r.text, wer: wer(ref, r.text ?? ''), cer: cer(ref, r.text ?? ''), ms: r.ms, wallMs: Date.now() - t, secs: r.audioSeconds });
    }
  }
}
const health = await fetch(`${ASR}/health`).then((x) => x.json());
fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify({ rows, health }, null, 1));
for (const r of rows) console.log(`${r.lang}${r.i} ${r.cond.padEnd(5)} WER ${(r.wer * 100).toFixed(0).padStart(3)}% CER ${(r.cer * 100).toFixed(0).padStart(3)}%  ${r.secs}s audio  ${r.ms} ms  | ${r.hyp}`);
console.log('\nlang  cond   WER   CER   avg audio  avg decode  per 5 s');
for (const lang of langs)
  for (const cond of ['clean', 'noisy']) {
    const g = rows.filter((r) => r.lang === lang && r.cond === cond);
    const avg = (f) => g.reduce((s, r) => s + f(r), 0) / g.length;
    console.log(`${lang.padEnd(5)} ${cond.padEnd(5)} ${(avg((r) => r.wer) * 100).toFixed(0).padStart(4)}% ${(avg((r) => r.cer) * 100).toFixed(0).padStart(4)}%  ${avg((r) => r.secs).toFixed(1)} s     ${avg((r) => r.ms).toFixed(0)} ms     ${((avg((r) => r.ms) / avg((r) => r.secs)) * 5).toFixed(0)} ms`);
  }
console.log('\nservice RSS:', health.rssMb, 'MB; loaded:', health.loaded.join(','));
