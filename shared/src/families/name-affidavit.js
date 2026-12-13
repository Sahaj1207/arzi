// Document family: "Affidavit", first type: NAME AFFIDAVIT ("one and the
// same person"), for when a person's name is written differently on their
// documents (e.g. Aadhaar card vs marksheet). Added 2026-11-29. The template has
// not yet been reviewed by a notary: the UI and PDF say "Prototype only".
//
// DATA ONLY, like money-owed.js. The affidavit wording (title, deponent details,
// numbered declarations, verification) is a fixed, human-written skeleton in
// English, Hindi, Marathi and Telugu; the citizen picks the affidavit's language.
// The AI only helps fill the details from the story (each one confirmed by the
// citizen). No statutory citations, nothing invented.
//
// Privacy: Arzi never asks for Aadhaar, PAN, passport or other ID NUMBERS.
// Documents are referred to by TYPE only ("my Aadhaar card"). `noIdNumbers`
// makes the parsers strip ID-like numbers and the server refuse them.

// Document types a name can appear in. `words` are what people say, with the spellings speech
// engines write ("*" = starts with). `maybe`: what they write when they mishear it; read back, never assumed.
const DOCUMENTS = {
  aadhaar: {
    label: { en: 'Aadhaar card', hi: 'आधार कार्ड', mr: 'आधार कार्ड', te: 'ఆధార్ కార్డ్' },
    words: [
      'aadhaar*', 'aadhar*', 'adhar*', 'adhaar*', 'addhar*', 'aadar', 'adar', 'aadaar', 'a dhar', 'adharcard',
      'आधार*', 'अधार*', 'आदार', 'आद्हार', 'आधर', 'ఆధార్*', 'ఆదార్*', 'ಆಧಾರ್*', 'ಆಧಾರ', 'ಆದಾರ್*',
    ],
    maybe: ['odd hard', 'odd her', 'odd to hard', 'at heart card', 'other card', 'hard card', 'heart card', 'ardhar', 'audhar', 'udhar card', 'आज हार', 'आज़ार कार्ड', 'उधार कार्ड'],
  },
  pan: {
    label: { en: 'PAN card', hi: 'पैन कार्ड', mr: 'पॅन कार्ड', te: 'పాన్ కార్డ్' },
    words: ['pan', 'pancard', 'पैन', 'पैनकार्ड', 'पॅन', 'पॅनकार्ड', 'पान कार्ड', 'पानकार्ड', 'పాన్', 'పాన్‌కార్డ్*', 'ಪ್ಯಾನ್*', 'ಪಾನ್*'],
    maybe: ['pen card', 'ban card', 'fan card', 'pain card'],
  },
  passport: {
    label: { en: 'passport', hi: 'पासपोर्ट', mr: 'पासपोर्ट', te: 'పాస్‌పోర్ట్' },
    words: ['passport', 'pass port', 'पासपोर्ट*', 'పాస్‌పోర్ట్*', 'పాస్పోర్ట్*', 'ಪಾಸ್‌ಪೋರ್ಟ್*', 'ಪಾಸ್ಪೋರ್ಟ್*'],
  },
  marksheet: {
    label: { en: 'marksheet', hi: 'मार्कशीट', mr: 'गुणपत्रिका', te: 'మార్కుల జాబితా' },
    words: [
      'ಅಂಕಪಟ್ಟಿ*', 'ಮಾರ್ಕ್ಸ್*', 'ಮಾರ್ಕ್*',
      'marksheet', 'mark sheet', 'marks sheet', 'marks card', 'marks memo', '10th', '12th', 'ssc', 'hsc', 'board certificate',
      'मार्कशीट', 'मार्क शीट', 'अंकपत्र', 'अंकतालिका', 'गुणपत्रिका', 'मार्कशीटमध्ये', 'मार्कशीटवर', 'दसवीं', 'बारहवीं', 'दहावी', 'बारावी',
      'మార్కుల జాబితా', 'మార్క్స్ మెమో', 'మార్క్ షీట్', 'మార్కుల మెమో', 'పదో తరగతి',
    ],
  },
  schoolLeaving: {
    label: { en: 'school leaving certificate', hi: 'स्कूल छोड़ने का प्रमाणपत्र', mr: 'शाळा सोडल्याचा दाखला', te: 'స్కూల్ లీవింగ్ సర్టిఫికెట్' },
    words: ['school leaving', 'leaving certificate', 'transfer certificate', 'tc', 'lc', 'टीसी', 'ट्रांसफर सर्टिफिकेट', 'स्कूल लीविंग', 'शाळा सोडल्याचा दाखला', 'दाखला', 'టీసీ', 'స్కూల్ లీవింగ్'],
  },
  birth: {
    label: { en: 'birth certificate', hi: 'जन्म प्रमाणपत्र', mr: 'जन्म दाखला', te: 'జనన ధృవీకరణ పత్రం' },
    words: ['ಜನನ*', 'ಜನ್ಮ*', 'birth certificate', 'birth', 'जन्म प्रमाणपत्र', 'जन्म', 'जन्म दाखला', 'జనన', 'బర్త్ సర్టిఫికెట్'],
  },
  voter: {
    label: { en: 'voter ID card', hi: 'वोटर आईडी कार्ड', mr: 'मतदार ओळखपत्र', te: 'ఓటర్ ఐడీ కార్డ్' },
    words: ['ವೋಟರ್*', 'ಮತದಾರ*', 'voter', 'voter id', 'voter card', 'election card', 'वोटर', 'वोटर कार्ड', 'मतदाता', 'मतदार', 'मतदार ओळखपत्र', 'ఓటర్', 'ఓటర్ ఐడీ'],
  },
  licence: {
    label: { en: 'driving licence', hi: 'ड्राइविंग लाइसेंस', mr: 'वाहन चालक परवाना', te: 'డ్రైవింగ్ లైసెన్స్' },
    words: ['ಲೈಸೆನ್ಸ್*', 'ಚಾಲನಾ*', 'driving licence', 'driving license', 'licence', 'license', 'ड्राइविंग', 'लाइसेंस', 'लायसन्स', 'परवाना', 'డ్రైవింగ్', 'లైసెన్స్'],
  },
  ration: {
    label: { en: 'ration card', hi: 'राशन कार्ड', mr: 'रेशन कार्ड', te: 'రేషన్ కార్డ్' },
    words: ['ರೇಷನ್*', 'ಪಡಿತರ*', 'ration', 'ration card', 'राशन', 'राशन कार्ड', 'रेशन', 'रेशन कार्ड', 'రేషన్', 'రేషన్ కార్డ్'],
  },
  bank: {
    label: { en: 'bank passbook', hi: 'बैंक पासबुक', mr: 'बँक पासबुक', te: 'బ్యాంక్ పాస్‌బుక్' },
    words: ['ಬ್ಯಾಂಕ್*', 'ಪಾಸ್‌ಬುಕ್*', 'bank', 'passbook', 'bank passbook', 'bank account', 'बैंक', 'पासबुक', 'बँक', 'బ్యాంక్', 'పాస్‌బుక్'],
  },
  degree: {
    label: { en: 'degree certificate', hi: 'डिग्री प्रमाणपत्र', mr: 'पदवी प्रमाणपत्र', te: 'డిగ్రీ సర్టిఫికెట్' },
    words: ['ಪದವಿ*', 'ಡಿಗ್ರಿ*', 'degree', 'degree certificate', 'diploma', 'डिग्री', 'पदवी', 'डिप्लोमा', 'డిగ్రీ', 'డిప్లొమా'],
  },
};

// Shown as tap buttons, so this answer never depends on speech. Others are spoken or typed.
const QUICK_DOCUMENTS = ['aadhaar', 'pan', 'passport', 'marksheet'];

// Father's or husband's name, as written in the deponent line.
const RELATIONS = {
  father: {
    label: { en: "Father's name", hi: 'पिता का नाम', mr: 'वडिलांचे नाव', te: 'తండ్రి పేరు' },
    intro: { en: "whose father's name is", hi: 'पिता का नाम', mr: 'वडिलांचे नाव', te: 'తండ్రి పేరు' },
    words: ['father', 'papa', 'dad', 'pita', 'pitaji', 'baba', 'पिता', 'पिताजी', 'पापा', 'बाबा', 'वडील', 'वडिलांचे', 'वडिलांचं', 'తండ్రి', 'నాన్న', 'నాన్నగారు'],
  },
  husband: {
    label: { en: "Husband's name", hi: 'पति का नाम', mr: 'पतीचे नाव', te: 'భర్త పేరు' },
    intro: { en: "whose husband's name is", hi: 'पति का नाम', mr: 'पतीचे नाव', te: 'భర్త పేరు' },
    words: ['husband', 'pati', 'पति', 'पती', 'पतीचे', 'नवरा', 'नवऱ्याचे', 'భర్త', 'భర్తగారు'],
  },
};

export default {
  id: 'nameAffidavit',
  type: 'affidavit', // not a notice: no amount, no other party; reviewed by a notary
  // Not yet reviewed by a notary: a small note on the affidavit screen and PDF says so.
  reviewed: false,
  reviewer: 'notary',
  noIdNumbers: true,
  docKind: 'affidavit_name',
  label: {
    en: 'Name affidavit',
    hi: 'नाम का शपथ पत्र',
    mr: 'नावाचे प्रतिज्ञापत्र',
    te: 'పేరు అఫిడవిట్',
  },
  confirm: {
    en: 'Your name is written differently on your documents. I will make a name affidavit saying that both names are of the same person, you. Is that right? Say yes or no.',
    hi: 'आपके दस्तावेज़ों में आपका नाम अलग-अलग लिखा है। एक नाम का शपथ पत्र बनाया जाएगा, जिसमें लिखा होगा कि दोनों नाम एक ही व्यक्ति के, यानी आपके हैं। क्या यह सही है? हाँ या ना कहिए।',
    mr: 'तुमच्या कागदपत्रांवर तुमचे नाव वेगवेगळे लिहिले आहे. मी नावाचे प्रतिज्ञापत्र तयार करेन, ज्यात लिहिले असेल की दोन्ही नावे एकाच व्यक्तीची, म्हणजे तुमची आहेत. हे बरोबर आहे का? हो किंवा नाही म्हणा.',
    te: 'మీ పత్రాల్లో మీ పేరు వేర్వేరుగా ఉంది. రెండు పేర్లూ ఒకే వ్యక్తివి, అంటే మీవే అని చెప్పే పేరు అఫిడవిట్ తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.',
  },
  roles: { fromName: 'fullName', fromAddress: 'address' },

  // Routing (shared/src/intent.js): a story that has a word from EACH list.
  routing: {
    // Enough on their own: asking for a notary or an affidavit. (Certificates such as
    // EWS are caught earlier, in shared/src/intent.js, and explained instead.)
    any: [
      'notary', 'notarise', 'notarize', 'notarised', 'notarized', 'affidavit', 'affidavits', 'name affidavit', 'one and the same',
      'name mismatch', 'mismatch in name', 'name change', 'namechange', 'shapath patra', 'shapathpatra', 'halafnama', 'pratidnyapatra',
      'नोटरी', 'शपथपत्र', 'शपथ पत्र', 'हलफनामा', 'हलफ़नामा', 'एफिडेविट', 'ऐफिडेविट', 'प्रतिज्ञापत्र', 'प्रतिज्ञा पत्र', 'नाम में अंतर', 'नावात फरक',
      'నోటరీ', 'అఫిడవిట్', 'ప్రమాణ పత్రం', 'ప్రమాణపత్రం', 'పేరులో తేడా',
      'ನೋಟರಿ*', 'ಅಫಿಡವಿಟ್*', 'ಅಫಿಡೆವಿಟ್*', 'ಶಪಥಪತ್ರ*', 'ಶಪಥ ಪತ್ರ',
    ],
    all: [
      ['name', 'naam', 'spelling', 'surname', 'नाम', 'नाव', 'आडनाव', 'स्पेलिंग', 'పేరు', 'ఇంటి పేరు', 'స్పెల్లింగ్', 'ಹೆಸರು', 'ಹೆಸರ*'],
      [
        'different', 'differently', 'mismatch', 'mismatched', 'wrong', 'spelling', 'spelt', 'spelled', 'not matching', 'does not match',
        "doesn't match", 'galat', 'alag', 'alag alag',
        'अलग', 'अलग-अलग', 'गलत', 'ग़लत', 'मेल नहीं', 'वेगळे', 'वेगळं', 'वेगवेगळे', 'चुकीचे', 'चुकीचं', 'जुळत नाही',
        'వేరుగా', 'వేర్వేరుగా', 'తప్పుగా', 'తప్పు', 'సరిపోలడం లేదు', 'స్పెల్లింగ్',
        'ಬೇರೆ*', 'ತಪ್ಪ*', 'ವ್ಯತ್ಯಾಸ*',
      ],
      [
        'document', 'documents', 'aadhaar', 'aadhar', 'pan', 'passport', 'marksheet', 'certificate', 'card', 'passbook', 'licence', 'license',
        'दस्तावेज़', 'दस्तावेज', 'कागज़', 'कागज', 'आधार', 'पैन', 'पासपोर्ट', 'मार्कशीट', 'प्रमाणपत्र', 'कार्ड', 'कागदपत्र', 'कागदपत्रांवर', 'पॅन', 'दाखला', 'गुणपत्रिका', 'मार्कशीटमध्ये',
        'పత్రాలు', 'పత్రాల్లో', 'ఆధార్', 'పాన్', 'పాస్‌పోర్ట్', 'సర్టిఫికెట్', 'కార్డ్', 'మార్కుల', 'మెమో',
        'ದಾಖಲೆ*', 'ಆಧಾರ್*', 'ಪ್ಯಾನ್*', 'ಪಾಸ್‌ಪೋರ್ಟ್*', 'ಅಂಕಪಟ್ಟಿ*',
      ],
    ],
  },

  story: {
    who: 'an Indian whose name is written differently on their documents (for example the Aadhaar card and a marksheet) and who needs a name affidavit',
    about: 'the name affidavit',
    facts: 'nothing: leave "facts" empty',
    rules: 'Never include Aadhaar, PAN, passport or any other ID numbers: documents are named by type only.',
  },

  fields: [
    {
      id: 'affidavitLanguage',
      type: 'language',
      // Not asked (fewer questions): English, which offices accept; the read-back is
      // bilingual. Can be changed by voice in the final summary ("change the language").
      auto: { code: 'en' },
      advocateLabel: 'Affidavit language',
      label: { en: 'Affidavit language', hi: 'शपथ पत्र की भाषा', mr: 'प्रतिज्ञापत्राची भाषा', te: 'అఫిడవిట్ భాష' },
      question: {
        en: 'In which language should the affidavit be written: English, Hindi, Marathi or Telugu?',
        hi: 'शपथ पत्र किस भाषा में लिखा जाए: अंग्रेज़ी, हिंदी, मराठी या तेलुगु?',
        mr: 'प्रतिज्ञापत्र कोणत्या भाषेत लिहायचे: इंग्रजी, हिंदी, मराठी की तेलुगु?',
        te: 'అఫిడవిట్ ఏ భాషలో రాయాలి: ఇంగ్లీష్, హిందీ, మరాఠీ లేదా తెలుగు?',
      },
    },
    {
      id: 'fullName',
      type: 'name',
      advocateLabel: 'Correct full name',
      label: { en: 'Your correct full name', hi: 'आपका सही पूरा नाम', mr: 'तुमचे बरोबर पूर्ण नाव', te: 'మీ సరైన పూర్తి పేరు' },
      question: {
        en: 'What is your correct full name, the one you want to use?',
        hi: 'आपका सही पूरा नाम क्या है, जो आप इस्तेमाल करना चाहते हैं?',
        mr: 'तुमचे बरोबर पूर्ण नाव काय आहे, जे तुम्हाला वापरायचे आहे?',
        te: 'మీరు వాడాలనుకునే మీ సరైన పూర్తి పేరు ఏమిటి?',
      },
    },
    {
      id: 'correctDocument',
      type: 'document',
      options: DOCUMENTS,
      quick: QUICK_DOCUMENTS,
      advocateLabel: 'Correct name appears in',
      label: { en: 'Correct name is in', hi: 'सही नाम किसमें है', mr: 'बरोबर नाव कशात आहे', te: 'సరైన పేరు ఏ పత్రంలో ఉంది' },
      question: {
        en: 'In which document is your name written correctly? For example: Aadhaar card, passport, marksheet. Say only the type of document, not its number.',
        hi: 'किस दस्तावेज़ में आपका नाम सही लिखा है? जैसे: आधार कार्ड, पासपोर्ट, मार्कशीट। सिर्फ़ दस्तावेज़ का नाम बताइए, उसका नंबर नहीं।',
        mr: 'कोणत्या कागदपत्रावर तुमचे नाव बरोबर लिहिले आहे? उदा.: आधार कार्ड, पासपोर्ट, गुणपत्रिका. फक्त कागदपत्राचा प्रकार सांगा, त्याचा क्रमांक नाही.',
        te: 'ఏ పత్రంలో మీ పేరు సరిగ్గా ఉంది? ఉదాహరణకు: ఆధార్ కార్డ్, పాస్‌పోర్ట్, మార్కుల జాబితా. పత్రం రకం మాత్రమే చెప్పండి, దాని నంబర్ కాదు.',
      },
    },
    {
      id: 'variantName',
      type: 'name',
      advocateLabel: 'Name as written differently',
      label: { en: 'Name on the other document', hi: 'दूसरे दस्तावेज़ में लिखा नाम', mr: 'दुसऱ्या कागदपत्रावरील नाव', te: 'మరో పత్రంలో ఉన్న పేరు' },
      question: {
        en: 'How is your name written differently on the other document? For example: N. P. Cheranthi instead of Naa Peru Cheranthi.',
        hi: 'दूसरे दस्तावेज़ में आपका नाम किस तरह अलग लिखा है? जैसे: नीलम प्रकाश शर्मा की जगह एन. पी. शर्मा।',
        mr: 'दुसऱ्या कागदपत्रावर तुमचे नाव कसे वेगळे लिहिले आहे? उदा.: नीलम प्रकाश शर्मा ऐवजी एन. पी. शर्मा.',
        te: 'మరో పత్రంలో మీ పేరు ఎలా వేరుగా రాసి ఉంది? ఉదాహరణకు: నా పేరు చెరంతి బదులు ఎన్. పి. చెరంతి.',
      },
    },
    {
      id: 'variantDocument',
      type: 'document',
      options: DOCUMENTS,
      quick: QUICK_DOCUMENTS,
      advocateLabel: 'Different name appears in',
      label: { en: 'Written that way in', hi: 'उस तरह कहाँ लिखा है', mr: 'तसे कशात लिहिले आहे', te: 'అలా ఏ పత్రంలో ఉంది' },
      question: {
        en: 'In which document is your name written that way? Say only the type of document.',
        hi: 'किस दस्तावेज़ में आपका नाम इस तरह लिखा है? सिर्फ़ दस्तावेज़ का नाम बताइए।',
        mr: 'कोणत्या कागदपत्रावर तुमचे नाव असे लिहिले आहे? फक्त कागदपत्राचा प्रकार सांगा.',
        te: 'ఏ పత్రంలో మీ పేరు అలా రాసి ఉంది? పత్రం రకం మాత్రమే చెప్పండి.',
      },
    },
    {
      id: 'moreVariants',
      type: 'note',
      auto: { kind: 'none' }, // not asked; can be added in the final summary
      advocateLabel: 'Other variants',
      label: { en: 'Any other differences', hi: 'और कोई अंतर', mr: 'आणखी काही फरक', te: 'ఇంకా ఏమైనా తేడాలు' },
      question: {
        en: 'Is your name written differently in any other document? Say the name and the document, or say no.',
        hi: 'क्या किसी और दस्तावेज़ में भी आपका नाम अलग लिखा है? नाम और दस्तावेज़ बताइए, या ना कहिए।',
        mr: 'आणखी कोणत्या कागदपत्रावर तुमचे नाव वेगळे लिहिले आहे का? नाव आणि कागदपत्र सांगा, किंवा नाही म्हणा.',
        te: 'ఇంకా ఏదైనా పత్రంలో మీ పేరు వేరుగా ఉందా? పేరు, పత్రం చెప్పండి, లేదా కాదు అనండి.',
      },
    },
    {
      id: 'relative',
      type: 'relative',
      options: RELATIONS,
      advocateLabel: "Father's / husband's name",
      label: { en: "Father's or husband's name", hi: 'पिता या पति का नाम', mr: 'वडिलांचे किंवा पतीचे नाव', te: 'తండ్రి లేదా భర్త పేరు' },
      question: {
        en: "What is your father's or husband's full name? Start with father or husband, for example: father, Suresh Kulkarni.",
        hi: 'आपके पिता या पति का पूरा नाम क्या है? पिता या पति से शुरू कीजिए, जैसे: पिता, सुरेश कुलकर्णी।',
        mr: 'तुमच्या वडिलांचे किंवा पतीचे पूर्ण नाव काय आहे? वडील किंवा पती असे आधी सांगा, उदा.: वडील, सुरेश कुलकर्णी.',
        te: 'మీ తండ్రి లేదా భర్త పూర్తి పేరు ఏమిటి? తండ్రి లేదా భర్త అని మొదలుపెట్టండి, ఉదాహరణకు: తండ్రి, సురేష్ కులకర్ణి.',
      },
    },
    {
      id: 'age',
      type: 'age',
      advocateLabel: 'Age',
      label: { en: 'Your age', hi: 'आपकी उम्र', mr: 'तुमचे वय', te: 'మీ వయస్సు' },
      question: {
        en: 'How old are you, in years?',
        hi: 'आपकी उम्र कितने साल है?',
        mr: 'तुमचे वय किती वर्षे आहे?',
        te: 'మీ వయస్సు ఎన్ని సంవత్సరాలు?',
      },
    },
    {
      id: 'address',
      type: 'address',
      advocateLabel: 'Address',
      label: { en: 'Your address', hi: 'आपका पता', mr: 'तुमचा पत्ता', te: 'మీ చిరునామా' },
      question: {
        en: 'What is your full address, with the pincode?',
        hi: 'पिनकोड के साथ आपका पूरा पता क्या है?',
        mr: 'पिनकोडसह तुमचा पूर्ण पत्ता काय आहे?',
        te: 'పిన్‌కోడ్‌తో సహా మీ పూర్తి చిరునామా ఏమిటి?',
      },
    },
    {
      id: 'purpose',
      type: 'text',
      advocateLabel: 'Purpose',
      label: { en: 'What it is for', hi: 'किसलिए चाहिए', mr: 'कशासाठी हवे', te: 'దేని కోసం' },
      question: {
        en: 'What do you need this affidavit for? For example: passport, college admission, bank account.',
        hi: 'यह शपथ पत्र आपको किसलिए चाहिए? जैसे: पासपोर्ट, कॉलेज में दाखिला, बैंक खाता।',
        mr: 'हे प्रतिज्ञापत्र तुम्हाला कशासाठी हवे आहे? उदा.: पासपोर्ट, कॉलेज प्रवेश, बँक खाते.',
        te: 'ఈ అఫిడవిట్ మీకు దేని కోసం కావాలి? ఉదాహరణకు: పాస్‌పోర్ట్, కాలేజీ అడ్మిషన్, బ్యాంక్ ఖాతా.',
      },
      minWords: 1,
    },
    {
      id: 'place',
      type: 'text',
      // Not asked: a blank line, written by hand at the notary (or changed in the summary).
      auto: { text: '_______________' },
      advocateLabel: 'Place of signing',
      label: { en: 'Place of signing', hi: 'हस्ताक्षर की जगह', mr: 'सही करण्याचे ठिकाण', te: 'సంతకం చేసే ఊరు' },
      question: {
        en: 'In which city or town will you sign it in front of the notary?',
        hi: 'आप किस शहर या कस्बे में नोटरी के सामने इस पर हस्ताक्षर करेंगे?',
        mr: 'तुम्ही कोणत्या शहरात किंवा गावात नोटरीसमोर यावर सही कराल?',
        te: 'ఏ నగరం లేదా ఊరిలో నోటరీ ముందు దీనిపై సంతకం చేస్తారు?',
      },
      minWords: 1,
    },
  ],

  changeWords: {
    variant: ['other name', 'wrong name', 'different name', 'दूसरा नाम', 'गलत नाम', 'दुसरे नाव', 'वेगळे नाव', 'మరో పేరు', 'తప్పు పేరు', 'ಬೇರೆ ಹೆಸರು', 'ತಪ್ಪು ಹೆಸರು'],
    relative: ['father', 'husband', 'पिता', 'पति', 'वडील', 'पती', 'తండ్రి', 'భర్త', 'ತಂದೆ*', 'ಪತಿ*'],
    age: ['age', 'umar', 'उम्र', 'वय', 'వయస్సు', 'ವಯಸ್ಸ*'],
    purpose: ['purpose', 'for what', 'मकसद', 'किसलिए', 'कशासाठी', 'उद्देश', 'కోసం', 'ఉద్దేశం', 'ಉದ್ದೇಶ*'],
    place: ['place', 'city', 'town', 'जगह', 'शहर', 'ठिकाण', 'गाव', 'ఊరు', 'నగరం', 'ಸ್ಥಳ*', 'ಊರು'],
    language: ['language', 'bhasha', 'भाषा', 'భాష', 'ಭಾಷೆ*'],
    more: ['other differences', 'other difference', 'more differences', 'और कोई अंतर', 'और अंतर', 'आणखी फरक', 'ఇంకా తేడాలు'],
    document: ['document', 'card', 'दस्तावेज़', 'कागदपत्र', 'పత్రం'],
  },

  // The affidavit, per language. Fixed text; {placeholders} are the confirmed
  // answers. `when` leaves a declaration out when that answer is "none".
  // Gender: Hindi and Marathi use the usual "करता/करती" form of Indian affidavits.
  affidavit: {
    en: {
      title: 'AFFIDAVIT',
      subtitle: '(Name affidavit: one and the same person)',
      intro: 'I, {fullName}, aged {age} years, {relativeLabel} {relativeName}, residing at {address}, do hereby solemnly affirm and declare as under:',
      declarations: [
        { text: 'That I am the deponent of this affidavit and I know the facts stated below.' },
        { text: 'That my correct full name is {fullName}, as written in my {correctDocument}.' },
        { text: 'That in my {variantDocument}, my name is written as {variantName}.' },
        { when: 'moreVariants', text: 'That my name is also written differently as follows: “{moreVariants}”.' },
        { text: 'That {fullName} and {variantName}{andOthers} are the names of one and the same person, that is, me.' },
        { text: 'That I am making this affidavit for “{purpose}”.' },
      ],
      deponent: 'DEPONENT',
      verificationTitle: 'VERIFICATION',
      verification: 'I, the above-named deponent, verify that the contents of this affidavit are true and correct to the best of my knowledge and belief, and that nothing material has been concealed.',
      place: 'Verified at {place}',
      date: 'Date: ____________',
      andOthers: ' and the other names stated above',
      notarySpace: 'Space for the notary’s seal and signature',
    },
    hi: {
      title: 'शपथ पत्र',
      subtitle: '(नाम संबंधी शपथ पत्र: एक ही व्यक्ति)',
      intro: 'मैं, {fullName}, उम्र {age} वर्ष, {relativeLabel} {relativeName}, निवासी {address}, सत्यनिष्ठा से प्रतिज्ञान करता/करती हूँ और निम्नलिखित घोषणा करता/करती हूँ:',
      declarations: [
        { text: 'यह कि मैं इस शपथ पत्र का शपथकर्ता हूँ और नीचे लिखी बातें जानता/जानती हूँ।' },
        { text: 'यह कि मेरा सही पूरा नाम {fullName} है, जैसा {correctDocument} में लिखा है।' },
        { text: 'यह कि {variantDocument} में मेरा नाम {variantName} लिखा है।' },
        { when: 'moreVariants', text: 'यह कि मेरा नाम इस प्रकार भी अलग लिखा है: “{moreVariants}”।' },
        { text: 'यह कि {fullName} और {variantName}{andOthers} एक ही व्यक्ति, अर्थात मेरे, नाम हैं।' },
        { text: 'यह कि मैं यह शपथ पत्र “{purpose}” के लिए दे रहा/रही हूँ।' },
      ],
      deponent: 'शपथकर्ता',
      verificationTitle: 'सत्यापन',
      verification: 'मैं, उपरोक्त शपथकर्ता, सत्यापित करता/करती हूँ कि इस शपथ पत्र की बातें मेरी जानकारी और विश्वास के अनुसार सत्य और सही हैं, और इसमें कोई महत्वपूर्ण बात छिपाई नहीं गई है।',
      place: 'स्थान: {place}',
      date: 'दिनांक: ____________',
      andOthers: ' तथा ऊपर लिखे अन्य नाम',
      notarySpace: 'नोटरी की मुहर और हस्ताक्षर के लिए स्थान',
    },
    mr: {
      title: 'प्रतिज्ञापत्र',
      subtitle: '(नावासंबंधी प्रतिज्ञापत्र: एकच व्यक्ती)',
      intro: 'मी, {fullName}, वय {age} वर्षे, {relativeLabel} {relativeName}, राहणार {address}, याद्वारे शपथपूर्वक प्रतिज्ञा करतो/करते आणि खालीलप्रमाणे जाहीर करतो/करते:',
      declarations: [
        { text: 'की, मी या प्रतिज्ञापत्राचा प्रतिज्ञाकर्ता आहे आणि खाली लिहिलेल्या गोष्टी मला माहीत आहेत.' },
        { text: 'की, माझे बरोबर पूर्ण नाव {fullName} आहे, जसे माझ्या {correctDocument} वर लिहिले आहे.' },
        { text: 'की, माझ्या {variantDocument} वर माझे नाव {variantName} असे लिहिले आहे.' },
        { when: 'moreVariants', text: 'की, माझे नाव पुढीलप्रमाणेही वेगळे लिहिले आहे: “{moreVariants}”.' },
        { text: 'की, {fullName} आणि {variantName}{andOthers} ही एकाच व्यक्तीची, म्हणजे माझी, नावे आहेत.' },
        { text: 'की, मी हे प्रतिज्ञापत्र “{purpose}” यासाठी देत आहे.' },
      ],
      deponent: 'प्रतिज्ञाकर्ता',
      verificationTitle: 'पडताळणी',
      verification: 'मी, वरील प्रतिज्ञाकर्ता, पडताळणी करतो/करते की या प्रतिज्ञापत्रातील मजकूर माझ्या माहितीप्रमाणे आणि समजुतीप्रमाणे खरा व बरोबर आहे, आणि त्यात कोणतीही महत्त्वाची गोष्ट लपवलेली नाही.',
      place: 'ठिकाण: {place}',
      date: 'दिनांक: ____________',
      andOthers: ' आणि वर लिहिलेली इतर नावे',
      notarySpace: 'नोटरीच्या शिक्क्यासाठी आणि सहीसाठी जागा',
    },
    te: {
      title: 'అఫిడవిట్ (ప్రమాణ పత్రం)',
      subtitle: '(పేరు అఫిడవిట్: ఒకే వ్యక్తి)',
      intro: 'నేను, {fullName}, వయస్సు {age} సంవత్సరాలు, {relativeLabel} {relativeName}, నివాసం {address}, ప్రమాణపూర్వకంగా ఈ క్రింది విధంగా ప్రకటిస్తున్నాను:',
      declarations: [
        { text: 'నేను ఈ అఫిడవిట్ ఇచ్చే వ్యక్తిని, క్రింద రాసిన విషయాలు నాకు తెలుసు.' },
        { text: 'నా సరైన పూర్తి పేరు {fullName}, నా {correctDocument}లో రాసి ఉన్నట్లు.' },
        { text: 'నా {variantDocument}లో నా పేరు {variantName} అని రాసి ఉంది.' },
        { when: 'moreVariants', text: 'నా పేరు ఇలా కూడా వేరుగా రాసి ఉంది: “{moreVariants}”.' },
        { text: '{fullName}, {variantName}{andOthers} ఒకే వ్యక్తి, అంటే నా పేర్లు.' },
        { text: 'నేను ఈ అఫిడవిట్‌ను “{purpose}” కోసం ఇస్తున్నాను.' },
      ],
      deponent: 'ప్రమాణం చేసిన వ్యక్తి',
      verificationTitle: 'ధృవీకరణ',
      verification: 'పైన పేర్కొన్న నేను, ఈ అఫిడవిట్‌లోని విషయాలు నాకు తెలిసినంత వరకు, నమ్మినంత వరకు నిజమైనవి, సరైనవి అని, ముఖ్యమైన విషయం ఏదీ దాచలేదని ధృవీకరిస్తున్నాను.',
      place: 'స్థలం: {place}',
      date: 'తేదీ: ____________',
      andOthers: ', పైన చెప్పిన ఇతర పేర్లు',
      notarySpace: 'నోటరీ ముద్ర, సంతకం కోసం స్థలం',
    },
  },

  // The read-back summary, in the citizen's language (and, side by side, in the
  // affidavit's language or English). The last point is the next step.
  summary: {
    en: [
      'This is a name affidavit in {docLanguage}. In it, you, {fullName}, aged {age}, declare these facts on oath.',
      'It says your correct name is {fullName}, as written in your {correctDocument}.',
      'It says that in your {variantDocument} your name is written as {variantName}{more}, and that these names are of one and the same person: you.',
      'You need it for “{purpose}”. Everything in it must be true.',
      'Next step: print this on stamp paper of the value your state requires, then sign it in front of a notary with your original documents. Arzi cannot notarise documents.',
    ],
    hi: [
      'यह {docLanguage} में नाम का शपथ पत्र है। इसमें आप, {fullName}, उम्र {age}, शपथ लेकर ये बातें कहते हैं।',
      'इसमें लिखा है कि आपका सही नाम {fullName} है, जैसा {correctDocument} में लिखा है।',
      'इसमें लिखा है कि {variantDocument} में आपका नाम {variantName} लिखा है{more}, और ये सब नाम एक ही व्यक्ति के, यानी आपके हैं।',
      'यह आपको “{purpose}” के लिए चाहिए। इसमें लिखी हर बात सच होनी चाहिए।',
      'अगला कदम: इसे अपने राज्य में ज़रूरी कीमत वाले स्टांप पेपर पर छपवाइए, फिर अपने असली दस्तावेज़ों के साथ नोटरी के सामने इस पर हस्ताक्षर कीजिए। अर्ज़ी दस्तावेज़ों को नोटरी नहीं कर सकती।',
    ],
    mr: [
      'हे {docLanguage} भाषेतील नावाचे प्रतिज्ञापत्र आहे. यात तुम्ही, {fullName}, वय {age}, शपथेवर या गोष्टी सांगता.',
      'यात लिहिले आहे की तुमचे बरोबर नाव {fullName} आहे, जसे तुमच्या {correctDocument} वर लिहिले आहे.',
      'यात लिहिले आहे की तुमच्या {variantDocument} वर तुमचे नाव {variantName} असे लिहिले आहे{more}, आणि ही सर्व नावे एकाच व्यक्तीची, म्हणजे तुमची आहेत.',
      'हे तुम्हाला “{purpose}” यासाठी हवे आहे. यातील प्रत्येक गोष्ट खरी असली पाहिजे.',
      'पुढची पायरी: हे तुमच्या राज्यात आवश्यक किमतीच्या स्टॅम्प पेपरवर छापा, मग तुमच्या मूळ कागदपत्रांसह नोटरीसमोर यावर सही करा. अर्ज़ी कागदपत्रे नोटरी करू शकत नाही.',
    ],
    te: [
      'ఇది {docLanguage}లో పేరు అఫిడవిట్. ఇందులో మీరు, {fullName}, వయస్సు {age}, ప్రమాణపూర్వకంగా ఈ విషయాలు చెబుతారు.',
      'మీ సరైన పేరు {fullName} అని, మీ {correctDocument}లో రాసి ఉన్నట్లు ఇందులో ఉంది.',
      'మీ {variantDocument}లో మీ పేరు {variantName} అని రాసి ఉందని{more}, ఈ పేర్లన్నీ ఒకే వ్యక్తివి, అంటే మీవే అని ఇందులో ఉంది.',
      'ఇది మీకు “{purpose}” కోసం కావాలి. ఇందులోని ప్రతి విషయం నిజమై ఉండాలి.',
      'తదుపరి దశ: మీ రాష్ట్రంలో అవసరమైన విలువ గల స్టాంప్ పేపర్‌పై దీన్ని ప్రింట్ చేయించండి, తర్వాత మీ అసలు పత్రాలతో నోటరీ ముందు దీనిపై సంతకం చేయండి. అర్జీ పత్రాలను నోటరీ చేయలేదు.',
    ],
  },
  phrases: {
    more: {
      en: ' (and also: “{x}”)',
      hi: ' (और यह भी: “{x}”)',
      mr: ' (आणि हेही: “{x}”)',
      te: ' (ఇంకా: “{x}”)',
    },
  },

  // What happens after the citizen agrees (document page). Two paths, and general
  // stamp-paper guidance (no fixed amounts: they differ by state).
  nextSteps: {
    en: {
      title: 'What to do next',
      stamp: 'Buy non-judicial stamp paper or an e-stamp of the value your state requires; the notary or stamp vendor can tell you the amount.',
      partnerTitle: 'Get it attested by a partner notary (demo)',
      partner: [
        'Choose a time with the partner notary (in this demo, no booking is made).',
        'Take the printed affidavit, unsigned, and your original documents.',
        'Sign it in front of the notary, who checks your documents and adds the seal.',
      ],
      selfTitle: 'Take it to any notary yourself',
      self: [
        'Download the PDF (or the Word file if the notary wants to edit it).',
        'Print it on the stamp paper or e-stamp, in the blank space at the top.',
        'Go to a notary with your original documents and a photo ID. Do not sign before you are in front of the notary.',
        'Sign it there; the notary signs and seals it. Keep a copy.',
      ],
      demoNote: 'Demo: Arzi has no partner notaries yet, and Arzi cannot notarise documents.',
    },
    hi: {
      title: 'आगे क्या करें',
      stamp: 'अपने राज्य में ज़रूरी कीमत का नॉन-ज्यूडिशियल स्टांप पेपर या ई-स्टांप खरीदिए; कितनी कीमत का चाहिए, यह नोटरी या स्टांप विक्रेता बता सकते हैं।',
      partnerTitle: 'पार्टनर नोटरी से सत्यापित कराइए (डेमो)',
      partner: [
        'पार्टनर नोटरी के साथ समय तय कीजिए (इस डेमो में कोई बुकिंग नहीं होती)।',
        'छपा हुआ शपथ पत्र, बिना हस्ताक्षर के, और अपने असली दस्तावेज़ साथ ले जाइए।',
        'नोटरी के सामने हस्ताक्षर कीजिए; वे आपके दस्तावेज़ देखकर मुहर लगाएँगे।',
      ],
      selfTitle: 'खुद किसी भी नोटरी के पास ले जाइए',
      self: [
        'PDF डाउनलोड कीजिए (या Word फ़ाइल, अगर नोटरी उसमें बदलाव करना चाहें)।',
        'इसे स्टांप पेपर या ई-स्टांप पर, ऊपर की खाली जगह छोड़कर, छपवाइए।',
        'अपने असली दस्तावेज़ों और फ़ोटो पहचान पत्र के साथ नोटरी के पास जाइए। नोटरी के सामने पहुँचने से पहले हस्ताक्षर मत कीजिए।',
        'वहीं हस्ताक्षर कीजिए; नोटरी हस्ताक्षर करके मुहर लगाएँगे। एक कॉपी अपने पास रखिए।',
      ],
      demoNote: 'डेमो: अर्ज़ी के अभी कोई पार्टनर नोटरी नहीं हैं, और अर्ज़ी दस्तावेज़ों को नोटरी नहीं कर सकती।',
    },
    mr: {
      title: 'पुढे काय करायचे',
      stamp: 'तुमच्या राज्यात आवश्यक किमतीचा नॉन-ज्युडिशियल स्टॅम्प पेपर किंवा ई-स्टॅम्प विकत घ्या; किती किमतीचा लागेल हे नोटरी किंवा स्टॅम्प विक्रेता सांगू शकतात.',
      partnerTitle: 'पार्टनर नोटरीकडून साक्षांकित करा (डेमो)',
      partner: [
        'पार्टनर नोटरीसोबत वेळ ठरवा (या डेमोमध्ये कोणतेही बुकिंग होत नाही).',
        'छापलेले प्रतिज्ञापत्र, सही न करता, आणि तुमची मूळ कागदपत्रे सोबत न्या.',
        'नोटरीसमोर सही करा; ते तुमची कागदपत्रे पाहून शिक्का मारतील.',
      ],
      selfTitle: 'स्वतः कोणत्याही नोटरीकडे घेऊन जा',
      self: [
        'PDF डाउनलोड करा (किंवा नोटरीला बदल करायचे असल्यास Word फाइल).',
        'हे स्टॅम्प पेपरवर किंवा ई-स्टॅम्पवर, वरची रिकामी जागा सोडून, छापा.',
        'तुमची मूळ कागदपत्रे आणि फोटो ओळखपत्र घेऊन नोटरीकडे जा. नोटरीसमोर पोहोचण्यापूर्वी सही करू नका.',
        'तिथेच सही करा; नोटरी सही करून शिक्का मारतील. एक प्रत तुमच्याकडे ठेवा.',
      ],
      demoNote: 'डेमो: अर्ज़ीचे अजून कोणतेही पार्टनर नोटरी नाहीत, आणि अर्ज़ी कागदपत्रे नोटरी करू शकत नाही.',
    },
    te: {
      title: 'తర్వాత ఏం చేయాలి',
      stamp: 'మీ రాష్ట్రంలో అవసరమైన విలువ గల నాన్-జ్యుడీషియల్ స్టాంప్ పేపర్ లేదా ఈ-స్టాంప్ కొనండి; ఎంత విలువది కావాలో నోటరీ లేదా స్టాంప్ విక్రేత చెప్పగలరు.',
      partnerTitle: 'పార్ట్‌నర్ నోటరీతో ధృవీకరించుకోండి (డెమో)',
      partner: [
        'పార్ట్‌నర్ నోటరీతో సమయం నిర్ణయించుకోండి (ఈ డెమోలో బుకింగ్ ఏదీ జరగదు).',
        'ప్రింట్ చేసిన అఫిడవిట్‌ను, సంతకం చేయకుండా, మీ అసలు పత్రాలతో తీసుకెళ్లండి.',
        'నోటరీ ముందు సంతకం చేయండి; వారు మీ పత్రాలు చూసి ముద్ర వేస్తారు.',
      ],
      selfTitle: 'మీరే ఏ నోటరీ దగ్గరికైనా తీసుకెళ్లండి',
      self: [
        'PDF డౌన్‌లోడ్ చేయండి (లేదా నోటరీ మార్పులు చేయాలనుకుంటే Word ఫైల్).',
        'దీన్ని స్టాంప్ పేపర్ లేదా ఈ-స్టాంప్‌పై, పైన ఖాళీ స్థలం వదిలి, ప్రింట్ చేయించండి.',
        'మీ అసలు పత్రాలు, ఫోటో గుర్తింపు కార్డుతో నోటరీ దగ్గరికి వెళ్లండి. నోటరీ ముందుకు వెళ్లే ముందు సంతకం చేయకండి.',
        'అక్కడే సంతకం చేయండి; నోటరీ సంతకం చేసి ముద్ర వేస్తారు. ఒక కాపీ మీ దగ్గర ఉంచుకోండి.',
      ],
      demoNote: 'డెమో: అర్జీకి ఇంకా పార్ట్‌నర్ నోటరీలు లేరు, అర్జీ పత్రాలను నోటరీ చేయలేదు.',
    },
  },

  // Sample case: a student whose marksheet has her name without the middle name.
  sampleLabel: {
    en: 'Try a name-affidavit sample',
    hi: 'नाम शपथ पत्र का नमूना केस आज़माइए',
    mr: 'नावाच्या प्रतिज्ञापत्राचा नमुना केस करून पाहा',
    te: 'పేరు అఫిడవిట్ నమూనా కేసు ప్రయత్నించండి',
  },
  script: {
    en: [
      'My name is different on my documents. On my Aadhaar card it is Priya Ramesh Sharma but on my 10th marksheet it is only Priya Sharma',
      'yes',
      'Priya Ramesh Sharma', 'yes',
      'Aadhaar card',
      'Priya Sharma', 'yes',
      'marksheet',
      'father, Ramesh Sharma',
      '19',
      'Room 12, Shanti PG, Kothrud, Pune 411038',
      'a passport application',
      'yes, everything is correct',
    ],
    hi: [
      'मेरे दस्तावेज़ों में मेरा नाम अलग-अलग है। आधार कार्ड में प्रिया रमेश शर्मा है पर दसवीं की मार्कशीट में सिर्फ़ प्रिया शर्मा लिखा है',
      'हाँ',
      'प्रिया रमेश शर्मा', 'हाँ',
      'आधार कार्ड',
      'प्रिया शर्मा', 'हाँ',
      'मार्कशीट',
      'पिता, रमेश शर्मा',
      '19',
      'कमरा 12, शांति पीजी, कोथरूड, पुणे 411038',
      'पासपोर्ट के आवेदन',
      'हाँ, सब सही है',
    ],
    mr: [
      'माझ्या कागदपत्रांवर माझे नाव वेगवेगळे आहे. आधार कार्डवर प्रिया रमेश शर्मा आहे पण दहावीच्या गुणपत्रिकेवर फक्त प्रिया शर्मा लिहिले आहे',
      'हो',
      'प्रिया रमेश शर्मा', 'हो',
      'आधार कार्ड',
      'प्रिया शर्मा', 'हो',
      'गुणपत्रिका',
      'वडील, रमेश शर्मा',
      '19',
      'खोली 12, शांती पीजी, कोथरूड, पुणे 411038',
      'पासपोर्ट अर्ज',
      'हो, सगळे बरोबर आहे',
    ],
    te: [
      'నా పత్రాల్లో నా పేరు వేర్వేరుగా ఉంది. ఆధార్ కార్డ్‌లో ప్రియా రమేష్ శర్మ అని ఉంది కానీ పదో తరగతి మార్కుల జాబితాలో ప్రియా శర్మ అని మాత్రమే ఉంది',
      'అవును',
      'ప్రియా రమేష్ శర్మ', 'అవును',
      'ఆధార్ కార్డ్',
      'ప్రియా శర్మ', 'అవును',
      'మార్కుల జాబితా',
      'తండ్రి, రమేష్ శర్మ',
      '19',
      'రూమ్ 12, శాంతి పీజీ, కోత్రుడ్, పుణె 411038',
      'పాస్‌పోర్ట్ దరఖాస్తు',
      'అవును, అన్నీ సరిగ్గా ఉన్నాయి',
    ],
  },
  sample: {
    en: {
      problem: 'My name is different on my documents. On my Aadhaar card it is Priya Ramesh Sharma but on my 10th marksheet it is only Priya Sharma.',
      fields: {
        affidavitLanguage: { code: 'en' },
        fullName: { text: 'Priya Ramesh Sharma' },
        correctDocument: { doc: 'aadhaar' },
        variantName: { text: 'Priya Sharma' },
        variantDocument: { doc: 'marksheet' },
        moreVariants: { kind: 'none' },
        relative: { relation: 'father', text: 'Ramesh Sharma' },
        age: { years: 19 },
        address: { text: 'Room 12, Shanti PG, Kothrud, Pune 411038' },
        purpose: { text: 'a passport application' },
        place: { text: 'Pune' },
      },
    },
    hi: {
      problem: 'मेरे दस्तावेज़ों में मेरा नाम अलग-अलग है। आधार कार्ड में प्रिया रमेश शर्मा है पर दसवीं की मार्कशीट में सिर्फ़ प्रिया शर्मा लिखा है।',
      fields: {
        affidavitLanguage: { code: 'hi' },
        fullName: { text: 'प्रिया रमेश शर्मा' },
        correctDocument: { doc: 'aadhaar' },
        variantName: { text: 'प्रिया शर्मा' },
        variantDocument: { doc: 'marksheet' },
        moreVariants: { kind: 'none' },
        relative: { relation: 'father', text: 'रमेश शर्मा' },
        age: { years: 19 },
        address: { text: 'कमरा 12, शांति पीजी, कोथरूड, पुणे 411038' },
        purpose: { text: 'पासपोर्ट के आवेदन' },
        place: { text: 'पुणे' },
      },
    },
    mr: {
      problem: 'माझ्या कागदपत्रांवर माझे नाव वेगवेगळे आहे. आधार कार्डवर प्रिया रमेश शर्मा आहे पण दहावीच्या गुणपत्रिकेवर फक्त प्रिया शर्मा लिहिले आहे.',
      fields: {
        affidavitLanguage: { code: 'mr' },
        fullName: { text: 'प्रिया रमेश शर्मा' },
        correctDocument: { doc: 'aadhaar' },
        variantName: { text: 'प्रिया शर्मा' },
        variantDocument: { doc: 'marksheet' },
        moreVariants: { kind: 'none' },
        relative: { relation: 'father', text: 'रमेश शर्मा' },
        age: { years: 19 },
        address: { text: 'खोली 12, शांती पीजी, कोथरूड, पुणे 411038' },
        purpose: { text: 'पासपोर्ट अर्ज' },
        place: { text: 'पुणे' },
      },
    },
    te: {
      problem: 'నా పత్రాల్లో నా పేరు వేర్వేరుగా ఉంది. ఆధార్ కార్డ్‌లో ప్రియా రమేష్ శర్మ అని ఉంది కానీ పదో తరగతి మార్కుల జాబితాలో ప్రియా శర్మ అని మాత్రమే ఉంది.',
      fields: {
        affidavitLanguage: { code: 'te' },
        fullName: { text: 'ప్రియా రమేష్ శర్మ' },
        correctDocument: { doc: 'aadhaar' },
        variantName: { text: 'ప్రియా శర్మ' },
        variantDocument: { doc: 'marksheet' },
        moreVariants: { kind: 'none' },
        relative: { relation: 'father', text: 'రమేష్ శర్మ' },
        age: { years: 19 },
        address: { text: 'రూమ్ 12, శాంతి పీజీ, కోత్రుడ్, పుణె 411038' },
        purpose: { text: 'పాస్‌పోర్ట్ దరఖాస్తు' },
        place: { text: 'పుణె' },
      },
    },
  },
};
