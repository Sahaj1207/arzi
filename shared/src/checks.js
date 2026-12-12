// Two small checks on the citizen's answers, used by the interview.
import { normalize, tokenize, hasAny } from './parse/normalize.js';

// ---- "Is this money for my own work?" (skips "How did you pay them?") ----
// Only when the reason clearly says salary, wages or the person's own work.
const PAY_WORDS = [
  'salary', 'salaries', 'wage', 'wages', 'stipend', 'freelance', 'freelancing', 'overtime', 'my work', 'my job', 'my services', 'work done', 'work i did', 'worked', 'payment for work', 'pay for work',
  'tankhwah', 'tankha', 'vetan', 'mazdoori', 'majduri', 'pagar', 'mere kaam', 'kaam ke paise', 'kaam ka paisa',
  'वेतन', 'तनख्वाह', 'तनख़्वाह', 'तनखा', 'सैलरी', 'मज़दूरी', 'मजदूरी', 'मेरे काम', 'काम के पैसे', 'काम का पैसा', 'काम किया', 'काम का भुगतान',
  'पगार', 'पगाराचे', 'पगाराची', 'मानधन', 'मजुरी', 'माझ्या कामाचे', 'माझ्या कामाचा', 'कामाचे पैसे', 'केलेल्या कामाचे', 'काम केले',
  'జీతం', 'జీతాలు', 'వేతనం', 'కూలీ', 'నా పని', 'పని చేసిన', 'పనికి డబ్బు', 'పని డబ్బు',
  'ಸಂಬಳ', 'ವೇತನ', 'ಕೂಲಿ', 'ನನ್ನ ಕೆಲಸ', 'ಕೆಲಸ ಮಾಡಿದ', 'ಕೆಲಸದ ಹಣ',
];
// The person paid something themselves (a refund, an advance for work not done…): not clear, so ask.
const PAID_WORDS = [
  'refund', 'advance', 'deposit', 'fee', 'fees', 'booking', 'i paid', 'i gave', 'lent', 'loan', 'contractor',
  'रिफंड', 'रिफ़ंड', 'एडवांस', 'ॲडव्हान्स', 'फीस', 'फ़ीस', 'फी', 'परतावा', 'मैंने दिए', 'मैंने दिया', 'मी दिले', 'उधार', 'ठेकेदार',
  'రీఫండ్', 'అడ్వాన్స్', 'ఫీజు', 'నేను ఇచ్చిన', 'నేను కట్టిన', 'అప్పు',
  'ರೀಫಂಡ್', 'ಮುಂಗಡ', 'ಶುಲ್ಕ', 'ಫೀಸ್', 'ಸಾಲ',
];
export function parseOwnWork(text) {
  if (!text) return false;
  const tokens = tokenize(text);
  const norm = normalize(text);
  return (hasAny(tokens, norm, PAY_WORDS) || /\bmy (\w+ ){0,2}(work|services)\b/.test(norm)) && !hasAny(tokens, norm, PAID_WORDS);
}

// ---- A date that comes before the event it should follow ----
// after: the event; due: the later date; ask: the question's string key.
const ORDER = {
  deposit: { after: 'movedOutDate', due: 'dueDate', ask: 'dateBeforeMoved' },
  loan: { after: 'loanDate', due: 'promisedDate', ask: 'dateBeforeGiven' },
};
// How exactly a date is known: "March 2026" or "3 months" only to the month.
const LENGTH = { day: 10, week: 10, month: 7, year: 4 };

// → { field, ask, key } when the due date is earlier (compared as exactly as both dates
// are known), else null. `key` names this pair of values, so a "yes" is not asked again.
export function dateProblem(kind, fields) {
  const o = ORDER[kind];
  const a = fields?.[o?.after];
  const b = fields?.[o?.due];
  const due = b?.iso ?? b?.sinceIso;
  if (!a?.iso || !due) return null; // not known yet, or "no date was fixed"
  const n = Math.min(LENGTH[a.precision] ?? 10, LENGTH[b.kind === 'duration' ? b.unit : b.precision] ?? 10);
  if (due.slice(0, n) >= a.iso.slice(0, n)) return null;
  return { field: o.due, ask: o.ask, key: `${a.iso}|${due}` };
}
