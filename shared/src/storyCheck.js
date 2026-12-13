// Does the story disagree with the details the citizen confirmed? Used by the interview
// (asks which is right) and the advocate's desk (a small warning).
// Only the amount and the citizen's own name are compared, and only when it is clear:
//   - an amount differs when the story has amounts and NONE of them is the confirmed one
//     ("rent 8,000, deposit 25,000" agrees with a deposit of 25,000);
//   - a first name alone agrees with the full name; names in two scripts are not compared.
import { NOTICE_KINDS, getField } from './fields.js';
import { displayFieldValue, parseFieldAnswer } from './fieldValues.js';
import { normalize, tokenize } from './parse/normalize.js';
import { extractNumbers } from './parse/numbers.js';
import { parseAmount, MAX_AMOUNT } from './parse/amount.js';
import { digitValue, wordValue, MULTIPLIERS, MODIFIERS, CONNECTORS } from './parse/numberWords.js';
import { isDurationUnit } from './parse/units.js';
import { extractName } from './parse/name.js';
import { indianScripts } from './scripts.js';

// ---- amounts ----
const CURRENCY = /^(rs|inr|re|rupee|rupees|rupaye|rupay|rupaiye|rupaya|rupiya|rupaiya|रु|रू|रुप\S*|रूप\S*|రూ|రూపా\S*|ರೂ|ರೂಪಾ\S*|ರುಪಾ\S*)$/u;
// A bare number after one of these is an address or a date, not money.
const NOT_MONEY_BEFORE = new Set(
  ['flat', 'house', 'room', 'plot', 'door', 'sector', 'block', 'no', 'number', 'pin', 'pincode', 'code', 'in', 'year', 'since', 'section', 'फ्लैट', 'फ्लॅट', 'कमरा', 'खोली', 'पिनकोड', 'सन', 'నంబర్', 'ರೂಮ್', 'ನಂಬರ್'].map(normalize),
);
const numberish = (tok) => digitValue(tok) !== null || wordValue(tok) !== null || MULTIPLIERS.has(tok) || MODIFIERS.has(tok);

export function storyAmounts(text) {
  const tokens = tokenize(String(text ?? '').replace(/₹|\/-/g, ' rs '));
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    if (!numberish(tokens[i])) continue;
    let end = i + 1;
    while (end < tokens.length && (numberish(tokens[end]) || (CONNECTORS.has(tokens[end]) && numberish(tokens[end + 1] ?? '')))) end += 1;
    const seg = tokens.slice(i, end);
    const before = tokens[i - 1] ?? '';
    const after = tokens[end] ?? '';
    const currency = CURRENCY.test(before) || CURRENCY.test(after);
    const bigWord = seg.length > 1 && seg.some((tok) => MULTIPLIERS.has(tok));
    // The word after it is included, so "20 hazaar 3 mahine" is read as 20000 and 3.
    const values = extractNumbers('', [...seg, after].filter(Boolean));
    values.forEach((n, k) => {
      if (!Number.isInteger(n) || n < 100 || n > MAX_AMOUNT) return;
      const last = k === values.length - 1;
      if (last && isDurationUnit(after)) return;
      const comma = seg.some((tok) => tok.includes(',') && digitValue(tok) === n);
      // A plain number: 1,000 or more, not a year, not a 6-digit pincode, not a flat number.
      const plain = n >= 1000 && !(n >= 1900 && n < 2100) && !(n >= 100000 && n < 1000000 && n % 1000 !== 0) && !NOT_MONEY_BEFORE.has(before);
      if (currency || bigWord || comma || plain) out.push(n);
    });
    i = end - 1;
  }
  return [...new Set(out)];
}

// ---- "my name is …" ----
const INTRO =
  /(?:\bmy\s+(?:full\s+|good\s+)?name\s+is|\b(?:mera|meraa)\s+(?:pura\s+|poora\s+)?naam|\b(?:maza|maaza|majha|mazha|maze|majhe|mazhe|maajhe)\s+(?:purna\s+)?(?:naav|nav|naw)|\b(?:naa|na)\s+(?:purthi\s+)?peru|\bnanna\s+hesaru|मेरा\s+(?:पूरा\s+)?नाम|(?:माझे|माझं|माझ)\s+(?:पूर्ण\s+)?नाव|నా\s+(?:పూర్తి\s+)?పేరు|ನನ್ನ\s+(?:ಪೂರ್ಣ\s+)?ಹೆಸರು)(?![\p{L}\p{M}])\s*[:,-]?\s*/iu;
// Words that end the name when speech has no punctuation ("my name is Priya Sharma I lived in…").
const AFTER_NAME = new Set(
  [
    'i', "i'm", 'im', 'and', 'my', 'from', 'a', 'the', 'is', 'was', 'he', 'she', 'we', 'but', 'living', 'staying', 'working', 'lived', 'years', 'aged', 'in', 'at', 'of',
    'hai', 'he', 'hain', 'aur', 'main', 'mai', 'mein', 'mujhe', 'mera', 'mere', 'maine', 'lekin',
    'aahe', 'ahe', 'aani', 'ani', 'mi', 'mee', 'maza', 'majha', 'majhya', 'nenu', 'naa', 'na', 'mariyu', 'nanu', 'naanu', 'nanna', 'mattu',
    'है', 'हैं', 'और', 'मैं', 'मैंने', 'मुझे', 'मेरा', 'मेरे', 'मेरी', 'लेकिन', 'आहे', 'आणि', 'मी', 'माझा', 'माझी', 'माझे', 'माझ्या', 'मला', 'पण',
    'నేను', 'మరియు', 'నా', 'నాకు', 'మా', 'అండి', 'కానీ', 'ನಾನು', 'ಮತ್ತು', 'ನನ್ನ', 'ನನಗೆ', 'ಆದರೆ', 'ಎಂದು',
  ].map(normalize),
);
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'shri', 'sri', 'smt', 'kumari', 'ji', 'श्री', 'श्रीमती', 'डॉ', 'जी', 'శ్రీ', 'శ్రీమతి', 'గారు', 'ಶ್ರೀ', 'ಶ್ರೀಮತಿ', 'ಅವರು'].map(normalize));
const nameWords = (s) => normalize(s).split(/[^\p{L}\p{M}]+/u).filter((w) => w && !TITLES.has(w));
// "my name is wrongly spelt on my Aadhaar" does not give a name.
const ABOUT_NAME =
  /^(not|on|also|there|missing|listed|mentioned|changed|agreement|aadhaar|aadhar|wrong\S*|spelt|spelled|written|different\S*|incorrect\S*|misspelt|misspelled|galat|alag\S*|nahi|nahin|likha|vegla|vegle|गलत|अलग\S*|नही\S*|लिखा|एग्रीमेंट|आधार|चुकीच\S*|वेगळ\S*|वेगवेग\S*|नाही|తప్పు\S*|వేరే\S*|వేరు\S*|వేర్వేరు\S*|లేదు|ತಪ್ಪು\S*|ತಪ್ಪಾಗಿ|ಬೇರೆ\S*|ಇಲ್ಲ)$/iu;

// → { name, sure } ; sure = something clear ended it (a comma, "hai", "I"…).
function storyName(text) {
  const s = String(text ?? '');
  const m = INTRO.exec(s);
  if (!m) return null;
  const words = [];
  let sure = false;
  for (const part of s.slice(m.index + m[0].length).split(/\s+/)) {
    const word = part.replace(/^[^\p{L}]+|[^\p{L}\p{M}‌‍]+$/gu, '');
    if (!word || /\d/.test(part) || AFTER_NAME.has(normalize(word))) {
      sure = true;
      break;
    }
    words.push(word);
    if (/[,.;:!?।]$/.test(part) && word.length > 1) {
      sure = true;
      break;
    }
    if (words.length === 4) break;
  }
  if (!words.length || words.some((w) => ABOUT_NAME.test(normalize(w)))) return null;
  return { words, sure };
}

const sameName = (a, b) => {
  const [x, y] = [nameWords(a), nameWords(b)];
  return x.every((w) => y.includes(w)) || y.every((w) => x.includes(w));
};

// → [{ field: id, story: value, said: value }], the amount first. Empty when they agree.
export function storyConflicts(kind, fields, story) {
  const roles = NOTICE_KINDS[kind]?.roles;
  if (!roles || !fields || !String(story ?? '').trim()) return [];
  const out = [];

  const said = fields[roles.amount];
  if (said?.amount) {
    const amounts = storyAmounts(story);
    // Several amounts, none of them right: the largest is the likeliest ("rent 8,000, deposit 20,000").
    if (amounts.length && !amounts.includes(said.amount)) out.push({ field: roles.amount, story: { amount: Math.max(...amounts) }, said });
  }

  const name = fields[roles.fromName];
  const found = name?.text ? storyName(story) : null;
  if (found) {
    // No clear end: take as many words as the confirmed name has.
    const words = found.sure ? found.words : found.words.slice(0, Math.max(1, nameWords(name.text).length));
    const text = extractName(words.join(' '));
    const script = (s) => indianScripts(s).join();
    // A name affidavit has the name in more than one spelling: any of them agrees.
    const known = NOTICE_KINDS[kind].fields.filter((f) => f.type === 'name').map((f) => fields[f.id]?.text).filter(Boolean);
    if (text && script(text) === script(name.text) && nameWords(text).length && !known.some((k) => sameName(text, k)))
      out.push({ field: roles.fromName, story: { text }, said: name });
  }
  return out;
}

// The answer to "Which is right?": the value that was said or tapped, or null (ask again).
export function pickStoryValue(field, text, { story, said }) {
  const f = getField(field.id) ?? field;
  const clean = normalize(text);
  for (const v of [story, said]) if (clean === normalize(displayFieldValue(f, v, 'en'))) return v;
  if (f.type === 'amount') {
    const n = parseAmount(text)?.value;
    return [story, said].find((v) => v.amount === n) ?? null;
  }
  const spoken = nameWords(parseFieldAnswer(f, text)?.text ?? '');
  // Only a word that belongs to one of the two names tells them apart.
  const own = (v, other) => nameWords(v.text).filter((w) => !nameWords(other.text).includes(w));
  const forStory = own(story, said).some((w) => spoken.includes(w));
  const forSaid = own(said, story).some((w) => spoken.includes(w));
  return forStory === forSaid ? null : forStory ? story : said;
}
