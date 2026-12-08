// Hidden test page (/lab/ondevice, Gate 1): which languages can Chrome recognise ON THE
// DEVICE (processLocally = true), can the language pack be installed, does a test
// recognition work, and which read-back voices exist. Not linked from the app.
// Nothing is sent to Arzi's server; "Copy results" puts a table on the clipboard.
import { useEffect, useRef, useState } from 'react';

const LANGS = [
  ['en-IN', 'English', 'English'], ['hi-IN', 'हिन्दी', 'Hindi'], ['mr-IN', 'मराठी', 'Marathi'],
  ['te-IN', 'తెలుగు', 'Telugu'], ['kn-IN', 'ಕನ್ನಡ', 'Kannada'], ['ta-IN', 'தமிழ்', 'Tamil'],
  ['ml-IN', 'മലയാളം', 'Malayalam'], ['bn-IN', 'বাংলা', 'Bengali'], ['gu-IN', 'ગુજરાતી', 'Gujarati'],
  ['pa-IN', 'ਪੰਜਾਬੀ', 'Punjabi'], ['or-IN', 'ଓଡ଼ିଆ', 'Odia'], ['as-IN', 'অসমীয়া', 'Assamese'],
  ['ur-IN', 'اردو', 'Urdu'], ['ne-IN', 'नेपाली', 'Nepali'], ['kok-IN', 'कोंकणी', 'Konkani'],
  ['mai-IN', 'मैथिली', 'Maithili'], ['doi-IN', 'डोगरी', 'Dogri'], ['brx-IN', 'बड़ो', 'Bodo'],
  ['sa-IN', 'संस्कृतम्', 'Sanskrit'], ['sat-IN', 'ᱥᱟᱱᱛᱟᱲᱤ', 'Santali'], ['mni-IN', 'ꯃꯩꯇꯩꯂꯣꯟ', 'Manipuri'],
  ['ks-IN', 'کٲشُر', 'Kashmiri'], ['sd-IN', 'سنڌي', 'Sindhi'],
];

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Chrome 139+: SpeechRecognition.available({langs, processLocally}); 138 trial: availableOnDevice(lang).
async function checkAvailable(tag) {
  if (!SR) return 'no SpeechRecognition';
  try {
    if (typeof SR.available === 'function') return await SR.available({ langs: [tag], processLocally: true });
    if (typeof SR.availableOnDevice === 'function') return await SR.availableOnDevice(tag);
    return 'no on-device API';
  } catch (e) {
    return `error: ${e.name || e.message}`;
  }
}
async function install(tag) {
  if (typeof SR?.install === 'function') return SR.install({ langs: [tag], processLocally: true });
  if (typeof SR?.installOnDevice === 'function') return SR.installOnDevice(tag);
  throw new Error('no install API');
}

function voicesFor(tag) {
  const all = window.speechSynthesis?.getVoices?.() ?? [];
  const base = tag.split('-')[0];
  const v = all.filter((x) => x.lang?.replace('_', '-').toLowerCase().split('-')[0] === base);
  if (!v.length) return 'none';
  return `${v.length} (${v.filter((x) => x.localService).length} on device)`;
}

export default function LabOnDevice() {
  const [rows, setRows] = useState(() => Object.fromEntries(LANGS.map(([tag]) => [tag, {}])));
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const recRef = useRef(null);
  const set = (tag, patch) => setRows((r) => ({ ...r, [tag]: { ...r[tag], ...patch } }));

  const checkAll = async () => {
    setBusy(true);
    for (const [tag] of LANGS) set(tag, { status: await checkAvailable(tag), voices: voicesFor(tag) });
    setBusy(false);
  };
  useEffect(() => {
    document.title = 'Arzi lab: on-device speech';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    window.speechSynthesis?.addEventListener?.('voiceschanged', () =>
      setRows((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...v, voices: voicesFor(k) }]))),
    );
    checkAll();
    return () => meta.remove();
  }, []);

  const doInstall = async (tag) => {
    set(tag, { install: 'installing…' });
    try {
      const t0 = performance.now();
      const ok = await install(tag);
      set(tag, { install: `${ok ? 'ok' : 'failed'} (${((performance.now() - t0) / 1000).toFixed(1)} s)`, status: await checkAvailable(tag) });
    } catch (e) {
      set(tag, { install: `error: ${e.name || e.message}` });
    }
  };

  const test = (tag) => {
    if (!SR) return;
    recRef.current?.abort();
    const rec = new SR();
    rec.lang = tag;
    rec.interimResults = true;
    rec.continuous = false;
    if ('processLocally' in rec || typeof SR.available === 'function') rec.processLocally = true;
    else rec.mode = 'ondevice-only';
    const t0 = performance.now();
    let first = null;
    set(tag, { test: 'listening… speak now', text: '' });
    rec.onresult = (e) => {
      first ??= performance.now() - t0;
      const text = [...e.results].map((r) => r[0].transcript).join(' ');
      set(tag, { text, test: e.results[e.results.length - 1].isFinal ? `ok, first words after ${(first / 1000).toFixed(1)} s` : 'hearing…' });
    };
    rec.onerror = (e) => set(tag, { test: `error: ${e.error}` });
    rec.onend = () => setRows((r) => (r[tag].test?.startsWith('listening') ? { ...r, [tag]: { ...r[tag], test: 'no speech heard' } } : r));
    recRef.current = rec;
    try {
      rec.start();
    } catch (e) {
      set(tag, { test: `error: ${e.message}` });
    }
  };

  const copy = async () => {
    const head = `Device: ${navigator.userAgent}\nOnline: ${navigator.onLine}\n\n| Language | On-device status | Install | Test | Heard | Read-back voices |\n|---|---|---|---|---|---|\n`;
    const body = LANGS.map(([tag, , en]) => {
      const r = rows[tag];
      return `| ${en} (${tag}) | ${r.status ?? ''} | ${r.install ?? ''} | ${r.test ?? ''} | ${(r.text ?? '').replace(/\|/g, '/')} | ${r.voices ?? ''} |`;
    }).join('\n');
    await navigator.clipboard.writeText(head + body);
    setCopied(true);
  };

  const cell = { padding: '8px 10px', borderBottom: '1px solid #e6e1d6', verticalAlign: 'top', fontSize: 15 };
  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 26 }}>On-device speech check</h1>
      <p style={{ fontSize: 15, color: '#555' }}>
        For each language: can Chrome recognise speech on this device without sending audio to Google? Tap Install for languages marked
        “downloadable”, then Test and say a short sentence. To confirm it really runs on the device, turn on airplane mode after installing
        and test again. When done, tap Copy results and send them to the team.
      </p>
      <p style={{ fontSize: 13, color: '#777' }}>{navigator.userAgent} · {SR ? 'SpeechRecognition present' : 'No SpeechRecognition'} · on-device API: {typeof SR?.available === 'function' ? 'available()' : typeof SR?.availableOnDevice === 'function' ? 'availableOnDevice()' : 'none'}</p>
      <p>
        <button className="btn" onClick={checkAll} disabled={busy}>{busy ? 'Checking…' : 'Check again'}</button>{' '}
        <button className="btn btn-primary" onClick={copy}>{copied ? 'Copied' : 'Copy results'}</button>
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', background: '#fff' }}>
          <thead>
            <tr>{['Language', 'On-device status', 'Install', 'Test', 'Heard', 'Read-back voices'].map((h) => <th key={h} style={{ ...cell, textAlign: 'left' }}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {LANGS.map(([tag, native, en]) => {
              const r = rows[tag];
              return (
                <tr key={tag}>
                  <td style={cell}><span lang={tag.split('-')[0]} style={{ fontSize: 17 }}>{native}</span><br /><small>{en} · {tag}</small></td>
                  <td style={cell}>{r.status ?? '…'}</td>
                  <td style={cell}>
                    {(r.status === 'downloadable' || r.install) && <button className="btn" onClick={() => doInstall(tag)}>Install</button>}
                    <div><small>{r.install}</small></div>
                  </td>
                  <td style={cell}><button className="btn" onClick={() => test(tag)}>Test</button><div><small>{r.test}</small></div></td>
                  <td style={cell} lang={tag.split('-')[0]}>{r.text}</td>
                  <td style={cell}>{r.voices ?? '…'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
