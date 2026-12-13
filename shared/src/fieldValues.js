// One place that knows, for each field type, how to
//   parse an answer   → a stored value (or null = ask again)
//   display it        → big text on the card
//   speak it          → what Arzi says to confirm (numbers and dates digit by digit)
// Used by the interview (client) and by drafting (server).
import { normalize, tokenize, hasAny } from './parse/normalize.js';
import { extractName, extractAddress } from './parse/name.js';
import { addressCheck } from './parse/addressCheck.js';
import { parseAmount } from './parse/amount.js';
import { extractNumbers } from './parse/numbers.js';
import { parseDate, parsePending } from './parse/date.js';
import { parseYesNo } from './parse/yesno.js';
import { SAME_ADDRESS_WORDS } from './fields.js';
import { formatINR, formatDate, formatDuration, speakAmount, speakDate } from './format.js';

// Value shapes:
//   name / address: { text, same? }
//   amount:         { amount }
//   date:           { iso, precision }
//   pending:        { kind: 'date', iso, precision } | { kind: 'duration', value, unit, days, sinceIso }
const NOT_A_NAME = /\b(caps|capital|capitals|uppercase|lowercase|small letters|letters|spelling|spelt|spelled|written|different|differently|mistake|wrong)\b|अक्षर|स्पेलिंग|स्पेलींग|गलत|अलग लिखा|वेगळे|चुकीचे|అక్షరాలు|స్పెల్లింగ్|తప్పు|వేరుగా/i;

export function parseFieldAnswer(field, text, { today = new Date(), fields = {} } = {}) {
  // Families that must never hold ID numbers (affidavits): drop anything that
  // looks like an Aadhaar, PAN, passport or long account number before parsing.
  if (field.noIdNumbers) text = stripIdNumbers(text);
  switch (field.type) {
    case 'name': {
      if (isJustYesNo(text)) return null; // "yes" is not a name (found by the voice test)
      // A description of the name ("written in caps", "spelling is different") is not a name.
      if (NOT_A_NAME.test(text)) return null;
      const name = extractName(text);
      return name ? { text: name } : null;
    }
    case 'address': {
      // "same" → the other party's address (landlord → tenant, borrower → lender)
      if (field.sameAs && fields[field.sameAs]?.text) {
        const tokens = tokenize(text);
        if (tokens.length <= 3 && hasAny(tokens, normalize(text), SAME_ADDRESS_WORDS)) {
          return { text: fields[field.sameAs].text, same: true };
        }
      }
      if (isJustYesNo(text)) return null; // nor an address
      if (addressCheck(text) === 'no') return null; // "I don't know", "I lent money…": ask again
      const address = extractAddress(text);
      return address ? { text: address } : null;
    }
    case 'amount': {
      const a = parseAmount(text);
      return a ? { amount: a.value } : null;
    }
    case 'date':
      return parseDate(text, { today });
    case 'pending':
      return parsePending(text, { today });
    case 'promise': {
      const tokens = tokenize(text);
      if (hasAny(tokens, normalize(text), NO_DATE_WORDS) || parseYesNo(text) === 'no') return { kind: 'none' };
      const d = parseDate(text, { today });
      return d ? { kind: 'date', ...d } : null;
    }
    case 'payment': {
      const tokens = tokenize(text);
      const norm = normalize(text);
      const modes = field.modes ?? PAYMENT_MODES;
      const found = modes.filter((mode) => hasAny(tokens, norm, PAYMENT_WORDS[mode]));
      return found.length === 1 ? { mode: found[0] } : null; // "cash or UPI?" → ask again
    }
    case 'text': {
      // A short free answer ("the refund of my college fee"). A bare yes/no is not one.
      const clean = String(text).replace(/\s+/g, ' ').trim();
      if (isJustYesNo(clean) || tokenize(clean).length < (field.minWords ?? 2)) return null;
      return { text: clean.slice(0, 300) };
    }
    case 'language': {
      const norm = normalize(text);
      const tokens = tokenize(text);
      const found = Object.keys(LANGUAGE_WORDS).filter((code) => hasAny(tokens, norm, LANGUAGE_WORDS[code]));
      return found.length === 1 ? { code: found[0] } : null;
    }
    case 'document': {
      const norm = normalize(text);
      const tokens = tokenize(text);
      const found = Object.keys(field.options).filter((k) => hasAny(tokens, norm, field.options[k].words));
      if (found.length) return found.length === 1 ? { doc: found[0] } : null; // two documents named: ask again
      // Probably misheard ("odd hard card" for Aadhaar card): a guess the interview must read back.
      const maybe = Object.keys(field.options).filter((k) => hasAny(tokens, norm, field.options[k].maybe ?? []));
      return maybe.length === 1 ? { doc: maybe[0], guess: true } : null;
    }
    case 'relative': {
      const norm = normalize(text);
      const tokens = tokenize(text);
      const found = Object.keys(field.options).filter((k) => hasAny(tokens, norm, field.options[k].words));
      if (found.length !== 1) return null; // "father" or "husband" must be said
      // The name is what is left after the relation word ("father, Ramesh Sharma").
      const drop = new Set([...field.options[found[0]].words, ...RELATIVE_FILLER].map((w) => w.toLowerCase()));
      const rest = String(text)
        .split(/[\s,.:;'’"-]+/u)
        .filter((w) => w && !drop.has(w.toLowerCase()))
        .join(' ');
      const name = extractName(rest);
      return name ? { relation: found[0], text: name } : null;
    }
    case 'age': {
      // Exactly one number, said in digits or words ("19", "unnees", "उन्नीस").
      const numbers = [...new Set(extractNumbers(text).filter((n) => n > 0))];
      const years = numbers.length === 1 ? numbers[0] : null;
      return Number.isInteger(years) && years >= 18 && years <= 110 ? { years } : null;
    }
    case 'note': {
      // Optional free answer: "no" / "nothing" → none.
      const clean = String(text).replace(/\s+/g, ' ').trim();
      const tokens = tokenize(clean);
      if (tokens.length === 0) return null;
      if (parseYesNo(clean) === 'no' || (tokens.length <= 4 && hasAny(tokens, normalize(clean), NOTHING_WORDS))) return { kind: 'none' };
      if (tokens.length < 3) return null; // "yes" alone: ask what it says
      return { kind: 'text', text: clean.slice(0, 300) };
    }
    default:
      return null;
  }
}

// A bare "yes" / "no" / "हाँ, सही है" said at a name or address question.
function isJustYesNo(text) {
  return tokenize(text).length <= 3 && parseYesNo(text) !== null;
}

// Aadhaar (12 digits, often 4-4-4), PAN (ABCDE1234F), passport (A1234567),
// or any run of 8+ digits (account or phone numbers). A 6-digit pincode is fine.
const ID_NUMBER = /\d{4}[\s-]?\d{4}[\s-]?\d{4}|\b[a-z]{5}\d{4}[a-z]\b|\b[a-z]\d{7}\b|\d{8,}/giu;
export const looksLikeIdNumber = (s) => new RegExp(ID_NUMBER.source, 'iu').test(String(s ?? ''));
export const stripIdNumbers = (s) => String(s ?? '').replace(ID_NUMBER, ' ').replace(/\s+/g, ' ').trim();
// Words around a relative's name: "my father's name is …", "पिता का नाम …".
const RELATIVE_FILLER = ['my', 'name', 'is', "father's", "husband's", 'naam', 'ka', 'ki', 'mere', 'mera', 'मेरे', 'मेरा', 'का', 'की', 'नाम', 'है', 'माझे', 'माझ्या', 'नाव', 'आहे', 'वडिलांचे', 'పేరు', 'నా', 'గారి'];

// The languages an affidavit can be written in.
const LANGUAGE_WORDS = {
  en: ['english', 'angrezi', 'angreji', 'अंग्रेज़ी', 'अंग्रेजी', 'इंग्लिश', 'इंग्रजी', 'इंग्रजीत', 'ఇంగ్లీష్', 'ఇంగ్లీషు', 'ఆంగ్లం'],
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'హిందీ'],
  mr: ['marathi', 'मराठी', 'मराठीत', 'మరాఠీ'],
  te: ['telugu', 'तेलुगु', 'तेलगू', 'తెలుగు', 'తెలుగులో'],
};
const LANGUAGE_NAME = {
  en: { en: 'English', hi: 'अंग्रेज़ी', mr: 'इंग्रजी', te: 'ఇంగ్లీష్' },
  hi: { en: 'Hindi', hi: 'हिंदी', mr: 'हिंदी', te: 'హిందీ' },
  mr: { en: 'Marathi', hi: 'मराठी', mr: 'मराठी', te: 'మరాఠీ' },
  te: { en: 'Telugu', hi: 'तेलुगु', mr: 'तेलुगु', te: 'తెలుగు' },
};
// "Hindi" in the given language ("हिंदी" in Hindi, "Hindi" in English).
export const languageName = (code, lang = 'en') => LANGUAGE_NAME[code]?.[lang] ?? LANGUAGE_NAME[code]?.en ?? code;
const AGE_WORDS = { en: 'years', hi: 'साल', mr: 'वर्षे', te: 'సంవత్సరాలు' };

// "No date was fixed" for the promised-return question.
const NO_DATE_WORDS = [
  'no date', 'not fixed', 'no fixed date', 'never said', 'did not say', 'didnt say', 'no time', 'whenever',
  'koi date nahi', 'koi tarikh nahi', 'tarikh nahi', 'date nahi', 'tay nahi',
  'कोई तारीख नहीं', 'तारीख नहीं', 'तय नहीं', 'डेट नहीं', 'कोई डेट नहीं',
  'तारीख नाही', 'ठरली नाही', 'ठरली नव्हती', 'तारीख ठरली नाही',
  'తేదీ లేదు', 'తేదీ చెప్పలేదు', 'తేదీ నిర్ణయించలేదు', 'డేట్ లేదు',
  'ದಿನಾಂಕ ಇಲ್ಲ', 'ದಿನಾಂಕ ನಿಗದಿಯಾಗಿಲ್ಲ', 'ಯಾವುದೇ ದಿನಾಂಕ ಇಲ್ಲ', // Kannada (Beta)
];

// "No promise / no rule" for an optional note.
const NOTHING_WORDS = [
  'no', 'nothing', 'none', 'no promise', 'no policy', 'nahi', 'kuch nahi', 'koi nahi',
  'नहीं', 'कुछ नहीं', 'कोई नहीं', 'ना', 'नाही', 'काही नाही', 'कोणताही नाही', 'లేదు', 'ఏమీ లేదు', 'ఏదీ లేదు',
  'ಇಲ್ಲ', 'ಏನೂ ಇಲ್ಲ', 'ಯಾವುದೂ ಇಲ್ಲ', // Kannada (Beta)
];

// How the money was given. (A field may allow more modes: `field.modes`.)
export const PAYMENT_MODES = ['cash', 'upi', 'bank', 'cheque'];
const PAYMENT_WORDS = {
  cash: ['cash', 'nakad', 'naqad', 'nagad', 'in hand', 'haath mein', 'नकद', 'नक़द', 'नगद', 'कैश', 'कॅश', 'हाथ में', 'रोख', 'रोकड', 'हातात', 'నగదు', 'నగదుగా', 'క్యాష్', 'చేతికి', 'ನಗದು', 'ಕ್ಯಾಶ್', 'ಕೈಯಲ್ಲಿ'],
  upi: ['upi', 'gpay', 'google pay', 'phonepe', 'phone pe', 'paytm', 'bhim', 'online', 'यूपीआई', 'यूपीआय', 'गूगल पे', 'फोनपे', 'पेटीएम', 'ऑनलाइन', 'ऑनलाईन', 'యూపీఐ', 'గూగుల్ పే', 'ఫోన్ పే', 'ఆన్‌లైన్', 'ಯುಪಿಐ', 'ಗೂಗಲ್ ಪೇ', 'ಫೋನ್ ಪೇ', 'ಆನ್‌ಲೈನ್'],
  bank: ['bank', 'transfer', 'neft', 'imps', 'rtgs', 'account', 'बैंक', 'ट्रांसफर', 'ट्रांसफ़र', 'खाते', 'खाता', 'बँक', 'ट्रान्सफर', 'బ్యాంక్', 'ట్రాన్స్‌ఫర్', 'ఖాతా', 'అకౌంట్', 'ಬ್ಯಾಂಕ್', 'ವರ್ಗಾವಣೆ', 'ಖಾತೆ'],
  cheque: ['cheque', 'check', 'chek', 'चेक', 'धनादेश', 'చెక్', 'చెక్కు', 'ಚೆಕ್'],
  card: ['card', 'debit card', 'credit card', 'कार्ड', 'डेबिट कार्ड', 'क्रेडिट कार्ड', 'కార్డ్', 'కార్డు'],
  work: [
    'my work', 'for my work', 'work', 'salary', 'wages', 'freelance', 'services', 'kaam', 'mera kaam', 'tankhwah',
    'मेरे काम', 'काम के', 'काम', 'तनख्वाह', 'वेतन', 'सैलरी', 'माझ्या कामाचे', 'कामाचे', 'पगार', 'ना पని', 'నా పని', 'పని', 'జీతం',
  ],
};
const PAYMENT_LABEL = {
  cash: { en: 'Cash', hi: 'नकद', mr: 'रोख', te: 'నగదు', kn: 'ನಗದು' },
  upi: { en: 'UPI', hi: 'यूपीआई', mr: 'यूपीआय', te: 'యూపీఐ', kn: 'UPI' },
  bank: { en: 'Bank transfer', hi: 'बैंक ट्रांसफ़र', mr: 'बँक ट्रान्सफर', te: 'బ్యాంక్ ట్రాన్స్‌ఫర్', kn: 'ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ' },
  cheque: { en: 'Cheque', hi: 'चेक', mr: 'चेक', te: 'చెక్', kn: 'ಚೆಕ್' },
  card: { en: 'Card', hi: 'कार्ड', mr: 'कार्ड', te: 'కార్డ్' },
  work: { en: 'For my work (nothing paid)', hi: 'मेरे काम के (कुछ नहीं दिया)', mr: 'माझ्या कामाचे (काही दिले नाही)', te: 'నా పని కోసం (ఏమీ చెల్లించలేదు)' },
};
const NONE_LABEL = { en: 'None', hi: 'कोई नहीं', mr: 'काही नाही', te: 'ఏమీ లేదు', kn: 'ಏನೂ ಇಲ್ಲ' };
const NO_DATE_LABEL = { en: 'No date was fixed', hi: 'कोई तारीख तय नहीं हुई', mr: 'तारीख ठरली नव्हती', te: 'తేదీ నిర్ణయించలేదు', kn: 'ಯಾವುದೇ ದಿನಾಂಕ ನಿಗದಿಯಾಗಿರಲಿಲ್ಲ' };
export const paymentLabel = (mode, lang) => PAYMENT_LABEL[mode]?.[lang] ?? PAYMENT_LABEL[mode]?.en ?? mode;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PRECISION = new Set(['day', 'month']);

// Server-side check that a submitted value has the right shape for its field.
export function isValidFieldValue(field, v) {
  if (!v || typeof v !== 'object') return false;
  // No ID numbers anywhere in such a family (an address keeps its 6-digit pincode).
  if (field.noIdNumbers && [v.text, v.en].some((x) => typeof x === 'string' && looksLikeIdNumber(x))) return false;
  switch (field.type) {
    case 'name':
    case 'address':
      return typeof v.text === 'string' && v.text.trim().length >= 2 && v.text.length <= 300;
    case 'amount':
      return Number.isInteger(v.amount) && v.amount >= 100 && v.amount <= 10_000_000;
    case 'date':
      return ISO.test(v.iso) && PRECISION.has(v.precision);
    case 'pending':
      if (v.kind === 'date') return ISO.test(v.iso) && PRECISION.has(v.precision);
      return v.kind === 'duration' && v.value > 0 && ['day', 'week', 'month', 'year'].includes(v.unit) && ISO.test(v.sinceIso);
    case 'promise':
      return v.kind === 'none' || (v.kind === 'date' && ISO.test(v.iso) && PRECISION.has(v.precision));
    case 'payment':
      return (field.modes ?? PAYMENT_MODES).includes(v.mode);
    case 'text':
      return typeof v.text === 'string' && v.text.trim().length >= 3 && v.text.length <= 300 && (v.en === undefined || (typeof v.en === 'string' && v.en.length <= 400));
    case 'language':
      return (field.languages ?? ['en', 'hi', 'mr', 'te']).includes(v.code);
    case 'document':
      return Boolean(field.options?.[v.doc]);
    case 'relative':
      return Boolean(field.options?.[v.relation]) && typeof v.text === 'string' && v.text.trim().length >= 2 && v.text.length <= 120;
    case 'age':
      return Number.isInteger(v.years) && v.years >= 18 && v.years <= 110;
    case 'note':
      if (v.kind === 'none') return true;
      return v.kind === 'text' && typeof v.text === 'string' && v.text.trim().length >= 3 && v.text.length <= 300 && (v.en === undefined || (typeof v.en === 'string' && v.en.length <= 400));
    default:
      return false;
  }
}

export function displayFieldValue(field, value, lang) {
  if (!value) return '';
  switch (field.type) {
    case 'amount':
      return formatINR(value.amount);
    case 'date':
      return formatDate(value.iso, lang, value.precision);
    case 'pending':
      return value.kind === 'duration'
        ? `${formatDuration(value, lang)} (${formatDate(value.sinceIso, lang, 'day')})`
        : formatDate(value.iso, lang, value.precision);
    case 'promise':
      return value.kind === 'none' ? NO_DATE_LABEL[lang] ?? NO_DATE_LABEL.en : formatDate(value.iso, lang, value.precision);
    case 'payment':
      return paymentLabel(value.mode, lang);
    case 'note':
      return value.kind === 'none' ? NONE_LABEL[lang] ?? NONE_LABEL.en : value.text;
    case 'language':
      return languageName(value.code, lang);
    case 'document':
      return field.options?.[value.doc]?.label[lang] ?? field.options?.[value.doc]?.label.en ?? value.doc;
    case 'relative':
      return `${field.options?.[value.relation]?.label[lang] ?? value.relation}: ${value.text}`;
    case 'age':
      return `${value.years} ${AGE_WORDS[lang] ?? AGE_WORDS.en}`;
    default:
      return value.text;
  }
}

// The value as Arzi reads it back for confirmation.
export function speakFieldValue(field, value, lang) {
  if (!value) return '';
  switch (field.type) {
    case 'amount':
      return speakAmount(value.amount, lang);
    case 'date':
      return `${formatDate(value.iso, lang, value.precision)}. ${speakDate(value.iso, lang, value.precision)}.`;
    case 'pending':
      return value.kind === 'duration'
        ? formatDuration(value, lang)
        : `${formatDate(value.iso, lang, value.precision)}. ${speakDate(value.iso, lang, value.precision)}.`;
    case 'promise':
      return value.kind === 'none'
        ? NO_DATE_LABEL[lang] ?? NO_DATE_LABEL.en
        : `${formatDate(value.iso, lang, value.precision)}. ${speakDate(value.iso, lang, value.precision)}.`;
    case 'payment':
      return paymentLabel(value.mode, lang);
    case 'note':
      return value.kind === 'none' ? NONE_LABEL[lang] ?? NONE_LABEL.en : value.text;
    case 'language':
      return languageName(value.code, lang);
    case 'document':
      return field.options?.[value.doc]?.label[lang] ?? field.options?.[value.doc]?.label.en ?? value.doc;
    case 'relative':
      return `${field.options?.[value.relation]?.label[lang] ?? value.relation}: ${value.text}`;
    case 'age':
      return `${value.years} ${AGE_WORDS[lang] ?? AGE_WORDS.en}`;
    default:
      return value.text;
  }
}
