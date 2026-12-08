// How amounts and dates are SHOWN (large on screen) and SPOKEN (digit by digit,
// so a misheard number is easy to catch: "two zero zero zero zero").

const DIGIT_WORDS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ'],
  mr: ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ'],
  te: ['సున్నా', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది'],
  kn: ['ಸೊನ್ನೆ', 'ಒಂದು', 'ಎರಡು', 'ಮೂರು', 'ನಾಲ್ಕು', 'ಐದು', 'ಆರು', 'ಏಳು', 'ಎಂಟು', 'ಒಂಬತ್ತು'],
};

const MONTH_NAMES = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
  te: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
  kn: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
};

const RUPEES = { en: 'rupees', hi: 'रुपये', mr: 'रुपये', te: 'రూపాయలు', kn: 'ರೂಪಾಯಿ' };

const UNIT_NAMES = {
  en: { day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'], year: ['year', 'years'] },
  hi: { day: ['दिन', 'दिन'], week: ['हफ़्ता', 'हफ़्ते'], month: ['महीना', 'महीने'], year: ['साल', 'साल'] },
  mr: { day: ['दिवस', 'दिवस'], week: ['आठवडा', 'आठवडे'], month: ['महिना', 'महिने'], year: ['वर्ष', 'वर्षे'] },
  te: { day: ['రోజు', 'రోజులు'], week: ['వారం', 'వారాలు'], month: ['నెల', 'నెలలు'], year: ['సంవత్సరం', 'సంవత్సరాలు'] },
  kn: { day: ['ದಿನ', 'ದಿನಗಳು'], week: ['ವಾರ', 'ವಾರಗಳು'], month: ['ತಿಂಗಳು', 'ತಿಂಗಳುಗಳು'], year: ['ವರ್ಷ', 'ವರ್ಷಗಳು'] },
};

// Languages with their own number / month words; anything else uses English.
const lang3 = (lang) => (DIGIT_WORDS[lang] ? lang : 'en');

// 150000 → "₹1,50,000" (Indian digit grouping)
export function formatINR(value) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)}`;
}

// "20000" → "two zero zero zero zero" / "दो शून्य शून्य शून्य शून्य"
export function spellDigits(value, lang) {
  const words = DIGIT_WORDS[lang3(lang)];
  return String(value)
    .replace(/\D/g, '')
    .split('')
    .map((d) => words[Number(d)])
    .join(' ');
}

// What Arzi says to confirm an amount: "20,000 rupees. That is: two zero zero zero zero."
export function speakAmount(value, lang) {
  const l = lang3(lang);
  const grouped = new Intl.NumberFormat('en-IN').format(value);
  const lead = { en: 'That is', hi: 'यानी', mr: 'म्हणजे', te: 'అంటే', kn: 'ಅಂದರೆ' }[l];
  return `${grouped}, ${amountInWords(value, l)} ${RUPEES[l]}. ${lead}: ${spellDigits(value, l)}.`;
}

// 300000 → "three lakh" / "3 लाख" / "3 లక్షలు"; 350500 → "3 लाख 50 हज़ार 500".
// Indic languages keep the digits with the unit words (how people say it, and
// text-to-speech reads "3 लाख" as "तीन लाख").
const SCALE = {
  hi: ['करोड़', 'लाख', 'हज़ार'],
  mr: ['कोटी', 'लाख', 'हजार'],
  te: ['కోట్లు', 'లక్షలు', 'వేలు'],
  kn: ['ಕೋಟಿ', 'ಲಕ್ಷ', 'ಸಾವಿರ'],
};
export function amountInWords(n, lang) {
  const l = lang3(lang);
  if (l === 'en') return amountInWordsEn(n).toLowerCase();
  n = Math.floor(n);
  const parts = [Math.floor(n / 1e7), Math.floor(n / 1e5) % 100, Math.floor(n / 1e3) % 100];
  const out = parts.map((v, i) => (v ? `${v} ${SCALE[l][i]}` : '')).filter(Boolean);
  if (n % 1000 || !out.length) out.push(String(n % 1000));
  return out.join(' ');
}

// Amounts this large get a second "please check" question (a lakh misheard as a
// crore, an extra zero).
export const LARGE_AMOUNT = 500000;

// "2026-03-15" → "15 March 2026" / "15 मार्च 2026"; month precision → "March 2026"
export function formatDate(iso, lang, precision = 'day') {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const month = MONTH_NAMES[lang3(lang)][m - 1];
  return precision === 'month' ? `${month} ${y}` : `${d} ${month} ${y}`;
}

// Spoken with day and year digit by digit: "1 5, March, 2 0 2 6".
export function speakDate(iso, lang, precision = 'day') {
  if (!iso) return '';
  const l = lang3(lang);
  const [y, m, d] = iso.split('-').map(Number);
  const month = MONTH_NAMES[l][m - 1];
  const year = spellDigits(y, l);
  return precision === 'month' ? `${month}, ${year}` : `${spellDigits(d, l)}, ${month}, ${year}`;
}

// 20000 → "Twenty Thousand", 150000 → "One Lakh Fifty Thousand" (Indian system,
// as written in legal documents: "Rupees Twenty Thousand only").
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const threeDigits = (n) =>
  [Math.floor(n / 100) ? `${ONES[Math.floor(n / 100)]} Hundred` : '', n % 100 ? twoDigits(n % 100) : '']
    .filter(Boolean)
    .join(' ');

export function amountInWordsEn(n) {
  n = Math.floor(n);
  if (n === 0) return 'Zero';
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor(n / 1e5) % 100;
  const thousand = Math.floor(n / 1e3) % 100;
  const rest = n % 1000;
  return [
    crore ? `${amountInWordsEn(crore)} Crore` : '',
    lakh ? `${twoDigits(lakh)} Lakh` : '',
    thousand ? `${twoDigits(thousand)} Thousand` : '',
    rest ? threeDigits(rest) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

// { value: 3, unit: 'month' } → "3 months" / "3 महीने" / "3 महिने"
export function formatDuration({ value, unit }, lang) {
  const [one, many] = UNIT_NAMES[lang3(lang)][unit];
  return `${value} ${value === 1 ? one : many}`;
}
