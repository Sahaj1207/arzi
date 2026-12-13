// "Tell me your problem": is there a problem in these words at all?
// Background noise becomes "you" or "thank you for watching" in speech recognition, and
// people ask "so, what should I do now?". Neither is a case: Arzi asks again instead of
// guessing "someone owes you money" or sending it to a lawyer.
// Only used when no routing word was found, so a real story is never held back by it.
// Word lists in hi/mr/te/kn are AI-written, unchecked.
import { normalize, tokenize, hasAny } from './parse/normalize.js';
import { detectIntent, MONEY_WORDS } from './intent.js';

// What speech recognition invents for silence (whole answer).
const INVENTED = /thank(?:s| you) (?:so much |very much )?for watching|subtitles? by|amara\.org|subscribe|like and share|देखने के लिए धन्यवाद|सब्सक्राइब/;

const FILLER = new Set(
  `a an the and or but so then now okay ok well um umm uh uhh hmm hm mm oh ah er ya yeah yes no not hey hi hello namaste namaskar bye goodbye
  i i'm im me my mine you your yours u we us our it its it's this that these those there here is are am was were be been do does did done don't dont
  can could will would shall should may might must have has had what what's whats when where who why how which to of in on at for with from by as if
  please sorry sir madam mam bro thank thanks welcome good morning afternoon evening night fine great nice very just only also again next start started begin ready
  say said saying speak speaking talk talking tell telling hear hearing listen listening know understand understood think want need like get go going come let lets let's
  something anything nothing one thing help use work working test testing check mic arzi
  main mai mujhe mera meri kya kaise kaha kahan kab kyun kyu hai hain ho tha ab aage kar karu karna karoon karun chahiye bolo bolna batao bataiye aap ap ji haan nahi nahin theek thik accha acha toh to phir
  मैं मै मुझे मुझको मेरा मेरी मेरे हम हमें आप आपको आपका तुम यह ये वह वो क्या कैसे कब कहाँ कहां क्यों कौन है हैं हूँ हूं हो था थी थे अब आगे फिर तो और या में से को का की के पर भी ही बस कर करूँ करूं करना करें करो करते चाहिए सकते सकता सकती
  बोलो बोलूँ बोलूं बोलना बोलिए बोल बताओ बताइए बताना सुनो सुनिए जी हाँ हां नहीं ना ठीक अच्छा नमस्ते नमस्कार धन्यवाद शुक्रिया कृपया हेलो हैलो ओके मदद
  मी मला माझा माझी माझे आम्ही तुम्ही तुम्हाला हे हा ही ते तो ती काय कसे कसं कशी कधी कुठे का कोण आहे आहेत आहात आता पुढे मग आणि किंवा करू करावे करावं करायचे करायचं करा पाहिजे हवे सांगा सांगू सांग बोला बोलू ऐका हो नाही बरं बरे ठीक कृपया मदत झाल झालं
  నేను నాకు నా నన్ను మేము మీరు మీకు మీ ఇది అది ఏమి ఏంటి ఏం ఎలా ఎప్పుడు ఎక్కడ ఎందుకు ఎవరు ఉంది ఉన్నాను ఇప్పుడు తర్వాత మరి మరియు చేయాలి చెయ్యాలి చేయను చెప్పండి చెప్పాలి చెప్పు మాట్లాడాలి వినండి అవును కాదు లేదు సరే బాగుంది నమస్కారం నమస్తే ధన్యవాదాలు దయచేసి హలో సహాయం
  ನಾನು ನನಗೆ ನನ್ನ ನನ್ನನ್ನು ನಾವು ನೀವು ನಿಮಗೆ ನಿಮ್ಮ ಇದು ಅದು ಏನು ಹೇಗೆ ಯಾವಾಗ ಎಲ್ಲಿ ಯಾಕೆ ಏಕೆ ಯಾರು ಇದೆ ಈಗ ಮುಂದೆ ಮತ್ತೆ ಮತ್ತು ಮಾಡಬೇಕು ಮಾಡಲಿ ಮಾಡಿ ಹೇಳಿ ಹೇಳಬೇಕು ಹೇಳು ಮಾತನಾಡಬೇಕು ಕೇಳಿ ಹೌದು ಅಲ್ಲ ಇಲ್ಲ ಸರಿ ಚೆನ್ನಾಗಿದೆ ನಮಸ್ಕಾರ ನಮಸ್ತೆ ಧನ್ಯವಾದ ಧನ್ಯವಾದಗಳು ದಯವಿಟ್ಟು ಹಲೋ ಸಹಾಯ`
    .split(/\s+/)
    .map((w) => normalize(w)),
);

export function isNoStory(text) {
  const { intent, category } = detectIntent(text);
  if (intent === 'empty') return true;
  if (intent !== 'other' || category !== 'other') return false;
  const norm = normalize(text);
  if (INVENTED.test(norm)) return true;
  const tokens = tokenize(text);
  if (hasAny(tokens, norm, MONEY_WORDS)) return false;
  // Fewer than two different words that say something: "you", "so what should I do now".
  return new Set(tokens.filter((w) => !FILLER.has(w))).size < 2;
}
