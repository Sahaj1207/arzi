// Works out what the citizen is asking for, by keyword matching (Demo mode).
// AI mode (step 9) can do better, but this must always work without any key.
import { normalize, tokenize, hasAny, hasAnyStem } from './parse/normalize.js';
import { FAMILIES } from './families/index.js';

// Violence or emergency: show 112 and stop drafting. Checked FIRST, always.
const EMERGENCY = [
  'emergency', 'help me', 'save me', 'hit', 'hits', 'beat', 'beaten', 'beating', 'attack', 'attacked',
  'assault', 'assaulted', 'hurt', 'injured', 'kill', 'killed', 'knife', 'gun', 'rape', 'molest', 'violence',
  'threatened to kill', 'locked me', 'bleeding', 'fire',
  // (not "pita": in Hindi that also means father)
  'bachao', 'maara', 'maar diya', 'peeta', 'jaan se', 'chaku', 'hinsa', 'khoon',
  'बचाओ', 'मारा', 'मार दिया', 'मारपीट', 'पीटा', 'पीट', 'जान से', 'चाकू', 'हिंसा', 'खून', 'आग', 'हमला', 'घायल',
  'वाचवा', 'मारले', 'मारहाण', 'मारझोड', 'जीवे मारण्याची', 'सुरा', 'हल्ला', 'जखमी', 'रक्त',
  'కాపాడండి', 'కొట్టాడు', 'కొట్టారు', 'కొట్టింది', 'కొడుతున్నాడు', 'దాడి', 'చంపుతా', 'చంపేస్తా', 'చంపుతాను',
  'కత్తి', 'రక్తం', 'గాయం', 'హింస', 'ప్రమాదంలో',
  // Threats (lane 3 as well: stop and show the helplines)
  'threat', 'threatened', 'threatening', 'threatens', 'dhamki', 'dhamkee', 'धमकी', 'धमकाया', 'धमका', 'धमकावले', 'धमकी दिली',
  'బెదిరింపు', 'బెదిరిస్తున్నాడు', 'బెదిరించాడు',
  // Kannada (Beta)
  'beats', 'hitting', 'slapped', 'slaps', 'maarta', 'marta hai', 'maarte', 'peetta', 'peetta hai',
  'मारता', 'मारते', 'मारती', 'पीटता', 'पीटते', 'पीटती', 'मारतो', 'मारतात', 'मारतोय', 'मारले', 'मारलं', 'కొడతాడు', 'కొడతారు', 'కొడుతున్నారు', 'కొడుతోంది',
  'ಹೊಡೆಯುತ್ತ*', 'ಹೊಡೀತ*', 'ಹೊಡಿತ*', 'ಹೊಡೆದನು', 'ಹೊಡೆದಳು', 'ಹೊಡೆದಿದ್ದಾನೆ', 'ಹೊಡೆದಿದ್ದಾರೆ', 'ಹೊಡೆದಿದ್ದಾಳೆ', 'ಥಳಿಸ*', 'ಹಲ್ಲೆ*',
  'ಕೊಲ್ಲುತ್ತ*', 'ಕೊಲ್ಲುವ*', 'ಕೊಲೆ', 'ಬೆದರಿಕೆ*', 'ಬೆದರಿಸ*', 'ಹಿಂಸೆ*', 'ಹಿಂಸಿಸ*', 'ಅತ್ಯಾಚಾರ*', 'ಚಾಕುವಿನಿಂದ', 'ಬೆಂಕಿ',
  'ಕಾಪಾಡಿ', 'ಹೊಡೆದ', 'ಹೊಡೆದರು', 'ಹೊಡೆಯುತ್ತಾನೆ', 'ಹಲ್ಲೆ', 'ದಾಳಿ', 'ಕೊಲ್ಲುತ್ತೇನೆ', 'ಕೊಲ್ಲುವುದಾಗಿ', 'ಚಾಕು', 'ರಕ್ತ', 'ಗಾಯ', 'ಹಿಂಸೆ', 'ಬೆದರಿಕೆ', 'ಬೆದರಿಸಿದ',
];

// "help me", "emergency" and "heart attack" are also everyday words in a money story ("I
// lent money to my friend for a medical emergency, please help me get it back"). There
// they do not stop the notice; any violence or threat word still does, and so does
// "this is an emergency". Without a money story they stop everything, as always.
const MONEY_STORY = [
  'lent', 'lend', 'loan', 'borrowed', 'borrow', 'udhaar', 'udhar', 'deposit', 'refund', 'refunding', 'fees', 'salary', 'wages', 'owes', 'dues',
  'gave money', 'given money', 'my money back', 'उधार', 'कर्ज', 'डिपॉजिट', 'रिफंड', 'फीस', 'सैलरी', 'वेतन', 'उसने पैसे', 'पगार', 'अनामत',
  'అప్పు', 'అప్పుగా', 'డిపాజిట్', 'రీఫండ్', 'ఫీజు', 'జీతం', 'ಸಾಲ', 'ಸಾಲವಾಗಿ', 'ಡೆಪಾಸಿಟ್*', 'ಠೇವಣಿ*', 'ಸಂಬಳ*',
];
const EMERGENCY_NOW = [
  'this is an emergency', 'this is emergency', 'it is an emergency', "it's an emergency", 'in danger', 'having a heart attack',
  'kidnap', 'kidnapped', 'stabbed', 'robbing',
];
const SOFT_WORDS = /\b(help me|emergency|heart attack)\b/g;
// The reason for a payment, in an answer of its own: "for a medical emergency".
const REASON = /\bfor (?:(?:a|an|the|his|her|my|their) )?(?:[a-z']+ )?(?:medical |family |hospital )?emergency\b/g;

// Speech engines write "I lent 50,000 rupees to my friend" as "I learnt / land / rent …".
// Only "I <that word> <money> to …" or "I <that word> my friend <money>" is read as "lent",
// and never when it goes to a landlord or owner. Used for routing only: the citizen's own words are kept as heard.
const MISHEARD = '(?:learnt|learned|learn|leant|lant|lint|land|landed|rent|rented)';
const MONEY = '(?:(?:about|around|some|rs\\.?|₹) ?)*(?:money|cash|(?:[\\d,]+|(?:[a-z]+ ){1,4}?)(?: ?(?:thousand|lakhs?|hundred|k))* ?(?:rupees|rupee|rs\\b)|(?:rs\\.? ?|₹ ?)?\\d[\\d,]{2,}(?:/-)?)';
const WHO = '(?:him|her|them|(?:my|a) (?:[a-z]+ )?(?:friend|relative|cousin|brother|sister|colleague|neighbou?r|uncle|aunt))';
const LENT_TO = new RegExp(`\\b(i (?:have |had )?)${MISHEARD}(?= ${MONEY} to (?!(?:(?:my|the|a|our) )?(?:pg |house |flat |room )?(?:landlord|landlady|owner)))`, 'g');
const LENT_WHO = new RegExp(`\\b(i (?:have |had )?)${MISHEARD}(?= ${WHO} ${MONEY}(?![\\p{L}\\p{N}]))`, 'gu');
const unmishear = (text) => normalize(text).replace(LENT_TO, '$1lent').replace(LENT_WHO, '$1lent');

// "So what should I do now, please help me": a question to Arzi, not a call for rescue.
// Only "help me" is set aside, and only beside such a question or "help me with / write …";
// "help me!" alone, and any violence or threat word, still stop everything.
const ASKS_ARZI = /\b(?:what (?:should|shall|can|do|must) (?:i|we) (?:do|say)|what to do|how (?:do|can|should) (?:i|we)|what (?:is|happens) next)\b/;
const HELP_WITH = /\bhelp me (?=(?:with|to (?:make|write|draft|file|fill)|make|write|draft|file|fill)\b)/g;
const askingArzi = (text) => {
  const n = normalize(text).replace(HELP_WITH, ' ');
  return ASKS_ARZI.test(n) ? n.replace(/\bhelp me\b/g, ' ') : n;
};

function soundsUrgent(heard) {
  const text = askingArzi(unmishear(heard));
  const tokens = tokenize(text);
  const norm = normalize(text);
  if (hasAny(tokens, norm, EMERGENCY_NOW)) return true;
  if (!hasAny(tokens, norm, EMERGENCY)) return false;
  const calm = norm.replace(hasAny(tokens, norm, MONEY_STORY) ? SOFT_WORDS : REASON, ' ');
  return hasAny(tokenize(calm), normalize(calm), EMERGENCY);
}

// Online / cyber fraud: lane 3 with the cyber-crime helpline 1930.
const CYBER = [
  'cyber', 'otp', 'hacked', 'hack', 'phishing', 'scam', 'scammer', 'online fraud', 'upi fraud', 'fraud call', 'fake call',
  'fake link', 'kyc fraud', 'sextortion',
  'साइबर', 'ओटीपी', 'ऑनलाइन फ्रॉड', 'ऑनलाइन धोखा', 'फ्रॉड कॉल', 'ठगी', 'हैक',
  'सायबर', 'ऑनलाईन फसवणूक', 'फसवणूक',
  'సైబర్', 'ఓటీపీ', 'ఆన్‌లైన్ మోసం', 'హ్యాక్',
  'cheated me online', 'cheated online', 'online cheating', 'online scam', 'fraud online', 'online thagi',
  'ऑनलाइन ठगा', 'ಆನ್‌ಲೈನ್ ಮೋಸ', 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಮೋಸ', 'ಆನ್‌ಲೈನಲ್ಲಿ ಮೋಸ', 'ಆನ್‌ಲೈನ್ ಫ್ರಾಡ್', 'ಸ್ಕ್ಯಾಮ್', 'ಸೈಬರ್*',
  'ಸೈಬರ್', 'ಒಟಿಪಿ', 'ಆನ್‌ಲೈನ್ ವಂಚನೆ', 'ಹ್ಯಾಕ್', // Kannada (Beta)
];

// Money lent and not returned (lane 1: the loan notice).
const LOAN = [
  'lent', 'lend', 'loan', 'borrowed', 'borrow', 'udhaar', 'udhar', 'udhari', 'udhaari', 'karz', 'karza', 'karja', 'qarz',
  'उधार', 'उधारी', 'कर्ज', 'कर्ज़', 'क़र्ज़', 'कर्जा',
  'उसने पैसे', 'उसनवार', 'हातउसने', 'हात उसने', 'उसनी',
  'అప్పు', 'అప్పుగా', 'లోన్', 'చేబదులు',
  'ಸಾಲ', 'ಸಾಲವನ್ನು', 'ಸಾಲವಾಗಿ', 'ಕೈಸಾಲ', 'ಲೋನ್', // Kannada (Beta)
];
const PERSON = [
  'friend', 'relative', 'cousin', 'brother', 'sister', 'colleague', 'neighbour', 'neighbor', 'uncle', 'dost', 'yaar', 'rishtedar',
  'दोस्त', 'मित्र', 'रिश्तेदार', 'भाई', 'बहन', 'पड़ोसी', 'सहकर्मी', 'मित्राला', 'नातेवाईक', 'शेजारी',
  'స్నేహితుడు', 'స్నేహితుడికి', 'ఫ్రెండ్', 'బంధువు', 'అన్న', 'తమ్ముడు', 'పక్కింటి',
  'ಸ್ನೇಹಿತ*', 'ಗೆಳೆಯ*', 'ಗೆಳತಿ*', 'ಫ್ರೆಂಡ್*', 'ಸಂಬಂಧಿ*', 'ಸಹೋದ್ಯೋಗಿ*',
];
const GAVE = ['gave', 'given', 'diye', 'diya', 'दिए', 'दिये', 'दिया', 'दिले', 'दिली', 'ఇచ్చాను', 'ఇచ్చా', 'ఇచ్చిన', 'ಕೊಟ್ಟೆ', 'ಕೊಟ್ಟಿದ್ದೆ', 'ಕೊಟ್ಟಿದ್ದೇನೆ', 'ಕೊಟ್ಟಿದ್ದೀನಿ'];

// Lane 2: problems that need a lawyer (no draft; a consultation summary instead).
const CATEGORIES = {
  cheque: ['cheque bounce', 'check bounce', 'cheque bounced', 'cheque dishonour', 'चेक बाउंस', 'चेक बाऊन्स', 'धनादेश अनादर', 'చెక్ బౌన్స్', 'ಚೆಕ್ ಬೌನ್ಸ್', 'ಚೆಕ್ಕು ಬೌನ್ಸ್'],
  property: [
    'land', 'plot', 'property', 'zameen', 'jameen', 'encroach', 'encroachment', 'possession', 'kabza', 'registry', 'builder',
    'जमीन', 'ज़मीन', 'प्लॉट', 'संपत्ति', 'जायदाद', 'कब्जा', 'कब्ज़ा', 'रजिस्ट्री', 'बिल्डर', 'जागा', 'मालमत्ता', 'भूखंड',
    'భూమి', 'ఆస్తి', 'స్థలం', 'ప్లాట్', 'బిల్డర్', 'కబ్జా',
    'ಜಮೀನ*', 'ಆಸ್ತಿ*', 'ನಿವೇಶನ*', 'ಒತ್ತುವರಿ*', 'ಭೂಮಿ', 'ಭೂಮಿಯ*', 'ಬಿಲ್ಡರ್*',
  ],
  family: [
    'divorce', 'talaq', 'marriage', 'husband', 'wife', 'dowry', 'maintenance', 'custody', 'alimony', 'sasural', 'pati', 'patni',
    'तलाक', 'शादी', 'पति', 'पत्नी', 'दहेज', 'गुज़ारा', 'गुजारा', 'ससुराल', 'घटस्फोट', 'नवरा', 'बायको', 'हुंडा', 'सासर', 'पोटगी',
    'విడాకులు', 'భర్త', 'భార్య', 'కట్నం', 'పెళ్లి', 'అత్తగారు',
    'ಗಂಡ', 'ಗಂಡನ*', 'ಹೆಂಡತಿ*', 'ಪತ್ನಿ*', 'ವಿಚ್ಛೇದನ*', 'ಡಿವೋರ್ಸ್*', 'ವರದಕ್ಷಿಣೆ*', 'ಜೀವನಾಂಶ*', 'ಮದುವೆ*',
  ],
  employment: [
    'salary', 'wages', 'job', 'employer', 'company', 'fired', 'terminated', 'boss', 'pf', 'gratuity', 'office', 'overtime', 'tankhwah',
    'तनख्वाह', 'वेतन', 'सैलरी', 'नौकरी', 'कंपनी', 'पगार', 'नोकरी', 'कामावरून',
    'జీతం', 'ఉద్యోగం', 'కంపెనీ', 'బాస్',
    'ಸಂಬಳ*', 'ವೇತನ*', 'ಉದ್ಯೋಗ*', 'ಕೆಲಸದಿಂದ', 'ಕಂಪನಿ*', 'ಕಂಪೆನಿ*',
  ],
  consumer: [
    'consumer', 'product', 'defective', 'warranty', 'guarantee', 'order', 'delivery', 'seller', 'shop', 'shopkeeper', 'amazon',
    'flipkart', 'service centre', 'service center', 'dukaan', 'dukan', 'kharab',
    'ग्राहक', 'खराब', 'वारंटी', 'गारंटी', 'ऑर्डर', 'डिलीवरी', 'दुकानदार', 'दुकान', 'विक्रेता', 'वॉरंटी',
    'వినియోగదారు', 'వారంటీ', 'ఆర్డర్', 'డెలివరీ', 'షాప్', 'దుకాణం',
    'ಗ್ರಾಹಕ*', 'ವಾರಂಟಿ*', 'ಆರ್ಡರ್*', 'ಡೆಲಿವರಿ*', 'ಅಂಗಡಿ*',
  ],
};
// EWS, income, caste and similar certificates: Arzi cannot issue them. Lane 2 with
// an explanation (and the name affidavit offered), never a plain refusal.
const CERTIFICATE = [
  'income certificate', 'caste certificate', 'domicile certificate', 'non creamy layer',
  'non-creamy layer', 'obc certificate', 'sc certificate', 'st certificate', 'jati praman', 'aay praman', 'income proof certificate',
  'आय प्रमाण पत्र', 'आय प्रमाणपत्र', 'जाति प्रमाण पत्र', 'जाति प्रमाणपत्र', 'अधिवास प्रमाणपत्र', 'निवास प्रमाण पत्र',
  'उत्पन्न दाखला', 'उत्पन्नाचा दाखला', 'जातीचा दाखला', 'जात प्रमाणपत्र', 'अधिवास दाखला', 'नॉन क्रिमीलेयर', 'नॉन-क्रिमीलेयर',
  'ఆదాయ ధృవీకరణ', 'ఆదాయ సర్టిఫికెట్', 'కుల ధృవీకరణ', 'కుల సర్టిఫికెట్', 'నివాస ధృవీకరణ',
  'ಆದಾಯ ಪ್ರಮಾಣ', 'ಜಾತಿ ಪ್ರಮಾಣ', 'ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ', 'ಆದಾಯ ಸರ್ಟಿಫಿಕೇಟ್', 'ಜಾತಿ ಸರ್ಟಿಫಿಕೇಟ್',
];
export const CONSULT_CATEGORIES = [...Object.keys(CATEGORIES), 'certificate', 'other'];

const DEPOSIT = [
  'deposit', 'security', 'advance', 'security money', 'caution money',
  'jama', 'jamaa', 'amanat', 'anamat', 'bayana',
  'जमा', 'डिपॉजिट', 'डिपोजिट', 'सिक्योरिटी', 'सिक्युरिटी', 'एडवांस', 'एडव्हान्स', 'अमानत', 'बयाना',
  'अनामत', 'ठेव', 'डिपॉझिट',
  'డిపాజిట్', 'డిపాజిట్టు', 'అడ్వాన్స్', 'అడ్వాన్సు', 'సెక్యూరిటీ', 'సెక్యూరిటీ డిపాజిట్',
  'ಡೆಪಾಸಿಟ್*', 'ಡಿಪಾಸಿಟ್*', 'ಠೇವಣಿ*', 'ಅಡ್ವಾನ್ಸ್*',
  'ಡೆಪಾಸಿಟ್', 'ಡಿಪಾಸಿಟ್', 'ಠೇವಣಿ', 'ಮುಂಗಡ', 'ಅಡ್ವಾನ್ಸ್', 'ಸೆಕ್ಯುರಿಟಿ', // Kannada (Beta)
];
// Words a family's routing shares with deposits ("advance" in several scripts).
const DEPOSIT_LIKE = new Set(['advance', 'एडवांस', 'एडव्हान्स', 'అడ్వాన్స్', 'ಅಡ್ವಾನ್ಸ್', 'ಮುಂಗಡ']);
const LANDLORD = [
  'landlord', 'landlady', 'owner', 'house owner', 'pg', 'hostel', 'flat', 'room', 'rent', 'kiraya', 'makan malik',
  'malik', 'मकान मालिक', 'मालिक', 'किराया', 'किराए', 'पीजी', 'हॉस्टल', 'घरमालक', 'मालक', 'भाडे', 'खोली',
  'యజమాని', 'ఇంటి యజమాని', 'ఓనర్', 'ఇంటి ఓనర్', 'అద్దె', 'పీజీ', 'హాస్టల్', 'రూమ్',
  'ಮಾಲೀಕ*', 'ಮಾಲಿಕ*', 'ಓನರ್*', 'ಬಾಡಿಗೆ*',
  'ಮಾಲೀಕ', 'ಮಾಲೀಕರು', 'ಮನೆ ಮಾಲೀಕ', 'ಓನರ್', 'ಬಾಡಿಗೆ', 'ಪಿಜಿ', 'ಹಾಸ್ಟೆಲ್', 'ರೂಮ್', // Kannada (Beta)
];
const MONEY_BACK = [
  'return', 'returned', 'refund', 'back', 'wapas', 'vapas', 'waapas', 'lautaya', 'diya nahi', 'not given', 'paise',
  'वापस', 'लौटाया', 'लौटा', 'पैसे', 'परत', 'दिले नाही', 'दिलेले नाही',
  'తిరిగి', 'ఇవ్వలేదు', 'ఇవ్వడం లేదు', 'డబ్బులు', 'డబ్బు',
  'ಕೊಡುತ್ತಿಲ್ಲ', 'ಕೊಡ್ತಿಲ್ಲ', 'ಹಣವನ್ನು', 'ವಾಪಾಸ್',
  'ಹಿಂದಿರುಗಿಸಿಲ್ಲ', 'ವಾಪಸ್', 'ಕೊಟ್ಟಿಲ್ಲ', 'ಹಣ', 'ದುಡ್ಡು', // Kannada (Beta)
];

// Any word about money or getting it back (see noStory.js).
export const MONEY_WORDS = [...MONEY_STORY, ...MONEY_BACK, 'money', 'paisa', 'rupees', 'rupee', 'payment', 'पैसा', 'पैसों', 'रुपये', 'रुपए', 'रुपया', 'రూపాయలు', 'ರೂಪಾಯಿ*', 'ಹಣ*'];

// Sorts what the citizen said into one of three lanes:
//   lane 1 (Arzi drafts):     'deposit' | 'loan' | a family id from shared/src/families/ ('owed': money owed)
//   lane 2 (needs a lawyer):  'other' + category property | family | employment | cheque | consumer | other
//   lane 3 (stop, helplines): 'emergency' (violence, threats) | 'cyber' (online fraud)
// Returns { intent, category? }; 'empty' when nothing was said.
export function detectIntent(heard) {
  const text = unmishear(heard);
  const norm = normalize(text);
  const tokens = tokenize(text);
  if (tokens.length === 0) return { intent: 'empty' };
  const has = (list) => hasAny(tokens, norm, list);
  if (soundsUrgent(text)) return { intent: 'emergency' };
  if (has(CYBER)) return { intent: 'cyber' };
  // EWS: Arzi drafts the EWS income-and-assets self-declaration (an affidavit family).
  // Checked before certificates; income, caste and other certificates stay in lane 2.
  const early = FAMILIES.find((f) => f.routing.beforeCertificate && has(f.routing.any));
  if (early) return { intent: early.id };
  if (has(CERTIFICATE)) return { intent: 'other', category: 'certificate' };
  if (has(CATEGORIES.cheque)) return { intent: 'other', category: 'cheque' };
  // Families from data files. `routing.all`: a word from each list; money owed: a
  // `context` word and an `unpaid` word.
  // (A family with only `any` words, like the EWS affidavit, matches on those alone.)
  const matches = (f) => {
    if (f.routing.any && has(f.routing.any)) return true;
    const lists = f.routing.all ?? (f.routing.context ? [f.routing.context, f.routing.unpaid] : null);
    return Boolean(lists) && lists.every((list) => has(list));
  };
  // An affidavit story ("my name is different on my documents") is not about money:
  // it is checked before deposits and loans.
  const affidavit = FAMILIES.find((f) => f.type === 'affidavit' && matches(f));
  if (affidavit) return { intent: affidavit.id };
  const family = FAMILIES.find((f) => f.type !== 'affidavit' && matches(f));
  // Deposit words ("advance", "jama") stay a deposit, unless the story also names
  // something else that is owed (a booking, a fee, a salary…) and no landlord or PG.
  const otherOwed = family && has(family.routing.context.filter((w) => !DEPOSIT.includes(w) && !DEPOSIT_LIKE.has(w)));
  if (has(DEPOSIT) && !(otherOwed && !has(LANDLORD))) return { intent: 'deposit' };
  if (has(LOAN)) return { intent: 'loan' };
  if (has(LANDLORD) && has(MONEY_BACK)) return { intent: 'deposit' };
  if (has(PERSON) && has(GAVE) && has(MONEY_BACK)) return { intent: 'loan' };
  // Property and family disputes stay with a lawyer (lane 2), even when money is involved.
  const dispute = ['property', 'family'].find((c) => has(CATEGORIES[c]));
  if (family && !dispute) return { intent: family.id };
  const category = dispute ?? Object.keys(CATEGORIES).find((c) => has(CATEGORIES[c])) ?? 'other';
  return { intent: 'other', category };
}

export const LANE = { deposit: 1, loan: 1, ...Object.fromEntries(FAMILIES.map((f) => [f.id, 1])), other: 2, emergency: 3, cyber: 3 };
export const laneOf = (intent) => LANE[intent] ?? 2;

// Violence or threats in any answer: stop and show the helplines.
export function isEmergency(text) {
  return soundsUrgent(text);
}

// "Speak in Marathi", "हिंदी में बोलो", "मराठीत बोला", "English please" → 'mr' | 'hi' | 'en' | null.
const LANGUAGE_NAMES = {
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'हिंदीत', 'हिंदीमध्ये'],
  mr: ['marathi', 'मराठी', 'मराठीत', 'मराठीमध्ये', 'मराठीमें'],
  en: ['english', 'angrezi', 'इंग्लिश', 'अंग्रेजी', 'इंग्रजी', 'इंग्रजीत', 'इंग्लिशमध्ये', 'ఇంగ్లీష్', 'ఇంగ్లీషు', 'ఇంగ్లీషులో'],
  te: ['telugu', 'तेलुगु', 'తెలుగు', 'తెలుగులో'],
};
const SWITCH_WORDS = [
  'speak', 'talk', 'say', 'language', 'please', 'in', 'switch', 'change',
  'bolo', 'boliye', 'baat', 'mein', 'me', 'bhasha', 'karo',
  'बोलो', 'बोलिए', 'बोलिये', 'बात', 'में', 'मे', 'भाषा', 'करो', 'कीजिए',
  'बोला', 'बोल', 'बोलणे', 'मध्ये', 'भाषेत', 'करा',
  'మాట్లాడు', 'మాట్లాడండి', 'చెప్పండి', 'భాష', 'భాషలో',
];

export function detectLanguageSwitch(text) {
  const norm = normalize(text);
  const tokens = tokenize(text);
  if (tokens.length === 0) return null;
  const found = Object.entries(LANGUAGE_NAMES).filter(([, names]) => hasAnyStem(tokens, norm, names));
  if (found.length !== 1) return null;
  // A short utterance ("Marathi", "मराठीत") or one with a "speak/in" word counts.
  if (tokens.length <= 2 || hasAny(tokens, norm, SWITCH_WORDS)) return found[0][0];
  return null;
}

// Answer to "Did you understand this document and do you agree?"
//   'agree' | 'no' | 'english' (read the English notice) | 'repeat' (read again) | null
const CONSENT_AGREE = [
  'yes', 'agree', 'i agree', 'understood', 'i understand', 'ok', 'okay',
  'haan', 'ha', 'ji', 'sahmat', 'samajh gaya', 'samajh gayi', 'samjha', 'samjhi', 'manzoor', 'theek hai',
  'हाँ', 'हां', 'जी', 'सहमत', 'समझ', 'समझ गया', 'समझ गई', 'समझ गयी', 'मंजूर', 'मंज़ूर', 'ठीक है',
  'हो', 'होय', 'समजले', 'समजलं', 'मान्य', 'मंजूर आहे', 'सहमत आहे',
  'అవును', 'అర్థమైంది', 'అంగీకరిస్తున్నాను', 'అంగీకరిస్తాను', 'సమ్మతమే', 'సరే', 'ఒప్పుకుంటున్నాను',
  'ಹೌದು', 'ಅರ್ಥವಾಯಿತು', 'ಒಪ್ಪುತ್ತೇನೆ', 'ಒಪ್ಪಿಗೆ', 'ಸರಿ', // Kannada (Beta)
];
const CONSENT_NO = [
  'no', 'not', 'disagree', "don't", 'nahi', 'nahin', 'na', 'नहीं', 'नही', 'ना', 'नाही', 'नको', 'असहमत',
  'లేదు', 'కాదు', 'వద్దు', 'కాలేదు', 'ఒప్పుకోను', 'అంగీకరించను',
  'ಇಲ್ಲ', 'ಬೇಡ', 'ಒಪ್ಪುವುದಿಲ್ಲ', 'ಅರ್ಥವಾಗಲಿಲ್ಲ', // Kannada (Beta)
];
const CONSENT_ENGLISH = [
  'english', 'angrezi', 'angreji', 'अंग्रेजी', 'अंग्रेज़ी', 'इंग्लिश', 'इंग्रजी', 'इंग्रजीत', 'ఇంగ్లీష్', 'ఇంగ్లీషు', 'ఆంగ్లం', 'ಇಂಗ್ಲಿಷ್', 'ಆಂಗ್ಲ',
];
const CONSENT_REPEAT = [
  'again', 'repeat', 'once more', 'phir se', 'dobara', 'fir se', 'फिर से', 'दोबारा', 'पुन्हा', 'परत ऐका', 'परत सांगा',
  'మళ్ళీ', 'మళ్లీ', 'ఇంకోసారి', 'మరోసారి',
  'ಮತ್ತೆ', 'ಇನ್ನೊಮ್ಮೆ', 'ಮತ್ತೊಮ್ಮೆ', // Kannada (Beta)
];

export function parseConsent(text) {
  const norm = normalize(text);
  const tokens = tokenize(text);
  if (tokens.length === 0) return null;
  if (hasAnyStem(tokens, norm, CONSENT_ENGLISH)) return 'english';
  if (hasAny(tokens, norm, CONSENT_REPEAT)) return 'repeat';
  if (hasAny(tokens, norm, CONSENT_NO)) return 'no'; // "samajh nahi aaya", "not agree"
  if (hasAny(tokens, norm, CONSENT_AGREE)) return 'agree';
  return null;
}

// During the summary: "change the amount", "naam galat hai", "रक्कम बदला" → field id or null.
const FIELD_WORDS = {
  name: ['name', 'naam', 'नाम', 'नाव', 'spelling', 'పేరు', 'ಹೆಸರ*'],
  address: ['address', 'pata', 'patta', 'पता', 'पत्ता', 'एड्रेस', 'ऍड्रेस', 'చిరునామా', 'అడ్రస్', 'ವಿಳಾಸ*', 'ಅಡ್ರೆಸ್*'],
  landlord: [
    'landlord', 'owner', 'malik', 'makan malik', 'मालिक', 'मकान मालिक', 'मालक', 'घरमालक', 'मालकाचे', 'मालकाचा',
    'యజమాని', 'ఓనర్', 'ಮಾಲೀಕ*', 'ಮಾಲಿಕ*', 'ಓನರ್*',
  ],
  amount: [
    'amount', 'money', 'deposit', 'rakam', 'raqam', 'rashi', 'paise', 'paisa', 'rupees', 'रकम', 'राशि', 'पैसे', 'रुपये',
    'रक्कम', 'जमा', 'डिपॉजिट', 'अनामत', 'మొత్తం', 'డబ్బు', 'రూపాయలు', 'డిపాజిట్',
    'ಮೊತ್ತ*', 'ಹಣ', 'ದುಡ್ಡು', 'ರೂಪಾಯಿ*', 'ಡೆಪಾಸಿಟ್*',
  ],
  movedOut: [
    'moved', 'move out', 'vacate', 'vacated', 'left', 'shift', 'khali', 'chhoda', 'खाली', 'छोड़ा', 'छोडा', 'सोडले', 'सोडली',
    'सोडलं', 'ఖాళీ', 'వదిలిన', 'వదిలేసిన', 'ಖಾಲಿ', 'ಬಿಟ್ಟ*',
  ],
  due: ['due', 'pending', 'kab se', 'baaki', 'baki', 'बाकी', 'कब से', 'पासून', 'थकीत', 'బాకీ', 'పెండింగ్', 'ఎప్పటి నుంచి', 'ಬಾಕಿ*', 'ಯಾವಾಗಿನಿಂದ'],
  // loan notice
  other: [
    'borrower', 'friend', 'relative', 'his', 'her', 'their', 'him', 'uska', 'uske', 'unka', 'unke', 'dost',
    'उसका', 'उसके', 'उनका', 'उनके', 'दोस्त', 'मित्र', 'रिश्तेदार', 'त्याचा', 'त्याचे', 'त्यांचा', 'त्यांचे',
    'వారి', 'అతని', 'ఆమె', 'స్నేహితుడు',
    'ಅವರ', 'ಅವನ', 'ಅವಳ', 'ಪಡೆದವರ', 'ಸ್ನೇಹಿತ*', 'ಗೆಳೆಯ*',
  ],
  given: ['gave', 'given', 'lent', 'diye', 'diya', 'दिए', 'दिया', 'दिले', 'दिल्याची', 'ఇచ్చిన', 'ఇచ్చాను', 'ಕೊಟ್ಟ'],
  promise: ['promise', 'promised', 'wada', 'vaada', 'वादा', 'वायदा', 'वचन', 'ठरलेली', 'మాట', 'హామీ', 'ಭರವಸೆ*', 'ಹಿಂದಿರುಗಿಸ*'],
  payment: ['cash', 'upi', 'bank', 'cheque', 'paid', 'mode', 'नकद', 'यूपीआई', 'बैंक', 'कैसे', 'रोख', 'कसे', 'నగదు', 'యూపీఐ', 'ఎలా', 'ನಗದು', 'ಯುಪಿಐ', 'ಬ್ಯಾಂಕ್*', 'ಚೆಕ್*', 'ಹೇಗೆ'],
};

// kind: 'deposit' (default) | 'loan' | a family id.
export function detectFieldToChange(text, kind = 'deposit') {
  const norm = normalize(text);
  const tokens = tokenize(text);
  const has = (k) => hasAny(tokens, norm, FIELD_WORDS[k]);
  const family = FAMILIES.find((f) => f.id === kind);
  if (family?.type === 'affidavit') {
    const w = family.changeWords;
    const fam = (k) => hasAny(tokens, norm, w[k] ?? []);
    const byType = (type) => family.fields.filter((f) => f.type === type);
    if (fam('language')) return byType('language')[0]?.id ?? null;
    if (fam('relative')) return byType('relative')[0]?.id ?? null;
    if (fam('age')) return byType('age')[0]?.id ?? null;
    if (fam('purpose')) return 'purpose';
    if (fam('place')) return 'place';
    if (fam('state')) return byType('text').find((f) => f.id === 'state')?.id ?? null;
    if (fam('income')) return byType('amount')[0]?.id ?? null;
    if (fam('variant')) return 'variantName';
    if (fam('document')) return null; // which document? Arzi asks
    if (has('address')) return family.roles.fromAddress;
    if (has('name')) return family.roles.fromName;
    return null;
  }
  if (family) {
    // Field words come from the family's data file; names and addresses use the shared words.
    const w = family.changeWords;
    const fam = (k) => hasAny(tokens, norm, w[k] ?? []);
    const other = fam('other') || has('other') || has('landlord');
    const byType = (type) => family.fields.filter((f) => f.type === type);
    if (fam('owedPromise')) return byType('note')[0]?.id ?? null;
    if (fam('owedReason')) return byType('text')[0]?.id ?? null;
    if (has('payment') && !has('amount')) return byType('payment')[0]?.id ?? null;
    if (has('amount')) return family.roles.amount;
    if (fam('owedDate') || has('due') || has('given') || has('movedOut')) return byType('date')[0]?.id ?? null;
    if (has('address')) return other ? family.roles.toAddress : family.roles.fromAddress;
    if (has('name')) return other ? family.roles.toName : family.roles.fromName;
    return null;
  }
  if (kind === 'loan') {
    const other = has('other') || has('landlord');
    if (has('payment') && !has('amount')) return 'paymentMode';
    if (has('amount')) return 'loanAmount';
    if (has('promise') || has('due')) return 'promisedDate';
    if (has('given')) return 'loanDate';
    if (has('address')) return other ? 'borrowerAddress' : 'lenderAddress';
    if (has('name')) return other ? 'borrowerName' : 'lenderName';
    return null;
  }
  const landlord = has('landlord');

  if (has('amount')) return 'depositAmount';
  if (has('movedOut')) return 'movedOutDate';
  if (has('due')) return 'dueDate';
  if (has('address')) return landlord ? 'landlordAddress' : 'tenantAddress';
  if (has('name')) return landlord ? 'landlordName' : 'tenantName';
  return null; // "change the date" alone is ambiguous: Arzi asks which one
}
