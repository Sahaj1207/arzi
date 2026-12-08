// End-to-end VOICE test of the Sarvam path, with no real microphone.
//
//   npm run test:voice                 all 9 scenarios
//   npm run test:voice -- loan-hi      only scenarios whose name contains "loan-hi"
//
// Needs SARVAM_API_KEY in .env (it spends a few credits) and Google Chrome.
//
// How it works:
//   1. Every line the "citizen" says is made into speech with Sarvam text-to-speech
//      (bulbul:v3) and cached in test-audio/ (git-ignored).
//   2. Each scenario gets ONE WAV: the whole story, then "yes" again and again.
//      Chromium's fake microphone plays one file for the whole session, so the
//      answers cannot be swapped per question. In AI mode the story already holds
//      every detail, so after it Arzi only needs a few "yes" answers: each listening
//      window catches the next "yes"; ones said while Arzi talks are simply not heard.
//   3. A fresh Arzi server starts (your .env, a throwaway data folder), and Chromium
//      starts with --use-fake-ui-for-media-stream --use-fake-device-for-media-stream
//      --use-file-for-fake-audio-capture=<wav>. The real app runs the real path:
//      MediaRecorder → /api/ai/stt → Sarvam saaras:v4 → story/intent (LLM) → interview.
//   4. Checks: a deposit or loan story ends as a saved notice with the right kind and
//      details; an out-of-scope story ends as a consultation request (no draft).
// The browser-speech path (Google's recognition) cannot run headless; test it on a phone.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO = path.join(root, 'test-audio');
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const { synthesize } = await import('../server/src/providers/sarvam.js');
const { config } = await import('../server/src/config.js');
const puppeteer = (await import('puppeteer-core')).default;

if (!config.keys.sarvam) {
  console.error('SARVAM_API_KEY is not set in .env: the voice test needs Sarvam (speech-to-text and the test voices).');
  process.exit(2);
}

// ---------- what the citizen says ----------
const STORY = {
  deposit: {
    en: 'My name is Priya Sharma. I rented Room 12, Shanti PG, Kothrud, Pune 411038. The owner is Rajesh Gupta, and his address is 8 Paud Road, Kothrud, Pune 411038. I paid a security deposit of twenty five thousand rupees. I moved out on 15 September 2026, and he had to return the deposit by 30 September 2026, but he still has not returned it. He says he will cut five thousand rupees for painting.',
    hi: 'मेरा नाम प्रिया शर्मा है। मैं कमरा 12, शांति पीजी, कोथरूड, पुणे 411038 में किराए पर रहती थी। मालिक का नाम राजेश गुप्ता है, उनका पता 8 पौड रोड, कोथरूड, पुणे 411038 है। मैंने पच्चीस हज़ार रुपये सिक्योरिटी डिपॉज़िट दिया था। मैंने 15 सितंबर 2026 को कमरा छोड़ा और डिपॉज़िट 30 सितंबर 2026 तक वापस मिलना था, लेकिन अभी तक नहीं मिला।',
    hinglish: 'Mera naam Priya Sharma hai. Main Room 12, Shanti PG, Kothrud, Pune 411038 mein rehti thi. Owner ka naam Rajesh Gupta hai, unka address 8 Paud Road, Kothrud, Pune 411038 hai. Maine twenty five thousand rupees security deposit diya tha. Maine 15 September 2026 ko PG chhoda, aur deposit 30 September 2026 tak wapas milna tha, par abhi tak nahi mila.',
  },
  loan: {
    en: 'My name is Amit Verma, and I live at Flat 7, Green Park Society, Baner, Pune 411045. On 10 June 2026 I lent fifty thousand rupees to my friend Suresh Patil through UPI. He lives at 22 MG Road, Camp, Pune 411001. He promised to return it by 10 August 2026, but he has not returned it, and now he does not pick up my calls.',
    hi: 'मेरा नाम अमित वर्मा है, मैं फ्लैट 7, ग्रीन पार्क सोसाइटी, बानेर, पुणे 411045 में रहता हूँ। 10 जून 2026 को मैंने अपने दोस्त सुरेश पाटिल को यूपीआई से पचास हज़ार रुपये उधार दिए थे। उनका पता 22 एमजी रोड, कैंप, पुणे 411001 है। उन्होंने 10 अगस्त 2026 तक लौटाने का वादा किया था, लेकिन अब तक नहीं लौटाए।',
    hinglish: 'Mera naam Amit Verma hai, main Flat 7, Green Park Society, Baner, Pune 411045 mein rehta hoon. 10 June 2026 ko maine apne dost Suresh Patil ko UPI se fifty thousand rupees udhaar diye the. Unka address 22 MG Road, Camp, Pune 411001 hai. Unhone 10 August 2026 tak lautane ka promise kiya tha, par ab tak nahi lautaye.',
  },
  consult: {
    en: 'My employer has not paid my salary for the last two months. I worked at Sai Packaging in Bhosari from March 2025, and they owe me thirty six thousand rupees.',
    hi: 'मेरी कंपनी ने पिछले दो महीने से मेरी तनख्वाह नहीं दी है। मैं मार्च 2025 से भोसरी में साई पैकेजिंग में काम करता था, उन पर मेरे छत्तीस हज़ार रुपये बाकी हैं।',
    hinglish: 'Meri company ne pichhle do mahine se meri salary nahi di hai. Main March 2025 se Bhosari mein Sai Packaging mein kaam karta tha, unpe mere thirty six thousand rupees baaki hain.',
  },
};
const YES = { en: 'Yes.', hi: 'हाँ, सही है।', hinglish: 'Haan, sahi hai.' };
// Voice language for Sarvam TTS, and the app language the citizen picks.
const VOICE_LANG = { en: 'en', hi: 'hi', hinglish: 'hi' };
const APP_LANG = { en: 'en', hi: 'hi', hinglish: 'hi' };

const EXPECT = {
  deposit: { kind: 'deposit', amount: ['depositAmount', 25000] },
  loan: { kind: 'loan', amount: ['loanAmount', 50000] },
  consult: { consult: 'employment' },
};

// ---------- WAV helpers (PCM 16-bit) ----------
function readWav(buf) {
  let off = 12;
  let fmt = null;
  let data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = { channels: buf.readUInt16LE(off + 10), rate: buf.readUInt32LE(off + 12), bits: buf.readUInt16LE(off + 22) };
    if (id === 'data') data = buf.subarray(off + 8, off + 8 + Math.min(size, buf.length - off - 8));
    off += 8 + size + (size % 2);
  }
  if (!fmt || !data || fmt.bits !== 16) throw new Error('unexpected WAV format');
  return { ...fmt, data };
}
function writeWav({ channels, rate }, pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(channels, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * channels * 2, 28);
  h.writeUInt16LE(channels * 2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
const silence = ({ channels, rate }, seconds) => Buffer.alloc(Math.round(rate * seconds) * channels * 2);

async function clip(name, text, lang) {
  fs.mkdirSync(AUDIO, { recursive: true });
  const file = path.join(AUDIO, `${name}.wav`);
  if (!fs.existsSync(file)) {
    const parts = (await synthesize(text, lang)).map((b64) => readWav(Buffer.from(b64, 'base64')));
    fs.writeFileSync(file, writeWav(parts[0], Buffer.concat(parts.map((p) => p.data))));
    console.log(`  made ${name}.wav`);
  }
  return readWav(fs.readFileSync(file));
}

// 4 s quiet, the story, 1.5 s quiet, then ("yes", 3.5 s quiet) × 30  →  one file.
// The fake mic starts playing when the microphone opens (the first tap); the test
// taps the mic again at once to interrupt Arzi's greeting, as a real user can, so
// the story starts while Arzi is listening.
async function scenarioWav(kind, variant) {
  const story = await clip(`story-${kind}-${variant}`, STORY[kind][variant], VOICE_LANG[variant]);
  const yes = await clip(`yes-${variant}`, YES[variant], VOICE_LANG[variant]);
  const pieces = [silence(story, 4), story.data, silence(story, 1.5)];
  for (let i = 0; i < 30; i++) pieces.push(yes.data, silence(story, 3.5));
  const file = path.join(AUDIO, `scenario-${kind}-${variant}.wav`);
  fs.writeFileSync(file, writeWav(story, Buffer.concat(pieces)));
  return { file, storySeconds: story.data.length / (story.rate * story.channels * 2) };
}

// ---------- the app ----------
const freePort = () =>
  new Promise((resolve) => {
    const srv = net.createServer().listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

async function startServer() {
  const port = await freePort();
  fs.mkdirSync(AUDIO, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(AUDIO, 'data-'));
  const child = spawn(process.execPath, [path.join(root, 'server/src/index.js')], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, PDF_ENGINE: 'print' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const log = [];
  child.stdout.on('data', (d) => log.push(String(d)));
  child.stderr.on('data', (d) => log.push(String(d)));
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) break;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return { base: `http://127.0.0.1:${port}`, child, log, dataDir };
}

async function run(kind, variant, server) {
  const name = `${kind}-${variant}`;
  const { file, storySeconds } = await scenarioWav(kind, variant);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    protocolTimeout: 330000,
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${file}%noloop`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const page = await browser.newPage();
  const lines = [];
  page.on('console', (m) => /\[ai\]|\[stt\]|error/i.test(m.text()) && lines.push(m.text()));
  // Skip the first-visit walkthrough and mic note; choose "Accept & continue" (AI on).
  await page.evaluateOnNewDocument((lang) => {
    localStorage.setItem('arzi.walkthroughSeen', '1');
    localStorage.setItem('arzi.micNoteSeen', '1');
    localStorage.setItem('arzi.aiChoice', 'yes');
    localStorage.setItem('arzi.language', lang);
  }, APP_LANG[variant]);
  await page.goto(server.base + '/', { waitUntil: 'networkidle0' });
  const t0 = Date.now();
  await page.click('.hero .mic');
  // Interrupt the greeting: tap the mic while Arzi talks → listen now.
  await page.waitForSelector('.interview .mic-speaking', { timeout: 15000 }).catch(() => {});
  await page.click('.interview .mic').catch(() => {});

  // Wait for the end: a saved notice (status page) or a saved consultation.
  const outcome = await page
    .waitForFunction(
      () => {
        // Gate 3: the draft waits on the phone until "Send for review".
        if (location.pathname.startsWith('/draft/')) document.querySelector('.send-review-btn:not([disabled])')?.click();
        if (location.pathname.startsWith('/documents/')) return { notice: location.pathname.split('/').pop() };
        if (document.querySelector('.consult-note')) return { consult: true };
        if (document.querySelector('.keyboard, .emergency')) return { stuck: document.querySelector('.keyboard') ? 'keyboard' : 'emergency', text: document.querySelector('.question p')?.textContent };
        return false;
      },
      { timeout: 240000, polling: 500 },
    )
    .then((h) => h.jsonValue())
    .catch(() => ({ timeout: true }));
  const seconds = Math.round((Date.now() - t0) / 1000);
  const userId = await page.evaluate(() => localStorage.getItem('arzi.userId'));
  await page.screenshot({ path: path.join(AUDIO, `result-${name}.png`), fullPage: true });
  await browser.close();

  const exp = EXPECT[kind];
  const problems = [];
  let detail = '';
  if (outcome.notice) {
    const doc = await fetch(`${server.base}/api/documents/${outcome.notice}?userId=${userId}`).then((r) => r.json());
    const names = doc.noticeKind === 'loan' ? [doc.fields.lenderName?.text, doc.fields.borrowerName?.text] : [doc.fields.tenantName?.text, doc.fields.landlordName?.text];
    detail = `${doc.noticeKind} notice, ${Object.keys(doc.fields).length} details: ${names.join(' → ')}`;
    const want = kind === 'loan' ? [/amit|अमित/i, /suresh|सुरेश/i] : [/priya|प्रिया/i, /rajesh|राजेश/i];
    names.forEach((n, i) => want[i] && !want[i].test(n ?? '') && problems.push(`unexpected name "${n}"`));
    if (exp.kind !== doc.noticeKind) problems.push(`expected a ${exp.kind ?? 'consultation'}, got a ${doc.noticeKind} notice`);
    else if (doc.fields[exp.amount[0]]?.amount !== exp.amount[1]) problems.push(`amount ${doc.fields[exp.amount[0]]?.amount} ≠ ${exp.amount[1]}`);
    if (kind === 'loan' && doc.fields.paymentMode?.mode !== 'upi') problems.push(`paid by ${doc.fields.paymentMode?.mode}, expected upi`);
  } else if (outcome.consult) {
    const desk = await fetch(`${server.base}/api/advocate/consultations`, { headers: { 'X-Advocate-Pin': process.env.ADVOCATE_PIN || '1234' } }).then((r) => r.json());
    const c = desk[0];
    detail = `consultation request: ${c?.category}, ${c?.summary?.mode} summary`;
    if (!exp.consult) problems.push('expected a notice, got a consultation request');
    if (/\[object/.test(JSON.stringify(c?.summary ?? {}))) problems.push('summary has "[object Object]"');
    if (!c?.summary?.local?.facts?.length || !c?.summary?.en?.facts?.length) problems.push('summary has no facts');
    else if (c?.category !== exp.consult) problems.push(`category ${c?.category} ≠ ${exp.consult}`);
  } else {
    problems.push(outcome.timeout ? 'did not finish within 4 minutes' : `stopped at ${outcome.stuck}: "${outcome.text ?? ''}"`);
  }
  return { name, ok: problems.length === 0, seconds, storySeconds: Math.round(storySeconds), detail, problems, lines };
}

// ---------- main ----------
const filter = process.argv[2] ?? '';
const scenarios = [];
for (const kind of ['deposit', 'loan', 'consult']) for (const variant of ['en', 'hi', 'hinglish']) if (`${kind}-${variant}`.includes(filter)) scenarios.push([kind, variant]);
if (!CHROME) {
  console.error('Google Chrome not found: set CHROME_PATH.');
  process.exit(2);
}
console.log(`Voice test (Sarvam path, fake microphone): ${scenarios.length} scenario(s)`);
const server = await startServer();
const results = [];
try {
  for (const [kind, variant] of scenarios) {
    const r = await run(kind, variant, server);
    results.push(r);
    console.log(`${r.ok ? '✔' : '✖'} ${r.name.padEnd(17)} ${String(r.seconds).padStart(4)} s (story ${r.storySeconds} s)  ${r.detail}${r.problems.length ? `  — ${r.problems.join('; ')}` : ''}`);
    if (!r.ok && r.lines.length) console.log('    ' + r.lines.slice(-5).join('\n    '));
  }
} finally {
  const exited = new Promise((r) => server.child.once('exit', r));
  server.child.kill();
  await exited;
  try {
    fs.rmSync(server.dataDir, { recursive: true, force: true });
  } catch {
    /* Windows may still hold the database for a moment: harmless, it is in test-audio/ */
  }
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed. Screenshots: test-audio/result-*.png`);
process.exit(failed ? 1 : 0);
