// Does an answer to "What is your address?" look like an address?
//   'ok'     clearly one: keep it, no extra question
//   'unsure' may be one (a small village, a half address, a full sentence): read it back, Yes / No
//   'no'     clearly something else ("I don't know", "I lent money…", "hello"): ask again
// Doubt is never refused: India has many addresses without a number, a road or a pincode.
// Only words about something else AND nothing that looks like a place is a "no".
import { normalize, tokenize, hasAny } from './normalize.js';
import { findPincode } from './pincode.js';

// A part of an address on its own ("*" = starts with, for Indian-language endings).
const PLACE = [
  'road', 'rd', 'street', 'st', 'lane', 'gali', 'galli', 'marg', 'nagar', 'colony', 'society', 'apartment', 'apartments', 'apt', 'building', 'bldg',
  'tower', 'towers', 'residency', 'heights', 'enclave', 'layout', 'sector', 'phase', 'block', 'ward', 'cross', 'chowk', 'circle', 'bazar', 'bazaar',
  'market', 'village', 'gaon', 'post', 'taluka', 'taluk', 'tehsil', 'district', 'dist', 'mandal', 'survey', 'pg', 'hostel', 'near', 'opposite', 'opp', 'behind',
  'मार्ग*', 'रोड*', 'सड़क', 'गली*', 'गल्ली*', 'नगर*', 'कॉलोनी*', 'कॉलनी*', 'सोसाइटी*', 'सोसायटी*', 'अपार्टमेंट*', 'बिल्डिंग*', 'इमारत*', 'सेक्टर*', 'फेज*', 'ब्लॉक*', 'वार्ड*',
  'वॉर्ड*', 'चौक*', 'बाजार*', 'गांव', 'गाव*', 'ग्राम', 'पोस्ट', 'तालुका*', 'तहसील*', 'जिला', 'जिल्हा', 'सर्वे', 'सर्व्हे', 'पीजी', 'हॉस्टल', 'पेठ*', 'पास', 'जवळ', 'रस्ता', 'रस्त्या*',
  'రోడ్*', 'రోడ్డు*', 'వీధి*', 'నగర్*', 'కాలనీ*', 'సొసైటీ*', 'అపార్ట్‌మెంట్*', 'అపార్ట్మెంట్*', 'బిల్డింగ్*', 'సెక్టార్*', 'ఫేజ్*', 'బ్లాక్*', 'వార్డు*', 'గ్రామం', 'గ్రామ', 'మండలం', 'జిల్లా', 'సర్వే', 'పీజీ', 'హాస్టల్', 'దగ్గర', 'చౌక్',
  'ರಸ್ತೆ*', 'ರೋಡ್*', 'ಬೀದಿ*', 'ನಗರ*', 'ಕಾಲೋನಿ*', 'ಕಾಲನಿ*', 'ಸೊಸೈಟಿ*', 'ಅಪಾರ್ಟ್ಮೆಂಟ್*', 'ಅಪಾರ್ಟ್‌ಮೆಂಟ್*', 'ಕಟ್ಟಡ*', 'ಸೆಕ್ಟರ್*', 'ಹಂತ*', 'ಬ್ಲಾಕ್*', 'ವಾರ್ಡ್*', 'ಲೇಔಟ್*', 'ಬಡಾವಣೆ*', 'ಕ್ರಾಸ್*', 'ಗ್ರಾಮ*', 'ಹಳ್ಳಿ*', 'ತಾಲೂಕು*', 'ತಾಲ್ಲೂಕು*', 'ಜಿಲ್ಲೆ*', 'ಸರ್ವೆ', 'ಪಿಜಿ', 'ಹಾಸ್ಟೆಲ್', 'ಹತ್ತಿರ',
];
// "Shivajinagar", "Rampura", "ಮಲ್ಲೇಶ್ವರನಗರ"…
const PLACE_END = /(?:nagar|nagara|wadi|gaon|puram|pura|halli|palya|pally|palli|peth|abad|नगर|वाडी|गांव|गाव|पुर|पूर|पुरम|बाद|నగర్|పల్లి|పురం|పేట|పేట్|బాద్|ನಗರ|ಹಳ್ಳಿ|ಪುರ|ಪಾಳ್ಯ|ಪೇಟೆ)$/u;
// Big cities and how speech engines spell them.
const CITY = [
  'pune', 'mumbai', 'nagpur', 'nashik', 'thane', 'latur', 'kolhapur', 'delhi', 'noida', 'gurgaon', 'gurugram', 'bengaluru', 'bangalore', 'mysuru', 'mysore', 'hubli',
  'mangaluru', 'belagavi', 'bidar', 'hyderabad', 'secunderabad', 'warangal', 'vijayawada', 'visakhapatnam', 'vizag', 'guntur', 'tirupati', 'chennai', 'coimbatore', 'kolkata',
  'ahmedabad', 'surat', 'vadodara', 'jaipur', 'jodhpur', 'kota', 'lucknow', 'kanpur', 'varanasi', 'agra', 'patna', 'ranchi', 'bhopal', 'indore', 'raipur', 'bhubaneswar',
  'kochi', 'goa', 'chandigarh', 'ludhiana', 'amritsar', 'dehradun', 'guwahati',
  'पुणे*', 'पुने', 'पुण्या*', 'मुंबई*', 'नागपुर', 'नागपूर*', 'नाशिक*', 'ठाणे', 'लातूर*', 'कोल्हापूर*', 'दिल्ली', 'नोएडा', 'गुड़गांव', 'जयपुर', 'लखनऊ', 'कानपुर', 'वाराणसी', 'पटना', 'भोपाल', 'इंदौर', 'हैदराबाद', 'बेंगलुरु', 'बैंगलोर',
  'పుణె', 'పూణే', 'ముంబై', 'హైదరాబాద్*', 'సికింద్రాబాద్*', 'వరంగల్*', 'విజయవాడ*', 'విశాఖపట్నం*', 'గుంటూరు*', 'తిరుపతి*', 'లాతూర్', 'బెంగళూరు*',
  'ಬೆಂಗಳೂರ*', 'ಮೈಸೂರ*', 'ಹುಬ್ಬಳ್ಳಿ*', 'ಮಂಗಳೂರ*', 'ಬೆಳಗಾವಿ*', 'ಬೀದರ್*', 'ಪುಣೆ*', 'ಮುಂಬೈ*', 'ಹೈದರಾಬಾದ್*',
];
// A kind of home: part of an address only with its number ("Flat 7", not "my house is big").
const UNIT = [
  'flat', 'house', 'room', 'plot', 'door', 'shop', 'floor', 'number', 'no', 'makan', 'makaan', 'ghar', 'kamra',
  'फ्लैट', 'फ्लॅट', 'मकान', 'घर', 'कमरा', 'खोली', 'प्लॉट', 'दुकान', 'मंजिल', 'नंबर', 'क्रमांक',
  'ఫ్లాట్', 'ఇల్లు', 'రూమ్', 'ప్లాట్', 'నంబర్', 'ಫ್ಲಾಟ್', 'ಮನೆ', 'ರೂಮ್', 'ಕೊಠಡಿ', 'ಪ್ಲಾಟ್', 'ಸೈಟ್', 'ನಂಬರ್',
];
// Clearly about something else.
const NOT_ADDRESS = [
  "don't know", 'do not know', 'dont know', 'not sure', 'no idea', 'hello', 'what', 'why', 'how', 'who', 'money', 'rupees', 'rupee', 'lent', 'loan', 'refund', 'salary',
  'deposit', 'thank you', 'thanks', 'testing', 'mic test', 'please help', 'help me', 'can you', 'i want', 'i need', 'i think', 'speak', 'repeat', 'say again',
  'pata nahi', 'nahi pata', 'malum nahi', 'mahit nahi', 'paise', 'paisa', 'namaste', 'kya', 'kyun',
  'पता नहीं', 'नहीं पता', 'मालूम नहीं', 'पैसे', 'पैसा', 'रुपये', 'रुपए', 'उधार', 'नमस्ते', 'हेलो', 'हैलो', 'धन्यवाद', 'क्या', 'क्यों', 'माहीत नाही', 'माहित नाही', 'नमस्कार', 'काय',
  'తెలియదు', 'డబ్బు', 'డబ్బులు', 'రూపాయలు', 'అప్పు', 'నమస్కారం', 'నమస్తే', 'హలో', 'ధన్యవాదాలు', 'ఏమిటి', 'ఎందుకు',
  'ಗೊತ್ತಿಲ್ಲ', 'ಹಣ', 'ದುಡ್ಡು', 'ರೂಪಾಯಿ*', 'ಸಾಲ', 'ನಮಸ್ಕಾರ', 'ಹಲೋ', 'ಧನ್ಯವಾದ*', 'ಏನು', 'ಯಾಕೆ',
];
// A sentence, not an address: read it back even when it names a place.
const SENTENCE = [
  'is', 'was', 'has', 'have', 'had', 'not', 'he', 'she', 'they', 'him', 'because', 'but', 'will', 'went', 'going', 'gave', 'took', 'said', 'returned', 'hai', 'tha', 'nahi',
  'नहीं', 'नाही', 'लेकिन', 'क्योंकि', 'पण', 'లేదు', 'కానీ', 'ಇಲ್ಲ', 'ಆದರೆ',
];

export function addressCheck(text) {
  const tokens = tokenize(text);
  const norm = normalize(text);
  const has = (list) => hasAny(tokens, norm, list);
  const words = tokens.filter((w) => /\p{L}/u.test(w));
  const place =
    has(PLACE) || has(CITY) || words.some((w) => PLACE_END.test(w)) || Boolean(findPincode(text)?.ok) || (has(UNIT) && tokens.some((w) => /\d/.test(w)));
  if (has(NOT_ADDRESS)) return place ? 'unsure' : 'no';
  return place && tokens.length >= 3 && words.length >= 2 && !has(SENTENCE) ? 'ok' : 'unsure';
}
