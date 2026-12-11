// An affidavit as an HTML page for the PDF and the printable page, laid out
// for stamp paper: page 1 leaves the top third blank (the stamp paper's printed
// header), then the affidavit in its own language, the deponent's signature line
// and a box for the notary's seal and signature. Page 2 (not for stamp paper)
// holds the bilingual read-back and the consent record.
import { familyFor, kindFromDocKind } from '@arzi/shared';
import { fontFaceCss } from './fonts.js';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const PAGE2 = {
  en: { note: 'Template not yet reviewed by a notary. Prototype only.', title: 'For your records: do not print this page on stamp paper', summary: 'What the affidavit says', consent: 'Consent', stampHint: 'Leave this space blank: the stamp paper header goes here.' },
  hi: { note: 'यह टेम्पलेट अभी किसी नोटरी ने नहीं जाँचा है। केवल प्रोटोटाइप।', title: 'आपके रिकॉर्ड के लिए: यह पेज स्टांप पेपर पर न छापें', summary: 'शपथ पत्र में क्या लिखा है', consent: 'सहमति', stampHint: 'यह जगह खाली छोड़ें: यहाँ स्टांप पेपर का ऊपरी हिस्सा आता है।' },
  mr: { note: 'हा नमुना अजून नोटरीने तपासलेला नाही. फक्त प्रोटोटाइप.', title: 'तुमच्या नोंदीसाठी: हे पान स्टॅम्प पेपरवर छापू नका', summary: 'प्रतिज्ञापत्रात काय लिहिले आहे', consent: 'संमती', stampHint: 'ही जागा रिकामी ठेवा: इथे स्टॅम्प पेपरचा वरचा भाग येतो.' },
  te: { note: 'ఈ నమూనాను ఇంకా నోటరీ పరిశీలించలేదు. ప్రోటోటైప్ మాత్రమే.', title: 'మీ రికార్డుల కోసం: ఈ పేజీని స్టాంప్ పేపర్‌పై ప్రింట్ చేయకండి', summary: 'అఫిడవిట్‌లో ఏముంది', consent: 'అంగీకారం', stampHint: 'ఈ స్థలాన్ని ఖాళీగా వదలండి: ఇక్కడ స్టాంప్ పేపర్ పై భాగం వస్తుంది.' },
};
const SAVE = {
  en: 'Save as PDF', hi: 'PDF सेव करें', mr: 'PDF सेव्ह करा', te: 'PDF గా సేవ్ చేయండి',
};

// The affidavit text (blank-line blocks, see drafting/family.js buildAffidavit) → HTML.
// The closing part (verification, place and date, the signature line and the notary's
// seal box) is one unbreakable block, and the last declaration stays with the first
// signature line, so no lone signature line or seal box lands on the next page.
function bodyHtml(text, a, seal = '') {
  const blocks = text.split(/\n{2,}/);
  const html = blocks
    .map((b, i) => {
      const lines = b.split('\n');
      if (i === 0) return `<h1>${esc(lines[0])}</h1>${lines[1] ? `<p class="sub">${esc(lines[1])}</p>` : ''}`;
      if (b.trim() === a.deponent) {
        return `<div class="sign"><span class="sign-line"></span><span>${esc(a.deponent)}</span></div>`;
      }
      if (lines[0] === a.verificationTitle) {
        return `<h2>${esc(lines[0])}</h2><p>${lines.slice(1).map(esc).join('<br>')}</p>`;
      }
      if (/^\d+\.\s/.test(b)) return `<p class="decl">${lines.map(esc).join('<br>')}</p>`;
      return `<p>${lines.map(esc).join('<br>')}</p>`;
    });
  const tail = blocks.findIndex((b) => b.split('\n')[0] === a.verificationTitle);
  if (tail < 0) return html.join('\n') + seal;
  const lastDecl = blocks.findLastIndex((b) => /^\d+\.\s/.test(b));
  const head = html.slice(0, lastDecl);
  // The last declaration, signature lines, verification and the seal box: one piece.
  const keep = html.slice(lastDecl, -1);
  return [...head, `<div class="keep tail">${keep.join('\n')}<div class="sign-row">${seal}${html.at(-1)}</div></div>`].join('\n');
}

export function affidavitHtml(doc, { print = false, nonce = '' } = {}) {
  const family = familyFor(kindFromDocKind(doc.kind));
  const docLang = doc.documentLanguage ?? 'en';
  const a = family.affidavit[docLang] ?? family.affidavit.en;
  const lang = doc.language;
  const p2 = PAGE2[lang] ?? PAGE2.en;
  const points = doc.version.summary
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [main, alt] = line.split(' ‖ ');
      return `<li>${esc(main)}${alt ? `<br><span class="alt" lang="${esc(docLang !== lang ? docLang : 'en')}">${esc(alt)}</span>` : ''}</li>`;
    })
    .join('');
  const c = doc.consent;
  const consent = c
    ? `<p>${esc(p2.consent)}${lang === 'en' ? '' : ' / Consent'}: ${c.method === 'voice' ? 'given by voice' : 'given by tapping “I understood and I agree”'} (${esc(c.createdAt)} UTC, version ${c.versionNo}).</p>`
    : '';
  const toolbar = print
    ? `<div class="toolbar no-print"><button type="button" id="save-pdf">${esc(SAVE[lang] ?? SAVE.en)}</button></div>`
    : '';

  return `<!doctype html>
<html lang="${esc(docLang)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>arzi-affidavit-${esc(doc.id.slice(0, 8))}-v${doc.version.no}</title>
<style>
  ${fontFaceCss()}
  @page { size: A4; margin: 18mm 20mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0; color: #111; font-size: 11.5pt; line-height: 1.45;
    font-family: 'Noto Serif', Georgia, 'Times New Roman', 'Noto Sans Devanagari', 'Noto Sans Telugu', serif;
  }
  .page { max-width: 170mm; margin: 0 auto; }
  /* About a third of the page left blank for the stamp paper's printed header. */
  .stamp-space { height: 82mm; }
  h1 { font-size: 16pt; letter-spacing: 0.06em; text-align: center; margin: 0; }
  .sub { text-align: center; margin: 2pt 0 10pt; }
  h2 { font-size: 12.5pt; text-align: center; margin: 12pt 0 4pt; letter-spacing: 0.04em; }
  p { margin: 0 0 6pt; text-align: justify; }
  .decl { padding-left: 4pt; }
  /* Kept in one piece on paper: see bodyHtml. */
  .keep { break-inside: avoid; page-break-inside: avoid; }
  /* The notary's seal box beside the deponent's last signature line. */
  .sign-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 12pt; margin-top: 14pt; }
  .sign-row .seal, .sign-row .sign { margin: 0; }
  .sign { display: flex; flex-direction: column; align-items: flex-end; gap: 2pt; margin: 14pt 0 4pt; }
  .sign-line { display: block; width: 60mm; border-bottom: 1px solid #111; height: 12mm; }
  .seal {
    width: 58mm; height: 38mm; margin: 14pt 0 0; border: 1px dashed #888; border-radius: 4pt;
    display: flex; align-items: flex-end; justify-content: center; padding: 6pt; font-size: 9pt; color: #777; text-align: center;
  }
  .page2 { break-before: page; font-family: 'Noto Sans Devanagari', 'Noto Sans Telugu', 'Noto Sans', Arial, sans-serif; font-size: 10.5pt; }
  .page2 h2 { text-align: left; }
  .page2 ol { padding-left: 16pt; }
  .page2 li { margin-bottom: 6pt; }
  .alt { color: #555; }
  .template-note { padding: 6pt 9pt; border: 1px solid #d9b46a; border-radius: 4pt; background: #fdf4e3; }
  footer { margin-top: 14pt; font-size: 8.5pt; color: #555; }
  @media screen {
    body { background: #f2ece1; }
    .page, .page2 { background: #fff; padding: 18mm 20mm; margin: 10mm auto; max-width: 210mm; box-shadow: 0 2px 12px #0002; }
    .stamp-space { border: 1px dashed #c9bfae; border-radius: 6pt; display: flex; align-items: center; justify-content: center; color: #9a907f; font-size: 10pt; }
    .toolbar { position: sticky; top: 0; z-index: 1; display: flex; justify-content: center; padding: 12px; background: #f8f4ec; border-bottom: 1px solid #e8e0d3; }
    .toolbar button { min-height: 52px; padding: 0 26px; border: 0; border-radius: 999px; background: #5b3fa8; color: #fff; font: inherit; font-size: 17px; font-weight: 700; cursor: pointer; }
  }
  @media screen and (max-width: 720px) {
    .page, .page2 { margin: 0; padding: 20px 18px; box-shadow: none; }
    .stamp-space { height: 120px; }
    .toolbar button { width: 100%; }
  }
  @media print { .no-print { display: none !important; } .stamp-hint { visibility: hidden; } }
</style></head>
<body>
${toolbar}
<div class="page" lang="${esc(docLang)}">
  <div class="stamp-space"><span class="stamp-hint no-print">${esc(p2.stampHint)}</span></div>
  ${bodyHtml(doc.version.notice, a, `<div class="seal">${esc(a.notarySpace)}</div>`)}
</div>
<div class="page2" lang="${esc(lang)}">
  <h2>${esc(p2.title)}</h2>
  <p class="template-note">${esc(p2.note)}${lang === 'en' ? '' : ` / Template not yet reviewed by a notary. Prototype only.`}</p>
  ${family.formatNote ? `<p class="template-note format-note">${esc(family.formatNote[lang] ?? family.formatNote.en)}${lang === 'en' || !family.formatNote[lang] ? '' : ` / ${esc(family.formatNote.en)}`}</p>` : ''}
  <h2>${esc(p2.summary)}</h2>
  <ol>${points}</ol>
  ${consent}
  <footer>Document ${esc(doc.id)} · Version ${doc.version.no} · Made with Arzi. Template not yet reviewed by a notary. Prototype only; not legal advice.</footer>
</div>
${print ? `<script${nonce ? ` nonce="${esc(nonce)}"` : ''}>document.getElementById('save-pdf').addEventListener('click', () => window.print());</script>` : ''}
</body></html>`;
}
