// Drafting for notice families defined as data files (shared/src/families/).
// Fills the family's fixed, human-written skeleton and summary with the confirmed
// fields. Nothing here invents wording: the only text not from the data file is
// the citizen's own answers and, in AI mode, the {facts} sentences taken from
// their story (filtered for legal citations and claims in routes/ai.js).
import { formatINR, formatDate, amountInWordsEn, amountInWords, languageName } from '../index.js';

export const DAYS_TO_PAY = 15;

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));
const sentence = (s) => String(s).trim().replace(/[.।\s]*$/u, '');
const sentenceEnd = (s) => `${sentence(s)}.`;
// An answer placed mid-sentence ("towards {owedReason}") starts lower case, unless
// it starts with a name ("Sunrise College refused…") or "I".
function midSentence(s) {
  const [first = '', second = ''] = s.split(/\s+/);
  if (first === 'I' || first.startsWith("I'") || !/^[A-Z][a-z]/.test(first) || /^[A-Z]/.test(second)) return s;
  return first[0].toLowerCase() + s.slice(1);
}
// Content words of a sentence (any script; no filler words, no numbers), for
// spotting a story fact that only repeats an answer.
const FILLER = new Set(
  'the and that they them their this with within from for was were would will have has had not you your our said into about after before when then there'.split(' '),
);
const contentWords = (s) =>
  new Set(
    (String(s).toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 2 && !FILLER.has(w) && !/^(january|february|march|april|may|june|july|august|september|october|november|december)$/.test(w)),
  );
// How much of `answer` is found inside `fact` (0–1). Measured on the answer, so a
// long fact that merely mentions the same college or month is not a repeat.
const covered = (answer, fact) => {
  const A = contentWords(answer);
  if (A.size < 2) return 0;
  const F = contentWords(fact);
  let n = 0;
  for (const w of A) if (F.has(w)) n += 1;
  return n / A.size;
};

// A field's value in English words for the notice.
function englishValue(field, v) {
  if (!v) return '';
  switch (field.type) {
    case 'amount':
      return formatINR(v.amount);
    case 'date':
      return formatDate(v.iso, 'en', v.precision);
    case 'text':
      return midSentence(sentence(v.en ?? v.text));
    case 'note':
      return v.kind === 'none' ? '' : midSentence(sentence(v.en ?? v.text));
    default:
      return v.text ?? '';
  }
}

// Is a `when` condition met? 'facts' → there are story facts; a field id → that
// field has a real value (not "none").
function conditionMet(when, fields, facts) {
  if (!when) return true;
  if (when === 'facts') return facts.length > 0;
  const v = fields[when];
  return Boolean(v) && v.kind !== 'none';
}

// Story facts that only repeat a free answer already in the notice (the reason, the
// promise) are left out of the facts paragraph, so nothing is said twice.
function newFacts(family, fields, facts) {
  const answers = family.fields
    .filter((f) => f.type === 'text' || f.type === 'note')
    .map((f) => fields[f.id])
    .filter((v) => v && v.kind !== 'none');
  // A repeat in English, or in the citizen's own words (the original script).
  const repeats = (x, v) => (v.en && covered(v.en, x.en) >= 0.6) || covered(v.text, x.local) >= 0.8 || covered(v.text, x.en) >= 0.6;
  return facts.filter((x) => !answers.some((v) => repeats(x, v)));
}

export function buildFamilyNotice(family, fields, { today = new Date(), facts: allFacts = [] } = {}) {
  const facts = newFacts(family, fields, allFacts);
  const r = family.roles;
  const amount = fields[r.amount].amount;
  const values = {
    money: `${formatINR(amount)} (Rupees ${amountInWordsEn(amount)} only)`,
    today: formatDate(today.toISOString().slice(0, 10), 'en'),
    days: String(DAYS_TO_PAY),
    facts: facts.map((x) => sentenceEnd(x.en)).join(' '),
  };
  for (const f of family.fields) values[f.id] = englishValue(f, fields[f.id]);
  const payField = family.fields.find((f) => f.type === 'payment');
  values.payment = payField ? family.phrases.payment[fields[payField.id]?.mode] ?? '' : '';

  const n = family.notice;
  const paragraphs = n.paragraphs.filter((p) => conditionMet(p.when, fields, facts)).map((p) => fill(p.text, values).replace(/\s+$/, ''));
  return [
    n.title,
    n.subtitle,
    '',
    `Date: ${values.today}`,
    '',
    'From:',
    values[r.fromName],
    values[r.fromAddress],
    '',
    'To:',
    values[r.toName],
    values[r.toAddress],
    '',
    `Subject: ${fill(n.subject, values)}`,
    '',
    'Sir/Madam,',
    '',
    ...paragraphs.flatMap((p, i) => [`${i + 1}. ${p}`, '']),
    'Yours faithfully,',
    '',
    values[r.fromName],
    n.signoffRole,
  ].join('\n');
}

// The plain-language summary points in the citizen's language (the original script).
export function familySummaryPoints(family, fields, lang) {
  const l = family.summary[lang] ? lang : 'en';
  const r = family.roles;
  const local = (id) => {
    const v = fields[id];
    if (!v) return '';
    if (v.iso) return formatDate(v.iso, l, v.precision);
    return sentence(v.text ?? '');
  };
  const reasonField = family.fields.find((f) => f.type === 'text');
  const dateField = family.fields.find((f) => f.type === 'date');
  const noteField = family.fields.find((f) => f.type === 'note');
  const payField = family.fields.find((f) => f.type === 'payment');
  const note = noteField ? fields[noteField.id] : null;
  const values = {
    from: local(r.fromName),
    to: local(r.toName),
    toAddress: local(r.toAddress),
    amount: formatINR(fields[r.amount].amount),
    reason: reasonField ? local(reasonField.id) : '',
    dueDate: dateField ? local(dateField.id) : '',
    paid: payField ? family.phrases.paid[l][fields[payField.id]?.mode] ?? '' : '',
    promise: note && note.kind !== 'none' ? fill(family.phrases.promise[l], { x: sentence(note.text) }) : '',
    days: String(DAYS_TO_PAY),
  };
  return family.summary[l].map((t) => fill(t, values));
}

// ---------- affidavits (family.type === 'affidavit') ----------

// The affidavit's own language (the citizen chooses it); English if not set.
export const documentLanguage = (fields) => fields?.affidavitLanguage?.code ?? 'en';

// Every answer as it is written in the affidavit (or summary) in language `l`.
// `english` true: free answers use their English translation when there is one.
function affidavitValues(family, fields, l, { english = l === 'en' } = {}) {
  const values = {};
  for (const f of family.fields) {
    const v = fields[f.id];
    if (!v) continue;
    switch (f.type) {
      case 'document':
        values[f.id] = f.options[v.doc]?.label[l] ?? f.options[v.doc]?.label.en ?? v.doc;
        break;
      case 'relative':
        values.relativeName = v.text;
        values.relativeLabel = f.options[v.relation]?.intro[l] ?? f.options[v.relation]?.intro.en ?? '';
        break;
      case 'age':
        values[f.id] = String(v.years);
        break;
      case 'amount': {
        const tpl = family.money?.[l] ?? family.money?.en ?? '{figures}';
        const words = l === 'en' || !family.money?.[l] ? amountInWordsEn(v.amount) : amountInWords(v.amount, l);
        values[f.id] = fill(tpl, { figures: formatINR(v.amount), words });
        break;
      }
      case 'language':
        break;
      case 'note':
        values[f.id] = v.kind === 'none' ? '' : sentence(english ? v.en ?? v.text : v.text);
        break;
      case 'text':
        values[f.id] = sentence(english ? v.en ?? v.text : v.text);
        break;
      default:
        values[f.id] = v.text ?? '';
    }
  }
  return values;
}

// The affidavit as plain text, in its own language. Layout (blank-line blocks):
// title, subtitle, intro, numbered declarations, DEPONENT, verification title,
// verification, place, date, DEPONENT. The PDF and Word files are drawn from it.
export function buildAffidavit(family, fields) {
  const l = documentLanguage(fields);
  const a = family.affidavit[l] ?? family.affidavit.en;
  const values = affidavitValues(family, fields, l);
  const hasMore = conditionMet('moreVariants', fields, []);
  values.andOthers = hasMore ? a.andOthers ?? '' : '';
  const declarations = a.declarations.filter((d) => conditionMet(d.when, fields, [])).map((d) => fill(d.text, values));
  return [
    a.title,
    a.subtitle,
    '',
    fill(a.intro, values),
    '',
    ...declarations.flatMap((d, i) => [`${i + 1}. ${d}`, '']),
    a.deponent,
    '',
    a.verificationTitle,
    a.verification,
    '',
    fill(a.place, values),
    a.date,
    '',
    a.deponent,
  ].join('\n');
}

// Read-back points in language `l` (the citizen's) for an affidavit.
function affidavitPoints(family, fields, l) {
  const values = affidavitValues(family, fields, l, { english: l === 'en' });
  values.docLanguage = languageName(documentLanguage(fields), l);
  const more = fields.moreVariants && fields.moreVariants.kind !== 'none' ? values.moreVariants : '';
  values.more = more ? fill(family.phrases.more[l] ?? '', { x: more }) : '';
  return family.summary[l].map((t) => fill(t, values));
}

// Separator between the two languages of one read-back point ("हिंदी ‖ English").
export const BILINGUAL = ' ‖ ';

// Bilingual read-back: each point in the citizen's language, then the same point
// in the affidavit's language (or in English when those are the same).
export function affidavitSummaryPoints(family, fields, lang) {
  const l = family.summary[lang] ? lang : 'en';
  const doc = documentLanguage(fields);
  const other = doc !== l ? doc : l !== 'en' ? 'en' : null;
  const main = affidavitPoints(family, fields, l);
  if (!other) return main;
  const alt = affidavitPoints(family, fields, other);
  return main.map((p, i) => `${p}${BILINGUAL}${alt[i]}`);
}
