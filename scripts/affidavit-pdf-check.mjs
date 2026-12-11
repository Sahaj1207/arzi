// Affidavit PDFs with long answers, both families: the signature line and the notary's
// seal must stay with the verification (never alone on the next page).
// Writes PDFs to the folder given (default: a temp folder) and prints, per PDF, which
// page holds the seal box. Run: node scripts/affidavit-pdf-check.mjs [outDir]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.ARZI_IGNORE_DOTENV = '1';
const { familyFor } = await import('@arzi/shared');
const { buildAffidavit, affidavitSummaryPoints } = await import('../shared/src/drafting/family.js');
const { affidavitHtml } = await import('../server/src/pdf/affidavitHtml.js');
const { findChromium } = await import('../server/src/pdf/render.js');
const puppeteer = (await import('puppeteer-core')).default;
const out = path.resolve(process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'arzi-aff-pdf-')));
fs.mkdirSync(out, { recursive: true });

const LONG_ADDRESS = 'Flat 1204, Building C-7, Shri Ganesh Co-operative Housing Society, near Old Hanuman Temple, Behind Municipal School No. 14, Paud Road, Kothrud, Pune, Maharashtra 411038';
const cases = [];
for (const lang of ['en', 'hi']) {
  for (const k of ['nameAffidavit', 'ewsAffidavit']) cases.push([k, lang, familyFor(k).sample[lang].fields, 'short']);
  const name = familyFor('nameAffidavit');
  cases.push(['nameAffidavit', lang, {
    ...name.sample[lang].fields,
    address: { text: LONG_ADDRESS },
    moreVariants: { kind: 'text', text: 'P. R. Sharma in my PAN card, Priya R. Sharma in my bank passbook, and Priyaa Sharma in my school leaving certificate' },
    purpose: { text: 'a passport application, a bank account update and correction of records at my college and the university examination office' },
  }]);
  const ews = familyFor('ewsAffidavit');
  cases.push(['ewsAffidavit', lang, {
    ...ews.sample[lang].fields,
    address: { text: LONG_ADDRESS },
    purpose: { text: 'an EWS certificate application for college admission, a scholarship application and a state government job application' },
  }]);
}

const browser = await puppeteer.launch({ executablePath: findChromium(), headless: true, args: ['--no-sandbox'] });
let bad = 0;
for (const [kind, lang, fields, tag = "long"] of cases) {
  const fam = familyFor(kind);
  const doc = {
    id: `check-${kind}-${lang}`, kind: fam.docKind, language: lang, documentLanguage: fields.affidavitLanguage.code,
    version: { no: 1, notice: buildAffidavit(fam, fields), summary: affidavitSummaryPoints(fam, fields, lang).join('\n') },
  };
  const page = await browser.newPage();
  await page.setContent(affidavitHtml(doc), { waitUntil: 'networkidle0' });
  const file = path.join(out, `${kind}-${lang}-${tag}.pdf`);
  await page.pdf({ path: file, format: 'A4', preferCSSPageSize: true, printBackground: true });
  // Which printed page holds the seal / the verification title / the last declaration?
  await page.emulateMediaType('print');
  const pages = await page.evaluate(() => {
    const pageH = (297 - 36) * 96 / 25.4; // A4 minus the 18 mm top and bottom margins, in CSS px
    const at = (sel) => { const el = document.querySelector(sel); return el ? Math.floor(el.getBoundingClientRect().top / pageH) + 1 : null; };
    const tail = document.querySelector('.tail');
    return { tailTop: at('.tail'), seal: at('.seal'), tailHeight: Math.round(tail.getBoundingClientRect().height) };
  });
  await page.close();
  console.log(`${kind} ${lang}: ${path.basename(file)} (seal block starts on page ${pages.seal})`);
}
await browser.close();
console.log(out);
process.exit(bad ? 1 : 0);
