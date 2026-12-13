// The pincode inside a spoken or typed address.
// An Indian pincode has 6 digits and never starts with 0. People and speech engines write
// it as 411038, "411 038", "411-038", ೪೧೧೦೩೮, or word by word ("four one one zero three eight").
import { normalize } from './normalize.js';
import { wordValue, MULTIPLIERS } from './numberWords.js';
import { extractNumbers } from './numbers.js';
import { parseYesNo } from './yesno.js';

export const isPincode = (digits) => /^[1-9]\d{5}$/.test(digits);

// Digits of every Indian script → 0-9, one character for one character (positions stay the same).
const asciiDigits = (s) =>
  String(s ?? '').replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (c) => {
    const code = c.charCodeAt(0);
    return String(code < 0x900 ? code & 0xf : (code & 0x7f) - 0x66);
  });

// "pincode", "pin code is", "पिनकोड", "పిన్ కోడ్", "ಪಿನ್‌ಕೋಡ್"… right before the number.
const KEYWORD = /(?:pin\s*-?\s*code|\bpin|postal\s*code|zip\s*code|\bzip|पिन\s*-?\s*कोड|पिन|పిన్[\s‌]*కోడ్|పిన్|ಪಿನ್[\s‌]*ಕೋಡ್|ಪಿನ್)\s*(?:number|no\.?|नंबर|क्रमांक|నంబర్|ಸಂಖ್ಯೆ)?\s*(?:is|hai|है|आहे)?\s*[:.,-]?\s*$/iu;
// A number right after one of these is a house, road or plot number.
const HOUSE = /(?:\b(?:flat|house|h|room|plot|door|shop|block|sector|ward|floor|phase|lane|gali|street|road|rd|survey|s|gat|apartment|apt|building|bldg|wing|tower|no|number|near|makaan|makan|kamra|khata|site)\.?|#|फ्लैट|फ्लॅट|मकान|घर|कमरा|खोली|प्लॉट|सेक्टर|वार्ड|गली|रोड|नंबर|क्रमांक|सर्वे|ఫ్లాట్|ఇల్లు|రూమ్|ప్లాట్|సెక్టార్|నంబర్|రోడ్|ಫ್ಲಾಟ್|ಮನೆ|ರೂಮ್|ಪ್ಲಾಟ್|ಸೈಟ್|ಸೆಕ್ಟರ್|ನಂಬರ್|ಸಂಖ್ಯೆ|ರಸ್ತೆ)\s*[:.-]?\s*$/iu;

// Digit groups said as one number: "411 038", "411-0380", "4 1 1 0 3 8", "411,038".
const RUN = /(?<![\p{L}\p{M}\d/])\d+(?:(?:[\s-]+|,(?=\d{2,3}(?!\d)))\d+)*(?![\d/]|\p{L})/gu;

function digitCandidates(text) {
  const ascii = asciiDigits(text);
  const out = [];
  for (const m of ascii.matchAll(RUN)) {
    const groups = [...m[0].matchAll(/\d+/g)].map((g) => ({ d: g[0], at: m.index + g.index }));
    const end = m.index + m[0].length;
    const keyword = KEYWORD.test(ascii.slice(0, m.index));
    const make = (from) => ({
      raw: text.slice(groups[from].at, end),
      digits: groups.slice(from).map((g) => g.d).join(''),
      start: groups[from].at,
      end,
      keyword,
    });
    const all = make(0);
    if (keyword) {
      out.push(all);
      continue;
    }
    // "Flat 12 411038": the last groups are the pincode, the first is the flat. Digits said one
    // by one ("4 1 1 0 3 8 0") are one number: never drop one to make it fit.
    const single = groups.every((g) => g.d.length === 1);
    const fit = single ? -1 : groups.findIndex((_, i) => isPincode(make(i).digits));
    if (fit !== -1) {
      out.push(make(fit));
      continue;
    }
    const house = HOUSE.test(ascii.slice(0, m.index));
    if (house && groups.length === 1) continue;
    const c = house && !single ? make(1) : all;
    const n = c.digits.length;
    // Without the word "pincode": 5 to 8 digits, or 4 at the very end ("Pune 4110").
    if ((n >= 5 && n <= 8) || (n === 4 && /^[\s.,।]*$/u.test(ascii.slice(end)))) out.push(c);
  }
  return out;
}

// Spoken word by word. Two-word numbers join first ("thirty eight" → 38).
const REPEAT = { double: 2, triple: 3, डबल: 2, ट्रिपल: 3, డబుల్: 2, ట్రిపుల్: 3, ಡಬಲ್: 2, ಟ್ರಿಪಲ್: 3 };
const ZERO = new Set(['oh', 'o', 'nought', 'సున్నా', 'సున్న']);
function wordDigits(words) {
  let out = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const v = w.v;
    const next = words[i + 1]?.v;
    if (w.times) {
      if (next === undefined || next > 9) return null;
      out += String(next).repeat(w.times);
      i += 1;
    } else if (v >= 20 && v < 100 && v % 10 === 0 && next >= 1 && next <= 9) {
      out += String(v + next);
      i += 1;
    } else out += String(v);
  }
  return out;
}

function wordCandidates(text) {
  const out = [];
  let run = [];
  const flush = () => {
    // Four or more number words in a row: not "Sector four" and not a name such as "Das Nagar".
    const digits = run.length >= 4 ? wordDigits(run) : null;
    if (digits && digits.length >= 5 && digits.length <= 8) {
      const start = run[0].start;
      const end = run.at(-1).end;
      out.push({ raw: digits, digits, start, end, keyword: KEYWORD.test(text.slice(0, start)) });
    }
    run = [];
  };
  let last = 0;
  for (const m of String(text).matchAll(/[\p{L}\p{M}‌‍]+/gu)) {
    if (run.length && !/^[\s,-]*$/.test(text.slice(last, m.index))) flush();
    const w = normalize(m[0]);
    const times = REPEAT[w];
    const v = ZERO.has(w) ? 0 : wordValue(w);
    const word = { start: m.index, end: m.index + m[0].length, v, times };
    last = word.end;
    if (times || (Number.isInteger(v) && v >= 0 && v < 100)) run.push(word);
    else flush();
  }
  flush();
  return out;
}

// → { raw (as heard), digits, ok, start, end } or null when the address has no pincode.
export function findPincode(text) {
  const s = String(text ?? '');
  const all = [...digitCandidates(s), ...wordCandidates(s)].sort((a, b) => a.start - b.start);
  const best = all.filter((c) => c.keyword).at(-1) ?? all.filter((c) => isPincode(c.digits)).at(-1) ?? all.at(-1);
  if (!best) return null;
  const { raw, digits, start, end } = best;
  return { raw, digits, ok: isPincode(digits), start, end };
}

// The address with its pincode written as 6 digits together ("Pune 411 038" → "Pune 411038").
// pin '' removes the wrong one (the person has no pincode to give).
// found: from findPincode(address), or null when the address text itself has none.
export function withPincode(address, found, pin) {
  const s = String(address ?? '');
  if (!found) return pin ? `${s.replace(/[\s,]+$/u, '')}, ${pin}` : s;
  const before = s.slice(0, found.start);
  const after = s.slice(found.end);
  if (pin) return before + pin + after;
  return `${before.replace(KEYWORD, '').replace(/[\s,:-]+$/u, '')}${after}`.trim();
}

// The answer to "Please say the pincode again":
//   { pin: '411038' } | { bad: '41103' } | { none: true } ("no", "I don't know it") | null (not understood)
const UNKNOWN = /\b(don'?t know|do not know|no pin|skip|pata nahi|nahi pata|malum nahi|mahit nahi|teliyadu|gottilla)\b|पता नहीं|मालूम नहीं|माहीत नाही|माहित नाही|తెలియదు|ಗೊತ್ತಿಲ್ಲ/iu;
export function parsePincodeAnswer(text) {
  const s = String(text ?? '');
  const groups = [...asciiDigits(s).matchAll(/\d+/g)];
  if (groups.length) {
    const found = findPincode(s); // a whole address again: its pincode
    if (found?.ok) return { pin: found.digits };
    const digits = groups.map((g) => g[0]).join('');
    const raw = s.slice(groups[0].index, groups.at(-1).index + groups.at(-1)[0].length);
    return isPincode(digits) ? { pin: digits } : { bad: raw };
  }
  if (UNKNOWN.test(s)) return { none: true };
  const words = normalize(s).split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  if (words.some((w) => MULTIPLIERS.has(w))) {
    // "four lakh eleven thousand thirty eight"
    const [n, more] = extractNumbers(s);
    if (n && more === undefined && Number.isInteger(n) && n > 999) return isPincode(String(n)) ? { pin: String(n) } : { bad: String(n) };
  }
  const nums = words.map((w) => ({ times: REPEAT[w], v: ZERO.has(w) ? 0 : wordValue(w) })).filter((w) => w.times || (Number.isInteger(w.v) && w.v < 100));
  if (nums.length >= 3) {
    const digits = wordDigits(nums);
    if (digits) return isPincode(digits) ? { pin: digits } : { bad: digits };
  }
  return parseYesNo(s) === 'no' ? { none: true } : null;
}
