// Demo-mode plain-language summary in the citizen's language, one point per line.
// Step 7 reads these points aloud one by one: who it is sent to, the amount
// claimed, the deadline, and what happens next.
import { getField, displayFieldValue, formatINR, familyFor } from '../index.js';
import { familySummaryPoints, affidavitSummaryPoints } from './family.js';
import { DAYS_TO_PAY } from './notice.js';
import { loanSummaryPoints } from './loanNotice.js';

const show = (id, fields, lang) => displayFieldValue(getField(id), fields[id], lang);

const TEMPLATES = {
  en: (f) => [
    `This is a legal notice from you, ${f.tenant}, to your landlord ${f.landlord}, at ${f.landlordAddress}.`,
    `It says that you paid a security deposit of ${f.amount} for ${f.premises}, that you moved out on ${f.movedOut}, and that the deposit has not been returned.`,
    `It asks the landlord to return ${f.amount}. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court.`,
    `The landlord gets ${DAYS_TO_PAY} days from receiving the notice to pay you.`,
    `If the landlord does not pay within ${DAYS_TO_PAY} days, you can file a case to get your money back. An advocate checks this notice before it is final.`,
  ],
  hi: (f) => [
    `यह आपकी, ${f.tenant} की ओर से, आपके मकान मालिक ${f.landlord} को, पता ${f.landlordAddress} पर, भेजा जाने वाला लीगल नोटिस है।`,
    `इसमें लिखा है कि आपने ${f.premises} के लिए ${f.amount} सिक्योरिटी डिपॉज़िट दिया था, आपने ${f.movedOut} को घर छोड़ा, और डिपॉज़िट अभी तक वापस नहीं मिला।`,
    `इसमें मकान मालिक से ${f.amount} लौटाने को कहा गया है। अभी इससे ज़्यादा कुछ नहीं माँगा गया है, लेकिन अगर आप कोर्ट जाते हैं तो बाद में ब्याज और कानूनी खर्च माँगने का आपका हक़ बना रहता है।`,
    `नोटिस मिलने के बाद मकान मालिक के पास पैसे लौटाने के लिए ${DAYS_TO_PAY} दिन हैं।`,
    `अगर ${DAYS_TO_PAY} दिनों में पैसे नहीं लौटाए गए, तो आप पैसे वापस पाने के लिए केस कर सकते हैं। यह नोटिस पक्का होने से पहले एक वकील इसे जाँचते हैं।`,
  ],
  mr: (f) => [
    `ही तुमच्याकडून, ${f.tenant} यांच्याकडून, तुमचे घरमालक ${f.landlord} यांना, ${f.landlordAddress} या पत्त्यावर पाठवायची कायदेशीर नोटीस आहे.`,
    `यात लिहिले आहे की तुम्ही ${f.premises} साठी ${f.amount} अनामत रक्कम दिली होती, तुम्ही ${f.movedOut} रोजी घर सोडले, आणि ती रक्कम अजून परत मिळालेली नाही.`,
    `यात घरमालकाकडे ${f.amount} परत करण्याची मागणी केली आहे. सध्या यापेक्षा जास्त काही मागितलेले नाही, पण तुम्ही कोर्टात गेलात तर नंतर व्याज आणि कायदेशीर खर्च मागण्याचा तुमचा हक्क राखून ठेवला आहे.`,
    `नोटीस मिळाल्यापासून घरमालकाकडे पैसे परत करण्यासाठी ${DAYS_TO_PAY} दिवस आहेत.`,
    `${DAYS_TO_PAY} दिवसांत पैसे परत न केल्यास, तुम्ही पैसे परत मिळवण्यासाठी केस दाखल करू शकता. ही नोटीस अंतिम होण्यापूर्वी एक वकील ती तपासतात.`,
  ],
  // Telugu: checked by a Telugu speaker (docs/telugu-review.md).
  te: (f) => [
    `ఇది మీ నుండి, ${f.tenant} నుండి, మీ ఇంటి యజమాని ${f.landlord}కు, ${f.landlordAddress} చిరునామాకు పంపే లీగల్ నోటీసు.`,
    `మీరు ${f.premises} కోసం ${f.amount} సెక్యూరిటీ డిపాజిట్ కట్టారని, ${f.movedOut}న ఇల్లు ఖాళీ చేశారని, ఆ డిపాజిట్ ఇంకా తిరిగి రాలేదని ఇందులో ఉంది.`,
    `ఇందులో యజమానిని ${f.amount} తిరిగి ఇవ్వమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది.`,
    `నోటీసు అందిన తర్వాత డబ్బు తిరిగి ఇవ్వడానికి యజమానికి ${DAYS_TO_PAY} రోజుల సమయం ఉంది.`,
    `${DAYS_TO_PAY} రోజుల్లో డబ్బు తిరిగి ఇవ్వకపోతే, మీ డబ్బు తిరిగి పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు.`,
  ],
  // Kannada (Beta): written by Claude (AI), not yet checked (docs/kannada-review.md).
  kn: (f) => [
    `ಇದು ನಿಮ್ಮಿಂದ, ${f.tenant} ಅವರಿಂದ, ನಿಮ್ಮ ಮನೆ ಮಾಲೀಕರಾದ ${f.landlord} ಅವರಿಗೆ, ${f.landlordAddress} ವಿಳಾಸಕ್ಕೆ ಕಳುಹಿಸುವ ಲೀಗಲ್ ನೋಟಿಸ್.`,
    `ನೀವು ${f.premises} ಗಾಗಿ ${f.amount} ಸೆಕ್ಯುರಿಟಿ ಡೆಪಾಸಿಟ್ ಕೊಟ್ಟಿದ್ದೀರಿ, ${f.movedOut} ರಂದು ಮನೆ ಖಾಲಿ ಮಾಡಿದ್ದೀರಿ, ಮತ್ತು ಡೆಪಾಸಿಟ್ ಇನ್ನೂ ಹಿಂದಿರುಗಿ ಬಂದಿಲ್ಲ ಎಂದು ಇದರಲ್ಲಿ ಬರೆದಿದೆ.`,
    `ಇದರಲ್ಲಿ ಮನೆ ಮಾಲೀಕರಿಗೆ ${f.amount} ಹಿಂದಿರುಗಿಸಲು ಕೇಳಲಾಗಿದೆ. ಸದ್ಯಕ್ಕೆ ಇದಕ್ಕಿಂತ ಹೆಚ್ಚು ಏನೂ ಕೇಳಿಲ್ಲ, ಆದರೆ ನೀವು ನ್ಯಾಯಾಲಯಕ್ಕೆ ಹೋದರೆ ನಂತರ ಬಡ್ಡಿ ಮತ್ತು ಕಾನೂನು ವೆಚ್ಚ ಕೇಳುವ ನಿಮ್ಮ ಹಕ್ಕು ಉಳಿಯುತ್ತದೆ.`,
    `ನೋಟಿಸ್ ತಲುಪಿದ ನಂತರ ಹಣ ಹಿಂದಿರುಗಿಸಲು ಮನೆ ಮಾಲೀಕರಿಗೆ ${DAYS_TO_PAY} ದಿನಗಳ ಸಮಯವಿದೆ.`,
    `${DAYS_TO_PAY} ದಿನಗಳಲ್ಲಿ ಹಣ ಹಿಂದಿರುಗಿಸದಿದ್ದರೆ, ನಿಮ್ಮ ಹಣವನ್ನು ಮರಳಿ ಪಡೆಯಲು ನೀವು ಪ್ರಕರಣ ದಾಖಲಿಸಬಹುದು. ಈ ನೋಟಿಸ್ ಅಂತಿಮವಾಗುವ ಮೊದಲು ಒಬ್ಬ ವಕೀಲರು ಇದನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.`,
  ],
};

// Extra facts from the citizen's story (AI mode) get their own point, right after
// the facts of the deposit, in the citizen's words and language.
const FACTS_POINT = {
  en: (x) => `It also says what you told us: ${x}.`,
  hi: (x) => `इसमें आपकी बताई ये बातें भी लिखी हैं: ${x}।`,
  mr: (x) => `यात तुम्ही सांगितलेल्या या गोष्टीही लिहिल्या आहेत: ${x}.`,
  te: (x) => `మీరు చెప్పిన ఈ విషయాలు కూడా ఇందులో ఉన్నాయి: ${x}.`,
  kn: (x) => `ನೀವು ಹೇಳಿದ ಈ ವಿಷಯಗಳೂ ಇದರಲ್ಲಿವೆ: ${x}.`,
};

// facts: [{ en, local }] (optional). kind: 'deposit' (default) | 'loan'.
export function buildSummary(fields, lang, facts = [], kind = 'deposit') {
  const l = TEMPLATES[lang] ? lang : 'en';
  const family = familyFor(kind);
  // An affidavit's read-back is bilingual and has no story facts (only confirmed details).
  if (family?.type === 'affidavit') return affidavitSummaryPoints(family, fields, l).join('\n');
  const points = family
    ? familySummaryPoints(family, fields, l)
    : kind === 'loan'
      ? loanSummaryPoints(fields, l)
      : TEMPLATES[l]({
          tenant: fields.tenantName.text,
          premises: fields.tenantAddress.text,
          landlord: fields.landlordName.text,
          landlordAddress: fields.landlordAddress.text,
          amount: formatINR(fields.depositAmount.amount),
          movedOut: show('movedOutDate', fields, l),
        });
  if (facts.length) {
    const said = facts.map((x) => (l === 'en' ? x.en : x.local).replace(/[.।\s]+$/u, '')).join('; ');
    points.splice(2, 0, (FACTS_POINT[l] ?? FACTS_POINT.en)(said));
  }
  return points.join('\n');
}
