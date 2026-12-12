// Notice family: "Money owed (other)" — the lane-1 catch-all (added 2026-11-29).
// Any case where a person or an organisation owes the citizen money and has not
// paid: a college fee refund, unpaid salary, a freelance payment, an advance or
// booking refund… Deposits and loans keep their own flows.
//
// This file is DATA ONLY: field definitions, questions in en/hi/mr/te, the fixed
// legal skeleton of the notice and the plain-language summary, written by a person.
// server/src/drafting/family.js fills the {placeholders}; an AI never edits this
// text. The one AI-written part is the {facts} paragraph (AI mode only, from the
// citizen's own story, filtered for legal citations and claims).
// To add a family: copy this file, change it, and list it in ./index.js.
//
// Placeholders in `notice` (English): {<fieldId>} = that field in English,
// {money} = "₹1,00,000 (Rupees One Lakh only)", {today}, {days}, {payment} (from
// `phrases.payment`), {facts}. A paragraph with `when: '<fieldId>'` is left out
// when that field is "none"; `when: 'facts'` only when there are AI facts.
// Placeholders in `summary` (citizen's language): {from} {to} {toAddress}
// {amount} {reason} {dueDate} {promise} {paid} {days}.
export default {
  id: 'owed',
  docKind: 'owed_notice',
  label: { en: 'Money owed notice', hi: 'बकाया पैसे का नोटिस', mr: 'थकलेल्या पैशांची नोटीस', te: 'బాకీ డబ్బు నోటీసు' },
  // Spoken after the story, before the questions (yes / no).
  confirm: {
    en: 'Someone owes you money and has not paid it. I will make a legal notice asking them to pay. Is that right? Say yes or no.',
    hi: 'किसी पर आपके पैसे बाकी हैं और उन्होंने अभी तक नहीं दिए। उनसे पैसे माँगने का लीगल नोटिस बनाया जाएगा। क्या यह सही है? हाँ या ना कहिए।',
    mr: 'कोणाकडे तुमचे पैसे थकले आहेत आणि त्यांनी अजून दिलेले नाहीत. मी त्यांच्याकडे पैसे मागणारी कायदेशीर नोटीस तयार करेन. हे बरोबर आहे का? हो किंवा नाही म्हणा.',
    te: 'ఎవరో మీకు డబ్బు బాకీ ఉన్నారు, ఇంకా చెల్లించలేదు. డబ్బు చెల్లించమని అడిగే లీగల్ నోటీసు తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.',
  },
  // Who sends the notice, to whom, how much: every list and title uses these.
  roles: { fromName: 'claimantName', fromAddress: 'claimantAddress', toName: 'partyName', toAddress: 'partyAddress', amount: 'owedAmount' },

  // Routing (shared/src/intent.js): a story goes to this family when it has a
  // `context` word AND an `unpaid` word, and is not a deposit, a loan, or a
  // property / family dispute (those stay with a lawyer, lane 2).
  routing: {
    // Enough on their own (a refund or unpaid fee/salary is always money owed).
    any: [
      'refund', 'refunds', 'refunding', 'fee refund', 'fees refund', 'fee wapas', 'fees wapas', 'unpaid salary', 'salary pending', 'pending salary',
      'salary not', 'fees not', 'fee not', 'scholarship not',
      'रिफंड', 'रिफ़ंड', 'फीस वापस', 'फ़ीस वापस', 'वेतन नहीं', 'सैलरी नहीं', 'तनख्वाह नहीं', 'फीस नहीं',
      'परतावा', 'फी परत', 'पगार नाही', 'पगार मिळाला नाही', 'फी परत नाही',
      'రీఫండ్', 'ఫీజు తిరిగి', 'జీతం ఇవ్వలేదు', 'జీతం రాలేదు',
      'ರೀಫಂಡ್*', 'ರಿಫಂಡ್*', 'ಸಂಬಳ ಕೊಟ್ಟಿಲ್ಲ', 'ಸಂಬಳ ಬಂದಿಲ್ಲ', 'ಫೀಸ್ ವಾಪಸ್', 'ಶುಲ್ಕ ವಾಪಸ್',
    ],
    context: [
      'fee', 'fees', 'refund', 'salary', 'wages', 'payment', 'invoice', 'freelance', 'client', 'booking', 'advance', 'college',
      'university', 'school', 'institute', 'coaching', 'hotel', 'ticket', 'travel agent', 'contractor', 'dues', 'stipend',
      'fees refund', 'tankhwah', 'fees wapas', 'fee wapas',
      'फीस', 'फ़ीस', 'शुल्क', 'रिफंड', 'रिफ़ंड', 'वेतन', 'तनख्वाह', 'सैलरी', 'पेमेंट', 'भुगतान', 'बुकिंग', 'एडवांस', 'कॉलेज', 'स्कूल',
      'संस्था', 'कोचिंग', 'होटल', 'टिकट', 'इनवॉइस', 'बिल', 'पगार', 'मानधन', 'परतावा', 'महाविद्यालय',
      'फी', 'फीची', 'फीस', 'कोचिंगची', 'कॉलेजची', 'कॉलेजने', 'पगाराचे', 'शुल्काची',
      'ఫీజు', 'ఫీజులు', 'రీఫండ్', 'జీతం', 'జీతాలు', 'చెల్లింపు', 'బుకింగ్', 'అడ్వాన్స్', 'కాలేజీ', 'కళాశాల', 'స్కూల్', 'కోచింగ్', 'హోటల్', 'టికెట్',
      'ಸಂಬಳ*', 'ವೇತನ*', 'ಫೀಸ್*', 'ಫೀಸು', 'ಶುಲ್ಕ*', 'ಕಾಲೇಜ*', 'ಕೋಚಿಂಗ್*', 'ಬುಕಿಂಗ್*', 'ಪೇಮೆಂಟ್*', 'ಹೋಟೆಲ್*', 'ಟಿಕೆಟ್*',
    ],
    unpaid: [
      'not paid', 'unpaid', 'not refunding', 'not refunded', "won't refund", 'will not refund', 'not refund', 'no refund yet', 'did not pay', "didn't pay", 'not paying', 'has not paid', 'have not paid', 'not refunded', 'no refund',
      'refused', 'pending', 'owes', 'owe', 'due', 'not returned', 'not given', 'not received', 'still waiting', 'refund nahi',
      'nahi diya', 'nahi di', 'nahi mila', 'nahi mili', 'baki', 'bakaya', 'wapas nahi',
      'नहीं दिया', 'नहीं दी', 'नहीं दिए', 'नहीं मिला', 'नहीं मिली', 'नहीं मिले', 'नहीं लौटाए', 'नहीं लौटाया', 'वापस नहीं', 'बाकी', 'बकाया',
      'मना', 'इनकार', 'दिला नाही', 'दिले नाही', 'दिली नाही', 'मिळाला नाही', 'मिळाली नाही', 'मिळाले नाहीत', 'परत केले नाही', 'दिलेले नाही', 'थकबाकी', 'थकले', 'नकार',
      'नहीं दे रहा', 'नहीं दे रही', 'नहीं दे रहे', 'नहीं कर रहा', 'नहीं कर रही', 'नहीं कर रहे', 'nahi de raha', 'nahi kar raha', 'not giving', 'not returning',
      'देत नाही', 'देत नाहीत', 'करत नाही', 'परत करत नाही', 'ఇవ్వడం లేదు', 'చేయడం లేదు',
      'ఇవ్వలేదు', 'చెల్లించలేదు', 'రాలేదు', 'తిరిగి ఇవ్వలేదు', 'బాకీ', 'నిరాకరించారు', 'ఇవ్వడం లేదు',
      'ಕೊಟ್ಟಿಲ್ಲ', 'ಕೊಡುತ್ತಿಲ್ಲ', 'ಕೊಡ್ತಿಲ್ಲ', 'ಕೊಡಲಿಲ್ಲ', 'ಬಂದಿಲ್ಲ', 'ಸಿಕ್ಕಿಲ್ಲ', 'ಪಾವತಿಸಿಲ್ಲ', 'ಹಿಂದಿರುಗಿಸಿಲ್ಲ', 'ನಿರಾಕರಿಸ*', 'ಬಾಕಿ*',
    ],
  },

  // What the AI looks for in the story (server/src/routes/ai.js, AI mode only).
  story: {
    who: 'an Indian who is owed money by a person or an organisation (a college fee refund, unpaid salary, a freelance payment, an advance or booking refund…) that has not paid',
    about: 'the money owed',
    facts:
      'what happened, in order: what was paid or what work was done, what was agreed or promised, any rule or policy the other side gave, when and how the person asked for the money, what the other side said',
  },

  fields: [
    {
      id: 'claimantName',
      type: 'name',
      advocateLabel: 'Claimant name',
      label: { en: 'Your full name', hi: 'आपका पूरा नाम', mr: 'तुमचे पूर्ण नाव', te: 'మీ పూర్తి పేరు' },
      question: {
        en: 'What is your full name?',
        hi: 'आपका पूरा नाम क्या है?',
        mr: 'तुमचे पूर्ण नाव काय आहे?',
        te: 'మీ పూర్తి పేరు ఏమిటి?',
      },
    },
    {
      id: 'claimantAddress',
      type: 'address',
      advocateLabel: 'Claimant address',
      label: { en: 'Your address', hi: 'आपका पता', mr: 'तुमचा पत्ता', te: 'మీ చిరునామా' },
      question: {
        en: 'What is your full address, with the pincode?',
        hi: 'पिनकोड के साथ आपका पूरा पता क्या है?',
        mr: 'पिनकोडसह तुमचा पूर्ण पत्ता काय आहे?',
        te: 'పిన్‌కోడ్‌తో సహా మీ పూర్తి చిరునామా ఏమిటి?',
      },
    },
    {
      id: 'partyName',
      type: 'name',
      advocateLabel: 'Owed by (person or organisation)',
      label: { en: 'Who owes you', hi: 'किस पर पैसे बाकी हैं', mr: 'कोणाकडे पैसे थकले आहेत', te: 'ఎవరు బాకీ ఉన్నారు' },
      question: {
        en: 'Who owes you this money? Say the full name of the person, or of the college, company or business.',
        hi: 'ये पैसे किस पर बाकी हैं? उस व्यक्ति का, या कॉलेज, कंपनी या दुकान का पूरा नाम बताइए।',
        mr: 'हे पैसे कोणाकडे थकले आहेत? त्या व्यक्तीचे, किंवा कॉलेज, कंपनी किंवा व्यवसायाचे पूर्ण नाव सांगा.',
        te: 'ఈ డబ్బు మీకు ఎవరు బాకీ ఉన్నారు? ఆ వ్యక్తి పూర్తి పేరు, లేదా కాలేజీ, కంపెనీ, వ్యాపారం పేరు చెప్పండి.',
      },
    },
    {
      id: 'partyAddress',
      type: 'address',
      advocateLabel: 'Their address',
      label: { en: 'Their address', hi: 'उनका पता', mr: 'त्यांचा पत्ता', te: 'వారి చిరునామా' },
      question: {
        en: 'What is their full address, with the pincode?',
        hi: 'पिनकोड के साथ उनका पूरा पता क्या है?',
        mr: 'पिनकोडसह त्यांचा पूर्ण पत्ता काय आहे?',
        te: 'పిన్‌కోడ్‌తో సహా వారి పూర్తి చిరునామా ఏమిటి?',
      },
    },
    {
      id: 'owedAmount',
      type: 'amount',
      advocateLabel: 'Amount owed',
      label: { en: 'Amount owed', hi: 'बाकी रकम', mr: 'थकलेली रक्कम', te: 'బాకీ మొత్తం' },
      question: {
        en: 'How much money do they owe you?',
        hi: 'उन पर आपके कितने पैसे बाकी हैं?',
        mr: 'त्यांच्याकडे तुमचे किती पैसे थकले आहेत?',
        te: 'వారు మీకు ఎంత డబ్బు బాకీ ఉన్నారు?',
      },
    },
    {
      id: 'owedReason',
      type: 'text',
      advocateLabel: 'Reason it is owed',
      label: { en: 'Why they owe it', hi: 'पैसे क्यों बाकी हैं', mr: 'पैसे का थकले आहेत', te: 'ఎందుకు బాకీ' },
      question: {
        en: 'In one sentence, why do they owe you this money? For example: a refund of my college fee, or my salary for March.',
        hi: 'एक वाक्य में बताइए, ये पैसे आपको क्यों मिलने चाहिए? जैसे: मेरी कॉलेज फीस का रिफंड, या मार्च की मेरी तनख्वाह।',
        mr: 'एका वाक्यात सांगा, हे पैसे तुम्हाला का मिळायला हवेत? उदा.: माझ्या कॉलेज फीचा परतावा, किंवा मार्चचा माझा पगार.',
        te: 'ఒక్క వాక్యంలో చెప్పండి, ఈ డబ్బు మీకు ఎందుకు రావాలి? ఉదాహరణకు: నా కాలేజీ ఫీజు రీఫండ్, లేదా మార్చి నెల నా జీతం.',
      },
    },
    {
      id: 'owedDate',
      type: 'date',
      advocateLabel: 'Due since',
      label: { en: 'Due since', hi: 'कब से बाकी', mr: 'कधीपासून थकले', te: 'ఎప్పటి నుండి బాకీ' },
      question: {
        en: 'From which date should you have got this money? Say the date, or the month and year.',
        hi: 'ये पैसे आपको किस तारीख तक मिल जाने चाहिए थे? तारीख, या महीना और साल बताइए।',
        mr: 'हे पैसे तुम्हाला कोणत्या तारखेपर्यंत मिळायला हवे होते? तारीख, किंवा महिना आणि वर्ष सांगा.',
        te: 'ఈ డబ్బు మీకు ఏ తేదీకల్లా రావాలి? తేదీ, లేదా నెల మరియు సంవత్సరం చెప్పండి.',
      },
    },
    {
      id: 'owedPromise',
      type: 'note',
      advocateLabel: 'Promise or policy',
      label: { en: 'Promise or rule', hi: 'वादा या नियम', mr: 'वचन किंवा नियम', te: 'హామీ లేదా నియమం' },
      question: {
        en: 'Did they promise to pay, or is there a written rule or policy about this money? Tell me what it says, or say no.',
        hi: 'क्या उन्होंने पैसे देने का वादा किया था, या इसके बारे में कोई लिखा हुआ नियम या पॉलिसी है? वह बताइए, या ना कहिए।',
        mr: 'त्यांनी पैसे देण्याचे वचन दिले होते का, किंवा याबद्दल लिहिलेला नियम किंवा पॉलिसी आहे का? ते सांगा, किंवा नाही म्हणा.',
        te: 'వారు డబ్బు ఇస్తామని మాట ఇచ్చారా, లేదా దీని గురించి రాతపూర్వక నియమం లేదా పాలసీ ఉందా? అది చెప్పండి, లేదా కాదు అనండి.',
      },
    },
    {
      id: 'paymentMode',
      type: 'payment',
      // The reason already says salary, wages or the citizen's own work → this is not asked
      // ("for my work" is filled in; changeable in the summary).
      workIf: 'owedReason',
      // "work": nothing was paid to them; they owe you for your work (salary, freelance).
      modes: ['cash', 'upi', 'bank', 'cheque', 'card', 'work'],
      advocateLabel: 'Paid by',
      label: { en: 'How it was paid', hi: 'पैसे कैसे दिए', mr: 'पैसे कसे दिले', te: 'డబ్బు ఎలా చెల్లించారు' },
      question: {
        en: 'How did you pay them: cash, UPI, bank transfer, cheque or card? If they owe you for your work or salary, say: for my work.',
        hi: 'आपने उन्हें पैसे कैसे दिए थे: नकद, यूपीआई, बैंक ट्रांसफ़र, चेक या कार्ड? अगर पैसे आपके काम या तनख्वाह के हैं, तो कहिए: मेरे काम के।',
        mr: 'तुम्ही त्यांना पैसे कसे दिले: रोख, यूपीआय, बँक ट्रान्सफर, चेक की कार्ड? पैसे तुमच्या कामाचे किंवा पगाराचे असतील तर म्हणा: माझ्या कामाचे.',
        te: 'మీరు వారికి డబ్బు ఎలా చెల్లించారు: నగదు, యూపీఐ, బ్యాంక్ ట్రాన్స్‌ఫర్, చెక్ లేదా కార్డ్? మీ పని లేదా జీతం కోసం బాకీ అయితే, నా పని కోసం అని చెప్పండి.',
      },
    },
  ],

  // Words that pick a field in "change the …" (interview corrections). `other`
  // marks the other party ("their address").
  changeWords: {
    other: ['their', 'his', 'her', 'college', 'company', 'employer', 'उनका', 'उनके', 'उसका', 'कॉलेज', 'कंपनी', 'त्यांचा', 'त्यांचे', 'వారి', 'కాలేజీ', 'కంపెనీ', 'ಅವರ', 'ಕಾಲೇಜ*', 'ಕಂಪನಿ*'],
    owedReason: ['reason', 'why', 'kyon', 'क्यों', 'कारण', 'का', 'ఎందుకు', 'కారణం', 'ಕಾರಣ*', 'ಯಾಕೆ', 'ಏಕೆ'],
    owedDate: ['date', 'when', 'due', 'तारीख', 'कब', 'डेट', 'केव्हा', 'तारीख़', 'తేదీ', 'ఎప్పుడు', 'ದಿನಾಂಕ*', 'ತಾರೀಖು', 'ಯಾವಾಗ'],
    owedPromise: ['promise', 'policy', 'rule', 'wada', 'वादा', 'नियम', 'पॉलिसी', 'वचन', 'హామీ', 'నియమం', 'పాలసీ', 'ಭರವಸೆ*', 'ನಿಯಮ*', 'ಪಾಲಿಸಿ*'],
  },

  phrases: {
    payment: {
      cash: 'I paid the said amount to you in cash.',
      upi: 'I paid the said amount to you through UPI.',
      bank: 'I paid the said amount to you by bank transfer.',
      cheque: 'I paid the said amount to you by cheque.',
      card: 'I paid the said amount to you by card.',
      work: 'The said amount is due to me for work done and services given by me.',
    },
    paid: {
      en: { cash: 'you paid them in cash', upi: 'you paid them through UPI', bank: 'you paid them by bank transfer', cheque: 'you paid them by cheque', card: 'you paid them by card', work: 'the money is for your work' },
      hi: { cash: 'आपने नकद पैसे दिए थे', upi: 'आपने यूपीआई से पैसे दिए थे', bank: 'आपने बैंक ट्रांसफ़र से पैसे दिए थे', cheque: 'आपने चेक से पैसे दिए थे', card: 'आपने कार्ड से पैसे दिए थे', work: 'ये पैसे आपके काम के हैं' },
      mr: { cash: 'तुम्ही रोख पैसे दिले होते', upi: 'तुम्ही यूपीआयद्वारे पैसे दिले होते', bank: 'तुम्ही बँक ट्रान्सफरद्वारे पैसे दिले होते', cheque: 'तुम्ही चेकद्वारे पैसे दिले होते', card: 'तुम्ही कार्डद्वारे पैसे दिले होते', work: 'हे पैसे तुमच्या कामाचे आहेत' },
      te: { cash: 'మీరు నగదుగా చెల్లించారని', upi: 'మీరు యూపీఐ ద్వారా చెల్లించారని', bank: 'మీరు బ్యాంక్ ట్రాన్స్‌ఫర్ ద్వారా చెల్లించారని', cheque: 'మీరు చెక్ ద్వారా చెల్లించారని', card: 'మీరు కార్డ్ ద్వారా చెల్లించారని', work: 'ఈ డబ్బు మీ పని కోసం అని' },
    },
    promise: {
      en: ', that the following was promised or stated: “{x}”',
      hi: ', यह वादा किया गया था या यह कहा गया था: “{x}”',
      mr: ', असे वचन दिले होते किंवा असे सांगितले होते: “{x}”',
      te: ', ఇలా మాట ఇచ్చారని లేదా చెప్పారని: “{x}”',
    },
  },

  // The notice. Fixed, human-written legal skeleton (demand, 15 days, interest and
  // costs reserved). Only {facts} comes from the AI.
  notice: {
    title: 'LEGAL NOTICE',
    subtitle: 'Demand for payment of money owed',
    subject: 'Legal notice for payment of {money} owed to me',
    signoffRole: '(Claimant)',
    paragraphs: [
      { text: 'I, {claimantName}, residing at {claimantAddress}, state that you owe me a sum of {money} towards “{owedReason}”.' },
      { text: 'The said amount became payable to me on {owedDate}. {payment}' },
      { when: 'owedPromise', text: 'In this regard, the following was promised or stated: “{owedPromise}”.' },
      { when: 'facts', text: 'The facts in brief are as follows: {facts}' },
      { text: 'Despite my requests, you have not paid the said amount to me till date.' },
      { text: 'I therefore call upon you to pay me the sum of {money} within {days} (fifteen) days from the date of receipt of this notice.' },
      {
        text: 'Please take notice that if you fail to pay the said amount within {days} days, I shall be constrained to initiate appropriate legal proceedings against you for its recovery, entirely at your risk as to costs and consequences. I reserve my right to claim interest and the costs of legal proceedings in such proceedings.',
      },
    ],
  },

  // The plain-language summary, read aloud point by point.
  summary: {
    en: [
      'This is a legal notice from you, {from}, to {to}, at {toAddress}.',
      'It says that they owe you {amount} for “{reason}”, that it was due on {dueDate}, that {paid}{promise}, and that the money has not been paid.',
      'It asks them to pay {amount}. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court.',
      'They get {days} days from receiving the notice to pay you.',
      'If they do not pay within {days} days, you can file a case to get your money. An advocate checks this notice before it is final.',
    ],
    hi: [
      'यह आपकी, {from} की ओर से, {to} को, पता {toAddress} पर, भेजा जाने वाला लीगल नोटिस है।',
      'इसमें लिखा है कि उन पर आपके {amount} बाकी हैं, “{reason}” के लिए, ये पैसे {dueDate} तक मिलने थे, {paid}{promise}, और पैसे अभी तक नहीं मिले।',
      'इसमें उनसे {amount} देने को कहा गया है। अभी इससे ज़्यादा कुछ नहीं माँगा गया है, लेकिन अगर आप कोर्ट जाते हैं तो बाद में ब्याज और कानूनी खर्च माँगने का आपका हक़ बना रहता है।',
      'नोटिस मिलने के बाद उनके पास पैसे देने के लिए {days} दिन हैं।',
      'अगर {days} दिनों में पैसे नहीं दिए गए, तो आप अपने पैसे पाने के लिए केस कर सकते हैं। यह नोटिस पक्का होने से पहले एक वकील इसे जाँचते हैं।',
    ],
    mr: [
      'ही तुमच्याकडून, {from} यांच्याकडून, {to} यांना, {toAddress} या पत्त्यावर पाठवायची कायदेशीर नोटीस आहे.',
      'यात लिहिले आहे की त्यांच्याकडे तुमचे {amount} थकले आहेत, “{reason}” यासाठी, हे पैसे {dueDate} पर्यंत मिळायला हवे होते, {paid}{promise}, आणि पैसे अजून मिळालेले नाहीत.',
      'यात त्यांच्याकडे {amount} देण्याची मागणी केली आहे. सध्या यापेक्षा जास्त काही मागितलेले नाही, पण तुम्ही कोर्टात गेलात तर नंतर व्याज आणि कायदेशीर खर्च मागण्याचा तुमचा हक्क राखून ठेवला आहे.',
      'नोटीस मिळाल्यापासून त्यांच्याकडे पैसे देण्यासाठी {days} दिवस आहेत.',
      '{days} दिवसांत पैसे न दिल्यास, तुम्ही तुमचे पैसे मिळवण्यासाठी केस दाखल करू शकता. ही नोटीस अंतिम होण्यापूर्वी एक वकील ती तपासतात.',
    ],
    te: [
      'ఇది మీ నుండి, {from} నుండి, {to}కు, {toAddress} చిరునామాకు పంపే లీగల్ నోటీసు.',
      'వారు మీకు “{reason}” కోసం {amount} బాకీ ఉన్నారని, అది {dueDate}కల్లా రావాలని, {paid}{promise}, ఆ డబ్బు ఇంకా రాలేదని ఇందులో ఉంది.',
      'ఇందులో వారిని {amount} చెల్లించమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది.',
      'నోటీసు అందిన తర్వాత డబ్బు చెల్లించడానికి వారికి {days} రోజుల సమయం ఉంది.',
      '{days} రోజుల్లో డబ్బు చెల్లించకపోతే, మీ డబ్బు పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు.',
    ],
  },

  // The sample case ("Try a sample case"): a student whose college will not refund
  // ₹1,00,000 after withdrawing in the first year. `sampleLabel` is its button;
  // `script` holds the spoken answers the scripted interview plays (story, then
  // each answer and its "yes", then the final "yes").
  sampleLabel: {
    en: 'Try a fee-refund sample',
    hi: 'फीस रिफंड वाला नमूना केस आज़माइए',
    mr: 'फी परताव्याचा नमुना केस करून पाहा',
    te: 'ఫీజు రీఫండ్ నమూనా కేసు ప్రయత్నించండి',
  },
  script: {
    en: [
      'I withdrew from my engineering college after the first year and asked for my fee refund of one lakh rupees, but the college has not paid me anything',
      'yes',
      'My name is Neha Kulkarni', 'yes',
      '14 Saraswati Nagar, Kothrud, Pune 411038',
      'Sunrise College of Engineering', 'yes',
      'Survey No. 42, Hinjewadi Phase 1, Pune 411057',
      'one lakh rupees', 'yes',
      'the refund of my fee after I withdrew from the course in the first year',
      '31 August 2026', 'yes',
      'the college wrote that it would refund the fee within 30 days of my withdrawal on 1 August 2026',
      'by bank transfer',
      'yes, everything is correct',
    ],
    hi: [
      'मैंने पहले साल के बाद इंजीनियरिंग कॉलेज छोड़ दिया और एक लाख रुपये की फीस वापस माँगी, पर कॉलेज ने अभी तक कुछ नहीं दिया',
      'हाँ',
      'मेरा नाम नेहा कुलकर्णी है', 'हाँ',
      '14 सरस्वती नगर, कोथरूड, पुणे 411038',
      'सनराइज़ कॉलेज ऑफ़ इंजीनियरिंग', 'हाँ',
      'सर्वे नंबर 42, हिंजवडी फेज़ 1, पुणे 411057',
      'एक लाख रुपये', 'हाँ',
      'पहले साल में कोर्स छोड़ने के बाद मेरी फीस का रिफंड',
      '31 अगस्त 2026', 'हाँ',
      'कॉलेज ने लिखकर दिया था कि 1 अगस्त 2026 को कोर्स छोड़ने के 30 दिन में फीस लौटा देंगे',
      'बैंक ट्रांसफ़र से',
      'हाँ, सब सही है',
    ],
    mr: [
      'मी पहिल्या वर्षानंतर इंजिनिअरिंग कॉलेज सोडले आणि एक लाख रुपयांची फी परत मागितली, पण कॉलेजने अजून काहीही दिलेले नाही',
      'हो',
      'माझे नाव नेहा कुलकर्णी आहे', 'हो',
      '14 सरस्वती नगर, कोथरूड, पुणे 411038',
      'सनराइज कॉलेज ऑफ इंजिनिअरिंग', 'हो',
      'सर्व्हे नंबर 42, हिंजवडी फेज 1, पुणे 411057',
      'एक लाख रुपये', 'हो',
      'पहिल्या वर्षी कोर्स सोडल्यानंतर माझ्या फीचा परतावा',
      '31 ऑगस्ट 2026', 'हो',
      'कॉलेजने लेखी दिले होते की 1 ऑगस्ट 2026 रोजी कोर्स सोडल्यापासून 30 दिवसांत फी परत करू',
      'बँक ट्रान्सफरद्वारे',
      'हो, सगळे बरोबर आहे',
    ],
    te: [
      'మొదటి సంవత్సరం తర్వాత నేను ఇంజనీరింగ్ కాలేజీ మానేసి లక్ష రూపాయల ఫీజు తిరిగి అడిగాను, కానీ కాలేజీ ఇంకా ఏమీ ఇవ్వలేదు',
      'అవును',
      'నా పేరు నేహా కులకర్ణి', 'అవును',
      '14 సరస్వతి నగర్, కోత్రుడ్, పుణె 411038',
      'సన్‌రైజ్ కాలేజ్ ఆఫ్ ఇంజనీరింగ్', 'అవును',
      'సర్వే నంబర్ 42, హింజెవాడి ఫేజ్ 1, పుణె 411057',
      'లక్ష రూపాయలు', 'అవును',
      'మొదటి సంవత్సరంలో కోర్సు మానేసిన తర్వాత నా ఫీజు రీఫండ్',
      '31 ఆగస్టు 2026', 'అవును',
      '1 ఆగస్టు 2026న కోర్సు మానేసిన 30 రోజుల్లో ఫీజు తిరిగి ఇస్తామని కాలేజీ రాసి ఇచ్చింది',
      'బ్యాంక్ ట్రాన్స్‌ఫర్ ద్వారా',
      'అవును, అన్నీ సరిగ్గా ఉన్నాయి',
    ],
  },
  sample: {
    en: {
      problem:
        'I withdrew from my engineering college after the first year and asked for my fee refund of one lakh rupees. The college said it would refund the fee within 30 days, but it has not paid me anything.',
      fields: {
        claimantName: { text: 'Neha Kulkarni' },
        claimantAddress: { text: '14 Saraswati Nagar, Kothrud, Pune 411038' },
        partyName: { text: 'Sunrise College of Engineering' },
        partyAddress: { text: 'Survey No. 42, Hinjewadi Phase 1, Pune 411057' },
        owedAmount: { amount: 100000 },
        owedReason: { text: 'the refund of my fee after I withdrew from the course in the first year' },
        owedDate: { iso: '2026-08-31', precision: 'day' },
        owedPromise: { kind: 'text', text: 'the college wrote that it would refund the fee within 30 days of my withdrawal on 1 August 2026' },
        paymentMode: { mode: 'bank' },
      },
    },
    hi: {
      problem: 'मैंने पहले साल के बाद इंजीनियरिंग कॉलेज छोड़ दिया और एक लाख रुपये की फीस वापस माँगी। कॉलेज ने 30 दिन में फीस लौटाने को कहा था, पर अभी तक कुछ नहीं दिया।',
      fields: {
        claimantName: { text: 'नेहा कुलकर्णी' },
        claimantAddress: { text: '14 सरस्वती नगर, कोथरूड, पुणे 411038' },
        partyName: { text: 'सनराइज़ कॉलेज ऑफ़ इंजीनियरिंग' },
        partyAddress: { text: 'सर्वे नंबर 42, हिंजवडी फेज़ 1, पुणे 411057' },
        owedAmount: { amount: 100000 },
        owedReason: { text: 'पहले साल में कोर्स छोड़ने के बाद मेरी फीस का रिफंड', en: 'the refund of my fee after I withdrew from the course in the first year' },
        owedDate: { iso: '2026-08-31', precision: 'day' },
        owedPromise: {
          kind: 'text',
          text: 'कॉलेज ने लिखकर दिया था कि 1 अगस्त 2026 को कोर्स छोड़ने के 30 दिन में फीस लौटा देंगे',
          en: 'the college wrote that it would refund the fee within 30 days of my withdrawal on 1 August 2026',
        },
        paymentMode: { mode: 'bank' },
      },
    },
    mr: {
      problem: 'मी पहिल्या वर्षानंतर इंजिनिअरिंग कॉलेज सोडले आणि एक लाख रुपयांची फी परत मागितली. कॉलेजने 30 दिवसांत फी परत करू असे सांगितले होते, पण अजून काहीही दिलेले नाही.',
      fields: {
        claimantName: { text: 'नेहा कुलकर्णी' },
        claimantAddress: { text: '14 सरस्वती नगर, कोथरूड, पुणे 411038' },
        partyName: { text: 'सनराइज कॉलेज ऑफ इंजिनिअरिंग' },
        partyAddress: { text: 'सर्व्हे नंबर 42, हिंजवडी फेज 1, पुणे 411057' },
        owedAmount: { amount: 100000 },
        owedReason: { text: 'पहिल्या वर्षी कोर्स सोडल्यानंतर माझ्या फीचा परतावा', en: 'the refund of my fee after I withdrew from the course in the first year' },
        owedDate: { iso: '2026-08-31', precision: 'day' },
        owedPromise: {
          kind: 'text',
          text: 'कॉलेजने लेखी दिले होते की 1 ऑगस्ट 2026 रोजी कोर्स सोडल्यापासून 30 दिवसांत फी परत करू',
          en: 'the college wrote that it would refund the fee within 30 days of my withdrawal on 1 August 2026',
        },
        paymentMode: { mode: 'bank' },
      },
    },
    te: {
      problem: 'మొదటి సంవత్సరం తర్వాత నేను ఇంజనీరింగ్ కాలేజీ మానేసి, లక్ష రూపాయల ఫీజు తిరిగి అడిగాను. కాలేజీ 30 రోజుల్లో ఫీజు తిరిగి ఇస్తామని చెప్పింది, కానీ ఇంకా ఏమీ ఇవ్వలేదు.',
      fields: {
        claimantName: { text: 'నేహా కులకర్ణి' },
        claimantAddress: { text: '14 సరస్వతి నగర్, కోత్రుడ్, పుణె 411038' },
        partyName: { text: 'సన్‌రైజ్ కాలేజ్ ఆఫ్ ఇంజనీరింగ్' },
        partyAddress: { text: 'సర్వే నంబర్ 42, హింజెవాడి ఫేజ్ 1, పుణె 411057' },
        owedAmount: { amount: 100000 },
        owedReason: { text: 'మొదటి సంవత్సరంలో కోర్సు మానేసిన తర్వాత నా ఫీజు రీఫండ్', en: 'the refund of my fee after I withdrew from the course in the first year' },
        owedDate: { iso: '2026-08-31', precision: 'day' },
        owedPromise: {
          kind: 'text',
          text: '1 ఆగస్టు 2026న కోర్సు మానేసిన 30 రోజుల్లో ఫీజు తిరిగి ఇస్తామని కాలేజీ రాసి ఇచ్చింది',
          en: 'the college wrote that it would refund the fee within 30 days of my withdrawal on 1 August 2026',
        },
        paymentMode: { mode: 'bank' },
      },
    },
  },
};
