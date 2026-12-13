// Cleans spoken names and addresses: people rarely say just the name.
//   "mera naam Ramesh Kumar hai"   → "Ramesh Kumar"
//   "माझे नाव सुनीता पाटील आहे"       → "सुनीता पाटील"
//   "my address is 12 MG Road"     → "12 MG Road"

// "Hello, my name is…", "Yes my name is…", "So I am…": dropped only before an introduction or
// after a comma, so "Hi Tech Engineering" stays a name.
const OPENER = '(?:hello|hi|hey|namaste|namaskar|good (?:morning|afternoon|evening)|yes|ok|okay|so|well|um+|uh+|haan|ji|sir|madam|नमस्ते|नमस्कार|हेलो|हैलो|हां|हाँ|जी|నమస్తే|నమస్కారం|హలో|ನಮಸ್ಕಾರ|ನಮಸ್ತೆ|ಹಲೋ)';
const INTRO = "(?:my |myself |i am |i'm |this is |name |mera |meraa |maza |majha |maze |majhe |naa |nanna |मेरा |माझे |माझं |मैं |नाम |नाव |నా |ನನ್ನ |ಹೆಸರು )";
const OPENING = new RegExp(`^(?:${OPENER}[\\s,.!।]+)+(?=${INTRO})|^(?:${OPENER}\\s*[,.!।]+\\s*)+`, 'iu');

// "I am Sunita Patil" without a verb for "am" (Marathi, Telugu, Kannada): up to three words, and not
// a sentence about money, wanting or not knowing ("I gave money"), which is asked again.
const I_AM = /^(?:मी|నేను|ನಾನು)\s+(?!.*(?:पैसे|दिले|दिला|दिली|पाहिजे|हवे|हवी|नाही|माहीत|माहित|डिपॉझिट|డబ్బు|ఇచ్చ|కావాలి|తెలియ|లేదు|డిపాజిట్|ಹಣ|ದುಡ್ಡು|ಕೊಟ್ಟ|ಬೇಕು|ಗೊತ್ತಿಲ್ಲ|ಇಲ್ಲ|ಡೆಪಾಸಿಟ್))(?=\S+(?:\s+\S+){0,2}(?:\s+आहे)?$)/u;

const NAME_PREFIXES = [
  OPENING,
  /^my\s+(full\s+|good\s+|correct\s+|complete\s+)*name('s|\s+is|\s+was)?\s+/i,
  /^myself\s+/i,
  /^(maza|majha|maze|majhe)\s+(purna\s+)?(naav|nav|naw)\s+/i,
  /^(naa|na)\s+(purthi\s+)?peru\s+/i,
  /^nanna\s+hesaru\s+/i,
  /^मैं\s+(?=.*\s(?:हूं|हूँ)$)/,
  I_AM,
  /^(ನನ್ನ|ನಮ್ಮ|ಅವರ|ಮಾಲೀಕರ|ಮನೆ\s+ಮಾಲೀಕರ)\s+((ಪೂರ್ತಿ|ಪೂರ್ಣ|ಸರಿಯಾದ)\s+)*ಹೆಸರು\s+/,
  /^ಹೆಸರು\s+/,
  /^(my|the|his|her|their)?\s*(full\s+)?name\s+(is|was)\s+/i,
  /^(i am|i'm|this is|it is|it's|he is|she is|owner is|landlord is)\s+/i,
  /^(the\s+)?(landlord|owner|pg owner)('s)?\s+(full\s+)?name\s+(is\s+)?/i,
  /^(mera|meraa|meri|hamara)\s+(pura\s+|poora\s+)?naam\s+/i,
  /^(unka|unke|uska|malik ka|owner ka|landlord ka|makan malik ka)\s+(pura\s+|poora\s+)?naam\s+/i,
  /^naam\s+/i,
  /^(मेरा|हमारा)\s+(पूरा\s+)?नाम\s+/,
  /^(उनका|उसका|मालिक का|मकान मालिक का|पीजी मालिक का)\s+(पूरा\s+)?नाम\s+/,
  /^नाम\s+/,
  /^(माझे|माझं|आमचे)\s+(पूर्ण\s+)?नाव\s+/,
  /^(त्यांचे|त्याचे|तिचे|मालकाचे|घरमालकाचे)\s+(पूर्ण\s+)?नाव\s+/,
  /^नाव\s+/,
  /^నా\s+(పూర్తి\s+)?పేరు\s+/,
  /^(ఆయన|ఆమె|వారి|మా\s+యజమాని|ఇంటి\s+యజమాని|యజమాని|ఓనర్)\s+(పూర్తి\s+)?పేరు\s+/,
  /^పేరు\s+/,
];

const ADDRESS_PREFIXES = [
  /^(my|the|his|her|their|landlord's|owner's)?\s*(full\s+)?address\s+(is\s+)?/i,
  /^(it is|it's|(?:i|we|he|she|they) (?:live|lives|lived|stay|stays|stayed|am staying|was staying|is staying) (?:at|in))\s+/i,
  /^(mera|unka|uska|malik ka)\s+(pura\s+)?(pata|address)\s+/i,
  /^(pata|address)\s+/i,
  /^(मेरा|उनका|उसका|मालिक का|मकान मालिक का)\s+(पूरा\s+)?(पता|एड्रेस)\s+/,
  /^(पता|एड्रेस)\s+/,
  /^(माझा|त्यांचा|मालकाचा|घरमालकाचा)\s+(पूर्ण\s+)?पत्ता\s+/,
  /^पत्ता\s+/,
  /^(నా|మా|ఆయన|వారి|యజమాని|ఇంటి\s+యజమాని)\s+(పూర్తి\s+)?(చిరునామా|అడ్రస్)\s+/,
  /^(చిరునామా|అడ్రస్)\s+/,
];

// Trailing "is / hai / आहे" and polite words (Telugu: అండి, అని).
const SUFFIX = /[\s,]+(hai|he|hain|h|ji|sir|है|हैं|हूं|हूँ|जी|आहे|आहेत|बस|అండి|అని)[\s.!।]*$/i;

function strip(text, prefixes) {
  let s = String(text ?? '').trim().replace(/[।.!?,\s]+$/u, '');
  for (let i = 0; i < 3; i++) {
    const before = s;
    for (const p of prefixes) s = s.replace(p, '');
    s = s.replace(SUFFIX, '').trim();
    if (s === before) break;
  }
  return s.replace(/^[\s,:-]+|[\s,:-]+$/g, '').replace(/\s+/g, ' ');
}

// Small words stay lower case inside a name ("Sunrise College of Engineering").
const SMALL = new Set(['of', 'and', 'the', 'for', 'in', 'at', 'de', 'da']);
const titleCase = (s) =>
  s.replace(/\b[a-z][a-z']*/g, (w, i) => (i > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));

// What follows the name in a longer answer: "…, my father's name is Ravi", "… and I live in Pune".
const AFTER = /[\s,.]+(?:and\s+)?(?:my\s+(?:father|mother|husband|wife|address|age|phone)\b|i\s+(?:live|lived|stay|work|am|want|have)\b).*$/iu;
const SURNAME = /[\s,]+(?:and\s+)?(?:my\s+)?(?:surname|last name)\s+(?:is\s+)?/i;

// Spelled out: "Priya P R I Y A" → "Priya"; "P R I Y A" → "Priya". Initials ("N P Sharma") stay.
function joinSpelled(s) {
  const m = /^(.*?)((?:\b[a-z](?:[\s.-]+|$)){4,})$/iu.exec(s);
  if (!m) return s;
  const word = m[2].replace(/[^a-z]/gi, '');
  const before = m[1].trim();
  if (before && before.replace(/[^a-z]/gi, '').toLowerCase().endsWith(word.toLowerCase())) return before;
  return before || !/[aeiou]/i.test(word) ? s : word[0].toUpperCase() + word.slice(1).toLowerCase();
}

// Clearly not a name. Whole answers or openings only: a name field can also hold a business
// ("Money Care Services"), and every name is still read back for a Yes / No.
const NOT_NAME = [
  /^(?:you|hello|hi|hey|okay|ok|thanks|namaste|नमस्ते|नमस्कार|నమస్కారం|హలో|ನಮಸ್ಕಾರ|ಹಲೋ)$/iu,
  /^thank you(?:\s+(?:so|very) much|\s+for\b.*)?$/i,
  /^(?:what|why|how|when|where)\s+(?:is|are|was|do|does|did|can|should|to)\b/i,
  /^(?:can|could|will) you\b|^(?:please\s+)?(?:help me|say (?:it )?again|repeat)\b/i,
  /^i\s+(?:lent|gave|paid|want|need|have|had|think|know|don'?t|do not|did|cannot|can't|will|was|lost|lend|said)\b/i,
  /^my\s+(?:friend|landlord|owner|money|deposit|college|problem)\b.*\b(?:has|have|is|did|not|took)\b/i,
  /\b(?:don'?t know|do not know|pata nahi|nahi pata|malum nahi|mahit nahi)\b/i,
  /पता नहीं|नहीं पता|मालूम नहीं|माहीत नाही|माहित नाही|^(?:मुझे|मैंने|मला|मी)\s|తెలియదు|^(?:నాకు|నేను)\s.*\s|ಗೊತ್ತಿಲ್ಲ|^(?:ನನಗೆ|ನಾನು)\s.*\s/u,
];

// Returns the name, or null when it does not look like a name.
export function extractName(text) {
  let s = strip(text, NAME_PREFIXES);
  if (NOT_NAME.some((re) => re.test(s))) return null;
  s = strip(joinSpelled(s.replace(AFTER, '').replace(SURNAME, ' ').trim()), []);
  if (s.length < 2 || s.length > 60) return null;
  if (/\d/.test(s)) return null; // names have no digits: probably misheard
  if (!/\p{L}/u.test(s)) return null;
  if (s.split(' ').length > 6) return null;
  return titleCase(s);
}

// Returns the address, or null when it is too short to be one.
export function extractAddress(text) {
  const s = strip(text, ADDRESS_PREFIXES);
  if (s.length < 5 || !/\p{L}/u.test(s)) return null;
  return s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
