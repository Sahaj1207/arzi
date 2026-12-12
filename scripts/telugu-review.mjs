// Builds docs/telugu-review.md: every Telugu line Arzi shows or speaks, next to the
// English, plus the Telugu words Arzi listens for — for a Telugu speaker to check.
// Run: npm run review:telugu   (re-run after any change so the sheet stays in sync)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { t, FIELDS, LOAN_FIELDS, DOCS_TO_BRING } from '../shared/src/index.js';
import { R3 } from '../shared/src/i18n-r3.js';
import { UX } from '../shared/src/i18n-ux.js';
import { FINALE } from '../shared/src/i18n-finale.js';
import { FAMILIES } from '../shared/src/families/index.js';
import { CHECK } from '../shared/src/i18n-check.js';
import { CHECK_LINE } from '../shared/src/drafting/checked.js';
import { TE } from '../shared/src/i18n-te.js';
import { SAMPLE_SCRIPT } from '../client/src/demo/sampleScript.js';
import { summaryPairs, cell } from './telugu-sample.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = [];
const w = (s = '') => out.push(s);

w('# Telugu review sheet');
w();
w('Generated from the code by `npm run review:telugu`. Please do not edit the Telugu here — write corrections in the last column (or in a comment), and they will be copied into the code.');
w();
w('**What to check in every line:** Is it natural, polite everyday Telugu (the way a tenant or student in Hyderabad would speak)? Is the meaning the same as the English? Are there words a person with little schooling would not understand? `{value}`, `{n}`, `{date}` and similar are filled in by the app — keep them.');
w();
w('**Try it live:** open <https://arzi-2p1d.onrender.com/> in Chrome on your Android phone and choose **తెలుగు**. Telugu is available to everyone.');
w();

// ---------- NEW lines (round 3, 2026-11-28): not reviewed yet ----------
const { loanSummaryPoints } = await import('../shared/src/drafting/loanNotice.js');
const { LOAN_SAMPLE } = await import('../server/src/demo/sample.js');
w('## 0. NEW — please check these first');
w();
w('Added on 28 Nov 2026 for the money-lent notice, the consultation summary, the helplines, the privacy and consent screens and the first-visit walkthrough. **None of these has been checked yet.** Lines marked ⟳ replace an older line you already approved (the wording changed).');
w();
w('### 0a. New screen and spoken text');
w();
w('| # | Key | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|---|');
Object.keys(R3.te).forEach((key, i) =>
  w(`| N${i + 1} | \`${key}\`${key in TE ? ' ⟳' : ''} | ${cell(R3.en[key] ?? t('en', key))} | ${cell(R3.te[key])} | |`),
);
w();
w('### 0a+. My documents, sharing and the step tracker (added 29 Nov 2026)');
w();
w('| # | Key | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|---|');
Object.keys(UX.te).forEach((key, i) => w(`| U${i + 1} | \`${key}\` | ${cell(UX.en[key])} | ${cell(UX.te[key])} | |`));
w();
w('### 0a++. Review queue status, documents link, private browsing (added Dec 2026, finale)');
w();
w('| # | Key | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|---|');
Object.keys(FINALE.te).forEach((key, i) => w(`| F${i + 1} | \`${key}\` | ${cell(FINALE.en[key])} | ${cell(FINALE.te[key])} | |`));
w();
w('### 0a+++. Website check (added or reworded 12 Dec 2026)');
w();
w('Also reworded that day: `consultIntro`, `consultSavedNote`, `consultNext1` (in 0a), and in the money-owed summary (below) the reason and the promise are now inside quote marks.');
w();
w('| # | Key | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|---|');
Object.keys(CHECK.te).forEach((key, i) => w(`| W${i + 1} | \`${key}\` | ${cell(CHECK.en[key])} | ${cell(CHECK.te[key])} | |`));
w(`| W${Object.keys(CHECK.te).length + 1} | summary, after approval | ${cell(CHECK_LINE.en[1])} | ${cell(CHECK_LINE.te[1])} | |`);
for (const key of ['betterOff', 'betterIsOff', 'betterIsOn', 'betterKeepOff', 'betterBodySpeech', 'consentSheetDpdp'])
  w(`| W+ | \`${key}\` | ${cell(t('en', key))} | ${cell(t('te', key))} | |`);
w();
// Notice families defined as data files (shared/src/families/*.js).
for (const fam of FAMILIES) {
  w(`### 0a++. ${fam.label.en}: questions, labels and summary (data file \`shared/src/families/\`, added 29 Nov 2026)`);
  w();
  w('| Item | English | Telugu (NEW) | OK? / correction |');
  w('|---|---|---|---|');
  w(`| Notice name | ${cell(fam.label.en)} | ${cell(fam.label.te)} | |`);
  w(`| Confirmation | ${cell(fam.confirm.en)} | ${cell(fam.confirm.te)} | |`);
  w(`| Sample button | ${cell(fam.sampleLabel.en)} | ${cell(fam.sampleLabel.te)} | |`);
  for (const f of fam.fields) {
    w(`| Label \`${f.id}\` | ${cell(f.label.en)} | ${cell(f.label.te)} | |`);
    w(`| Question \`${f.id}\` | ${cell(f.question.en)} | ${cell(f.question.te)} | |`);
  }
  fam.summary.en.forEach((line, i) => w(`| Summary point ${i + 1} | ${cell(line)} | ${cell(fam.summary.te[i])} | |`));
  w(`| Sample story | ${cell(fam.script.en[0])} | ${cell(fam.script.te[0])} | |`);
  w();
}
w('### 0b. Money-lent notice: the eight questions');
w();
w('| Field | English label | Telugu label (NEW) | English question | Telugu question (NEW) | OK? / correction |');
w('|---|---|---|---|---|---|');
for (const f of LOAN_FIELDS) {
  w(`| ${f.advocateLabel} | ${cell(f.label.en)} | ${cell(f.label.te)} | ${cell(f.question.en)} | ${cell(f.question.te)} | |`);
}
w();
w('### 0c. Money-lent notice: the summary read aloud before consent');
w();
w('Shown with the money-lent sample (Amit lent Suresh ₹50,000 by UPI).');
w();
w('| Point | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|');
{
  const enF = { ...LOAN_SAMPLE.te.fields, lenderName: { text: 'Amit Verma' }, borrowerName: { text: 'Suresh Patil' }, borrowerAddress: { text: '22 MG Road, Secunderabad 500003' } };
  const en = loanSummaryPoints(enF, 'en');
  loanSummaryPoints(LOAN_SAMPLE.te.fields, 'te').forEach((line, i) => w(`| ${i + 1} | ${cell(en[i])} | ${cell(line)} | |`));
}
w();
w('### 0d. Documents to bring (consultation summary)');
w();
w('| Problem | English | Telugu (NEW) | OK? / correction |');
w('|---|---|---|---|');
for (const [cat, docs] of Object.entries(DOCS_TO_BRING)) {
  docs.en.forEach((line, i) => w(`| ${i === 0 ? cat : ''} | ${cell(line)} | ${cell(docs.te[i])} | |`));
}
w();

w('## 1. Screen and spoken text (reviewed)');
w();
w('| # | Key | English | Telugu | OK? / correction |');
w('|---|---|---|---|---|');
Object.keys(TE).forEach((key, i) =>
  w(`| ${i + 1} | \`${key}\` | ${cell(t('en', key))} | ${key in R3.te ? `~~${cell(TE[key])}~~ ⟳ replaced, see 0a` : cell(TE[key])} | |`),
);
w();

w('## 2. The seven questions');
w();
w('| Field | English label | Telugu label | English question | Telugu question | OK? / correction |');
w('|---|---|---|---|---|---|');
for (const f of FIELDS) {
  w(`| ${f.advocateLabel} | ${cell(f.label.en)} | ${cell(f.label.te)} | ${cell(f.question.en)} | ${cell(f.question.te)} | |`);
}
w();

w('## 3. Plain-language summary of the notice (read aloud before consent)');
w();
w('Shown with the sample case values. This is the most important part: the citizen agrees to the notice based on this.');
w();
w('| Point | English | Telugu (draft) | OK? / correction |');
w('|---|---|---|---|');
summaryPairs().forEach(({ en, te }, i) => w(`| ${i + 1} | ${cell(en)} | ${cell(te)} | |`));
w();

w('## 4. Words Arzi listens for in Telugu');
w();
w('Arzi understands Telugu answers by looking for these words. Please add words people commonly say that are missing, and remove any that could mean something else in normal speech.');
w();
const SOURCES = [
  ['shared/src/parse/yesno.js', 'Yes / no'],
  ['shared/src/intent.js', 'Problem type, emergency, language switch, consent, corrections'],
  ['shared/src/parse/numberWords.js', 'Numbers'],
  ['shared/src/parse/date.js', 'Months and "ago / last month / yesterday"'],
  ['shared/src/parse/units.js', 'Days, weeks, months, years (word starts)'],
  ['shared/src/parse/name.js', '"My name is…", "my address is…"'],
  ['shared/src/fields.js', '"Same address"'],
];
const TELUGU_WORD = /'([^'\n]*[ఀ-౿][^'\n]*)'/g;
w('| Where | List | Telugu words | Missing / wrong? |');
w('|---|---|---|---|');
for (const [file, what] of SOURCES) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  let current = 'list';
  const groups = new Map();
  for (const line of src.split('\n')) {
    const name = line.match(/^\s*(?:const|export const)\s+(\w+)/)?.[1] ?? line.match(/^\s{2}(\w+):\s*\[/)?.[1];
    if (name) current = name;
    const words = [...line.matchAll(TELUGU_WORD)].map((m) => m[1]);
    if (words.length) groups.set(current, [...(groups.get(current) ?? []), ...words]);
  }
  for (const [name, words] of groups) w(`| ${what} | \`${name}\` | ${cell(words.join(', '))} | |`);
}
w();

w('## 5. Sample case (what "Try a sample case" types in Telugu)');
w();
SAMPLE_SCRIPT.te.forEach((line, i) => w(`${i + 1}. ${line}`));
w();

w('## 6. What to test on the phone');
w();
w(`1. Open <https://arzi-2p1d.onrender.com/> in **Chrome on Android**. Choose **తెలుగు**.
2. **Voice output:** tap the mic. Do you *hear* Arzi in Telugu? Many phones have no Telugu voice: then the text is shown highlighted instead. Note which phone/Android version and what happened. (Phone settings → Text-to-speech → Google → install Telugu voice data improves this.)
3. **Full interview by voice:** say a real deposit problem in your own words, then answer all 7 questions. For each answer note: what you said, what Arzi heard (shown on screen), and whether it understood first time. Try names, a Hyderabad address, an amount in words ("ఇరవై ఐదు వేలు"), a date ("సెప్టెంబర్ 15"), and "రెండు నెలలుగా".
4. **Read-back:** is every number and date read correctly, digit by digit?
5. **Corrections:** at the summary say "మొత్తం మార్చండి" and fix the amount.
6. **Mixed speech:** answer some questions in Telugu-English mix ("deposit ఇవ్వలేదు").
7. **Errors:** stay silent for 8 s; speak with TV noise; say "తెలుగులో మాట్లాడండి" while in English; say something about violence (it must show 112).
8. **Consent:** after approval (use the advocate desk with PIN 1234, or "Skip to an approved document"), listen to the 5 points and say "అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను". Check the recording plays in My documents.
9. **PDF:** download it. Is the Telugu summary readable (no boxes, no broken letters)?
10. Send back: this sheet with corrections, plus a short list of exact phrases Arzi failed to understand.`);
w();

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'telugu-review.md'), out.join('\n'));
console.log(`docs/telugu-review.md: ${Object.keys(TE).length} lines, ${FIELDS.length} questions, 5 summary points`);
