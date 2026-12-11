// Finale Saturday (2026-12-12). Applied after every other string file.
// certificateInfo: EWS now has its own affidavit (no more "coming soon"); this line is
// only said for income, caste and similar certificates. en/hi/mr/te/kn; every other
// language uses English (Kannada written by AI, unchecked).
import { ALL_LANGUAGES } from './languages.js';

const OWN = {
  en: {
    certificateInfo: 'Arzi cannot issue certificates. Income, caste and similar certificates are issued by your tehsil, taluka or local government office.',
  },
  hi: {
    certificateInfo: 'अर्ज़ी प्रमाणपत्र जारी नहीं कर सकती। आय, जाति और ऐसे दूसरे प्रमाणपत्र आपके तहसील या स्थानीय सरकारी दफ़्तर से मिलते हैं।',
  },
  mr: {
    certificateInfo: 'अर्ज़ी दाखले देऊ शकत नाही. उत्पन्नाचा, जातीचा आणि असे इतर दाखले तुमच्या तहसील, तालुका किंवा स्थानिक सरकारी कार्यालयातून मिळतात.',
  },
  te: {
    certificateInfo: 'అర్జీ ధృవీకరణ పత్రాలు ఇవ్వలేదు. ఆదాయ, కుల వంటి ధృవీకరణ పత్రాలు మీ తహసీల్ లేదా స్థానిక ప్రభుత్వ కార్యాలయం ఇస్తుంది.',
  },
  kn: {
    certificateInfo: 'ಅರ್ಜಿ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಆದಾಯ, ಜಾತಿ ಮತ್ತು ಇಂತಹ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ನಿಮ್ಮ ತಹಶೀಲ್ದಾರ್, ತಾಲೂಕು ಅಥವಾ ಸ್ಥಳೀಯ ಸರ್ಕಾರಿ ಕಚೇರಿ ನೀಡುತ್ತದೆ.',
  },
};

export const FINALE_SAT = {};
for (const { code } of ALL_LANGUAGES) FINALE_SAT[code] = { ...OWN.en, ...(OWN[code] ?? {}) };
