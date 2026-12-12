// Every sentence Arzi shows or speaks, per language.
import { TE } from './i18n-te.js';
import { R3 } from './i18n-r3.js';
import { UX } from './i18n-ux.js';
import { FINALE } from './i18n-finale.js';
import { VOICE } from './i18n-voice.js';
import { BETA_STRINGS } from './i18n-beta/index.js';
import { POLISH } from './i18n-polish.js';
import { FINALE_SAT } from './i18n-finale-sat.js';
import { CHECK } from './i18n-check.js';
import { FAMILIES } from './families/index.js';
export { DOCS_TO_BRING } from './i18n-r3.js';
// Step 1 holds the home screen lines; later steps add the interview lines here.
const STRINGS = {
  en: {
    tagline: 'Speak your problem. Get a notice reviewed by an advocate.',
    chooseLanguage: 'Choose your language',
    tapToSpeak: 'Tap and speak',
    greeting:
      'Namaste, I am Arzi. I help you make a legal notice by speaking. Please tell me your problem in your own words.',
    notLegalAdvice: 'Prototype — not legal advice',
    unsupportedBrowser:
      'Voice input does not work in this browser. Please open Arzi in Google Chrome or Microsoft Edge.',
    history: 'My documents',
    listening: 'Listening… speak now',
    youSaid: 'You said',
    couldNotHear:
      'I could not hear you clearly. Please move to a quieter place or hold the phone closer, and try again.',
    notUnderstood: 'Sorry, I did not understand that. Please say it again.',
    silenceRepeat: 'I did not hear anything. Let me ask again.',
    pausedPrompt: 'I have paused. Tap the button when you are ready.',
    tapToContinue: 'Tap to continue',
    typeInstead: 'Type your answer here',
    keyboardHelp: 'Voice is not working well. You can type your answer instead.',
    send: 'Send',
    micDenied: 'Arzi cannot use the microphone. Please allow microphone access in your browser settings, or type your answer.',
    speechNetwork: 'Voice needs an internet connection. Please check your internet, or type your answer.',
    langUnsupported: 'This browser cannot understand this language by voice. Please type your answer, or choose another language.',
    stop: 'Stop',
  },
  hi: {
    tagline: 'अपनी समस्या बोलिए। वकील से जाँचा नोटिस पाइए।',
    chooseLanguage: 'अपनी भाषा चुनिए',
    tapToSpeak: 'दबाइए और बोलिए',
    greeting:
      'नमस्ते, मैं अर्ज़ी हूँ। अर्ज़ी से आप बोलकर लीगल नोटिस बना सकते हैं। कृपया अपनी समस्या अपने शब्दों में बताइए।',
    notLegalAdvice: 'प्रोटोटाइप — यह कानूनी सलाह नहीं है',
    unsupportedBrowser:
      'इस ब्राउज़र में आवाज़ से बोलना काम नहीं करता। कृपया अर्ज़ी को Google Chrome या Microsoft Edge में खोलिए।',
    history: 'मेरे दस्तावेज़',
    listening: 'माइक चालू है… अब बोलिए',
    youSaid: 'आपने कहा',
    couldNotHear:
      'मुझे आपकी आवाज़ साफ़ नहीं सुनाई दी। कृपया किसी शांत जगह पर जाइए या फ़ोन को पास रखिए, और फिर से बोलिए।',
    notUnderstood: 'माफ़ कीजिए, मैं समझ नहीं पाई। कृपया फिर से बोलिए।',
    silenceRepeat: 'मुझे कुछ सुनाई नहीं दिया। सवाल फिर से सुनिए।',
    pausedPrompt: 'बातचीत रुकी हुई है। जब आप तैयार हों, बटन दबाइए।',
    tapToContinue: 'आगे बढ़ने के लिए दबाइए',
    typeInstead: 'अपना जवाब यहाँ लिखिए',
    keyboardHelp: 'आवाज़ ठीक से काम नहीं कर रही। आप अपना जवाब लिख भी सकते हैं।',
    send: 'भेजिए',
    micDenied: 'अर्ज़ी माइक्रोफ़ोन का उपयोग नहीं कर पा रही। कृपया ब्राउज़र सेटिंग में माइक्रोफ़ोन की अनुमति दीजिए, या अपना जवाब लिखिए।',
    speechNetwork: 'आवाज़ के लिए इंटरनेट चाहिए। कृपया इंटरनेट जाँचिए, या अपना जवाब लिखिए।',
    langUnsupported: 'यह ब्राउज़र इस भाषा में आवाज़ नहीं समझ पाता। कृपया अपना जवाब लिखिए, या दूसरी भाषा चुनिए।',
    stop: 'रोकिए',
  },
  mr: {
    tagline: 'तुमची अडचण बोला. वकिलाने तपासलेली नोटीस मिळवा.',
    chooseLanguage: 'तुमची भाषा निवडा',
    tapToSpeak: 'दाबा आणि बोला',
    greeting:
      'नमस्कार, मी अर्ज़ी आहे. अर्ज़ीने तुम्ही बोलून कायदेशीर नोटीस तयार करू शकता. कृपया तुमची अडचण तुमच्या शब्दांत सांगा.',
    notLegalAdvice: 'प्रोटोटाइप — हा कायदेशीर सल्ला नाही',
    unsupportedBrowser:
      'या ब्राउझरमध्ये आवाजाने बोलणे चालत नाही. कृपया अर्ज़ी Google Chrome किंवा Microsoft Edge मध्ये उघडा.',
    history: 'माझी कागदपत्रे',
    listening: 'ऐकत आहे… आता बोला',
    youSaid: 'तुम्ही म्हणालात',
    couldNotHear:
      'मला तुमचा आवाज स्पष्ट ऐकू आला नाही. कृपया शांत जागी जा किंवा फोन जवळ धरा, आणि पुन्हा बोला.',
    notUnderstood: 'माफ करा, मला समजले नाही. कृपया पुन्हा सांगा.',
    silenceRepeat: 'मला काहीच ऐकू आले नाही. प्रश्न पुन्हा ऐका.',
    pausedPrompt: 'संभाषण थांबले आहे. तुम्ही तयार असाल तेव्हा बटण दाबा.',
    tapToContinue: 'पुढे जाण्यासाठी दाबा',
    typeInstead: 'तुमचे उत्तर इथे लिहा',
    keyboardHelp: 'आवाज नीट काम करत नाही. तुम्ही तुमचे उत्तर लिहूही शकता.',
    send: 'पाठवा',
    micDenied: 'अर्ज़ी मायक्रोफोन वापरू शकत नाही. कृपया ब्राउझर सेटिंगमध्ये मायक्रोफोनची परवानगी द्या, किंवा तुमचे उत्तर लिहा.',
    speechNetwork: 'आवाजासाठी इंटरनेट लागते. कृपया इंटरनेट तपासा, किंवा तुमचे उत्तर लिहा.',
    langUnsupported: 'हा ब्राउझर या भाषेतील आवाज समजू शकत नाही. कृपया तुमचे उत्तर लिहा, किंवा दुसरी भाषा निवडा.',
    stop: 'थांबा',
  },
};

// Lines used by the interview (step 4).
const INTERVIEW = {
  en: {
    confirmDeposit:
      'Your landlord has not returned your deposit. I will make a legal notice. Is that right? Say yes or no.',
    describeAgain: 'Okay. Please tell me your problem again, in your own words.',
    wrongRequest:
      'Sorry, right now Arzi can only make a legal notice for a security deposit that was not returned.',
    offerNote: 'Shall I note your problem so an advocate can look at it? Say yes or no.',
    noted: 'I have noted your problem. An advocate will look at it. Thank you.',
    notNoted: 'Okay. Thank you for using Arzi.',
    emergency: 'This sounds like an emergency. Please call 112 right now. I have stopped making the notice.',
    emergencyTitle: 'Emergency? Call 112',
    emergencyBody: 'If you are in danger or someone has hurt you, call 112 now. Arzi has stopped making the notice.',
    callNow: 'Call 112',
    confirmHeard: 'I heard: {value}. Is that right? Say yes or no.',
    sayAgain: 'Okay, please say it again.',
    pleaseType: 'Please type it, so I get it exactly right.',
    summaryIntro: 'Here is what I have noted.',
    summaryAsk: 'Is everything correct? Say yes, or tell me what to change, for example: change the amount.',
    whichField: 'Which detail should I change? For example, say: the amount, or the landlord’s name.',
    allSet: 'Thank you. Everything is ready. I will now prepare your legal notice.',
    languageChanged: 'Okay, I will speak in English.',
    startOver: 'Start again',
    readyTitle: 'Details confirmed',
    otherTitle: 'Not a deposit problem',
    step: 'Question {n} of {total}',
    sameAsAbove: '(same as rented place)',
  },
  hi: {
    confirmDeposit:
      'आपके मकान मालिक ने आपका डिपॉज़िट वापस नहीं किया है। इसके लिए एक लीगल नोटिस बनाया जाएगा। क्या यह सही है? हाँ या ना बोलिए।',
    describeAgain: 'ठीक है। कृपया अपनी समस्या फिर से अपने शब्दों में बताइए।',
    wrongRequest: 'माफ़ कीजिए, अभी अर्ज़ी सिर्फ़ वापस न किए गए सिक्योरिटी डिपॉज़िट का लीगल नोटिस बना सकती है।',
    offerNote: 'क्या मैं आपकी समस्या लिख लूँ ताकि कोई वकील उसे देख सके? हाँ या ना बोलिए।',
    noted: 'मैंने आपकी समस्या लिख ली है। एक वकील उसे देखेंगे। धन्यवाद।',
    notNoted: 'ठीक है। अर्ज़ी का उपयोग करने के लिए धन्यवाद।',
    emergency: 'यह आपातकाल लगता है। कृपया अभी 112 पर कॉल कीजिए। मैंने नोटिस बनाना रोक दिया है।',
    emergencyTitle: 'आपातकाल? 112 पर कॉल करें',
    emergencyBody: 'अगर आप खतरे में हैं या किसी ने आपको चोट पहुँचाई है, तो अभी 112 पर कॉल कीजिए। अर्ज़ी ने नोटिस बनाना रोक दिया है।',
    callNow: '112 पर कॉल करें',
    confirmHeard: 'मैंने सुना: {value}। क्या यह सही है? हाँ या ना बोलिए।',
    sayAgain: 'ठीक है, कृपया फिर से बोलिए।',
    pleaseType: 'कृपया इसे लिख दीजिए, ताकि मैं बिल्कुल सही लिखूँ।',
    summaryIntro: 'मैंने यह जानकारी लिखी है।',
    summaryAsk: 'क्या सब कुछ सही है? हाँ बोलिए, या बताइए क्या बदलना है, जैसे: रकम बदलो।',
    whichField: 'कौन सी जानकारी बदलनी है? जैसे बोलिए: रकम, या मकान मालिक का नाम।',
    allSet: 'धन्यवाद। सारी जानकारी तैयार है। अब आपका लीगल नोटिस तैयार किया जाएगा।',
    languageChanged: 'ठीक है, अब बातचीत हिंदी में होगी।',
    startOver: 'फिर से शुरू करें',
    readyTitle: 'जानकारी पक्की हुई',
    otherTitle: 'यह डिपॉज़िट की समस्या नहीं है',
    step: 'सवाल {n} / {total}',
    sameAsAbove: '(किराए वाले घर का ही पता)',
  },
  mr: {
    confirmDeposit:
      'तुमच्या घरमालकाने तुमची अनामत रक्कम परत केलेली नाही. मी एक कायदेशीर नोटीस तयार करेन. हे बरोबर आहे का? हो किंवा नाही म्हणा.',
    describeAgain: 'ठीक आहे. कृपया तुमची अडचण पुन्हा तुमच्या शब्दांत सांगा.',
    wrongRequest: 'माफ करा, सध्या अर्ज़ी फक्त परत न केलेल्या अनामत रकमेसाठी कायदेशीर नोटीस तयार करू शकते.',
    offerNote: 'वकिलांनी पाहावी म्हणून मी तुमची अडचण नोंदवून ठेवू का? हो किंवा नाही म्हणा.',
    noted: 'मी तुमची अडचण नोंदवली आहे. एक वकील ती पाहतील. धन्यवाद.',
    notNoted: 'ठीक आहे. अर्ज़ी वापरल्याबद्दल धन्यवाद.',
    emergency: 'ही आणीबाणी वाटते. कृपया आत्ताच 112 वर फोन करा. मी नोटीस तयार करणे थांबवले आहे.',
    emergencyTitle: 'आणीबाणी? 112 वर फोन करा',
    emergencyBody: 'तुम्ही धोक्यात असाल किंवा कोणी तुम्हाला इजा केली असेल, तर आत्ताच 112 वर फोन करा. अर्ज़ीने नोटीस तयार करणे थांबवले आहे.',
    callNow: '112 वर फोन करा',
    confirmHeard: 'मी ऐकले: {value}. हे बरोबर आहे का? हो किंवा नाही म्हणा.',
    sayAgain: 'ठीक आहे, कृपया पुन्हा सांगा.',
    pleaseType: 'कृपया हे लिहा, म्हणजे मी अगदी बरोबर लिहीन.',
    summaryIntro: 'मी ही माहिती नोंदवली आहे.',
    summaryAsk: 'सगळे बरोबर आहे का? हो म्हणा, किंवा काय बदलायचे ते सांगा, जसे: रक्कम बदला.',
    whichField: 'कोणती माहिती बदलायची आहे? जसे म्हणा: रक्कम, किंवा घरमालकाचे नाव.',
    allSet: 'धन्यवाद. सगळी माहिती तयार आहे. आता तुमची कायदेशीर नोटीस तयार केली जाईल.',
    languageChanged: 'ठीक आहे, आता संभाषण मराठीत होईल.',
    startOver: 'पुन्हा सुरू करा',
    readyTitle: 'माहिती पक्की झाली',
    otherTitle: 'ही अनामत रकमेची अडचण नाही',
    step: 'प्रश्न {n} / {total}',
    sameAsAbove: '(भाड्याच्या घराचाच पत्ता)',
  },
};
for (const lang of Object.keys(INTERVIEW)) Object.assign(STRINGS[lang], INTERVIEW[lang]);

// Lines for saving the document and its status page (step 5).
const STATUS = {
  en: {
    saving: 'Saving your details…',
    saveFailed: 'Could not save. Please check your internet and try again.',
    retry: 'Try again',
    status_pending_review: 'Sent to advocate for checking',
    status_changes_requested: 'The advocate asked for changes',
    status_approved: 'Checked and approved by the advocate',
    status_consented: 'Approved and agreed',
    sentSpoken: 'Your legal notice has been sent to an advocate for checking. This page will update by itself when the advocate has checked it.',
    approvedSpoken: 'Good news. The advocate has checked and approved your legal notice. Tap the big button to hear it and give your consent.',
    changesSpoken: 'The advocate has asked for some changes. Please see the note on the screen.',
    autoUpdate: 'This page updates by itself.',
    summaryHeading: 'In simple words',
    noticeHeading: 'Legal notice (English)',
    detailsHeading: 'Your details',
    advocateNote: 'Note from the advocate',
    newNotice: 'Make a new notice',
    notFound: 'This document was not found on this device.',
    offline: 'No connection. Trying again…',
    version: 'Version {n}',
    fixDetails: 'Fix my details',
    fixIntro: 'The advocate wrote: {note}. Let us fix your details.',
    fixSent: 'Thank you. Your corrected notice has been sent back to the advocate.',
    fixTitle: 'Fix your details',
  },
  hi: {
    saving: 'आपकी जानकारी सेव हो रही है…',
    saveFailed: 'सेव नहीं हो सका। कृपया इंटरनेट जाँचिए और फिर से कोशिश कीजिए।',
    retry: 'फिर से कोशिश करें',
    status_pending_review: 'वकील को जाँच के लिए भेजा गया',
    status_changes_requested: 'वकील ने बदलाव माँगे हैं',
    status_approved: 'वकील ने जाँच कर मंज़ूरी दी',
    status_consented: 'मंज़ूर और सहमति दी गई',
    sentSpoken: 'आपका लीगल नोटिस जाँच के लिए वकील को भेज दिया गया है। जब वकील इसे जाँच लेंगे, तो यह पेज अपने आप बदल जाएगा।',
    approvedSpoken: 'अच्छी खबर। वकील ने आपका लीगल नोटिस जाँच कर मंज़ूर कर दिया है। इसे सुनने और सहमति देने के लिए बड़ा बटन दबाइए।',
    changesSpoken: 'वकील ने कुछ बदलाव माँगे हैं। कृपया स्क्रीन पर लिखा नोट देखिए।',
    autoUpdate: 'यह पेज अपने आप अपडेट होता है।',
    summaryHeading: 'आसान शब्दों में',
    noticeHeading: 'लीगल नोटिस (अंग्रेज़ी में)',
    detailsHeading: 'आपकी जानकारी',
    advocateNote: 'वकील का नोट',
    newNotice: 'नया नोटिस बनाएँ',
    notFound: 'यह दस्तावेज़ इस फ़ोन पर नहीं मिला।',
    offline: 'कनेक्शन नहीं है। फिर से कोशिश कर रहे हैं…',
    version: 'संस्करण {n}',
    fixDetails: 'मेरी जानकारी ठीक करें',
    fixIntro: 'वकील ने लिखा है: {note}। चलिए आपकी जानकारी ठीक करते हैं।',
    fixSent: 'धन्यवाद। ठीक किया हुआ नोटिस फिर से वकील को भेज दिया गया है।',
    fixTitle: 'अपनी जानकारी ठीक करें',
  },
  mr: {
    saving: 'तुमची माहिती सेव्ह होत आहे…',
    saveFailed: 'सेव्ह झाले नाही. कृपया इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.',
    retry: 'पुन्हा प्रयत्न करा',
    status_pending_review: 'तपासणीसाठी वकिलांकडे पाठवली',
    status_changes_requested: 'वकिलांनी बदल सुचवले आहेत',
    status_approved: 'वकिलांनी तपासून मंजूर केली',
    status_consented: 'मंजूर आणि संमती दिली',
    sentSpoken: 'तुमची कायदेशीर नोटीस तपासणीसाठी वकिलांकडे पाठवली आहे. वकिलांनी तपासल्यावर हे पान आपोआप बदलेल.',
    approvedSpoken: 'चांगली बातमी. वकिलांनी तुमची कायदेशीर नोटीस तपासून मंजूर केली आहे. ती ऐकण्यासाठी आणि संमती देण्यासाठी मोठे बटण दाबा.',
    changesSpoken: 'वकिलांनी काही बदल सुचवले आहेत. कृपया स्क्रीनवरील नोंद पाहा.',
    autoUpdate: 'हे पान आपोआप अपडेट होते.',
    summaryHeading: 'सोप्या शब्दांत',
    noticeHeading: 'कायदेशीर नोटीस (इंग्रजीत)',
    detailsHeading: 'तुमची माहिती',
    advocateNote: 'वकिलांची नोंद',
    newNotice: 'नवीन नोटीस तयार करा',
    notFound: 'हे कागदपत्र या फोनवर सापडले नाही.',
    offline: 'कनेक्शन नाही. पुन्हा प्रयत्न करत आहे…',
    version: 'आवृत्ती {n}',
    fixDetails: 'माझी माहिती दुरुस्त करा',
    fixIntro: 'वकिलांनी लिहिले आहे: {note}. चला, तुमची माहिती दुरुस्त करूया.',
    fixSent: 'धन्यवाद. दुरुस्त केलेली नोटीस पुन्हा वकिलांकडे पाठवली आहे.',
    fixTitle: 'तुमची माहिती दुरुस्त करा',
  },
};
for (const lang of Object.keys(STATUS)) Object.assign(STRINGS[lang], STATUS[lang]);

// Read-back and spoken consent (step 7).
const CONSENT = {
  en: {
    listenAndAgree: 'Listen and give consent',
    readbackIntro: 'Your legal notice has been approved by the advocate. Here is what it says, in simple words.',
    point: 'Point {n}.',
    consentAsk: 'Did you understand this document and do you agree? Say: yes, I understood and I agree.',
    consentHelp: 'You can also say “read again”, or “English” to hear the full notice in English.',
    englishIntro: 'Here is the full legal notice, in English.',
    consentThanks: 'Thank you. Your consent has been recorded and saved with your document.',
    consentDeclined:
      'Okay. I have not recorded your agreement. You can listen again any time, or talk to the advocate.',
    agreeButton: 'I understood and I agree',
    hearEnglish: 'Hear it in English',
    readAgain: 'Read again',
    recordingNow: 'Recording your answer…',
    consentTitle: 'Your consent',
    consentVoice: 'Your spoken consent, recorded on {date}',
    consentButton: 'Agreed by tapping the button on {date} (voice could not be recorded)',
    consentButtonAudio: 'Agreed by tapping the button on {date}; your voice was recorded',
    micBusy: 'Voice is not working right now. Your voice is still being recorded: tap the button if you understood and agree.',
  },
  hi: {
    listenAndAgree: 'सुनिए और सहमति दीजिए',
    readbackIntro: 'वकील ने आपका लीगल नोटिस मंज़ूर कर दिया है। आसान शब्दों में इसमें यह लिखा है।',
    point: 'बिंदु {n}।',
    consentAsk: 'क्या आपको यह दस्तावेज़ समझ आया और क्या आप सहमत हैं? बोलिए: हाँ, मुझे समझ आ गया और मैं सहमत हूँ।',
    consentHelp: 'आप “फिर से पढ़ो” भी बोल सकते हैं, या पूरा नोटिस अंग्रेज़ी में सुनने के लिए “अंग्रेज़ी” बोलिए।',
    englishIntro: 'यह रहा पूरा लीगल नोटिस, अंग्रेज़ी में।',
    consentThanks: 'धन्यवाद। आपकी सहमति रिकॉर्ड हो गई है और आपके दस्तावेज़ के साथ सेव कर दी गई है।',
    consentDeclined: 'ठीक है। मैंने आपकी सहमति रिकॉर्ड नहीं की है। आप कभी भी फिर से सुन सकते हैं, या वकील से बात कर सकते हैं।',
    agreeButton: 'मुझे समझ आ गया, मैं सहमत हूँ',
    hearEnglish: 'अंग्रेज़ी में सुनिए',
    readAgain: 'फिर से सुनिए',
    recordingNow: 'आपका जवाब रिकॉर्ड हो रहा है…',
    consentTitle: 'आपकी सहमति',
    consentVoice: 'आपकी बोली हुई सहमति, {date} को रिकॉर्ड की गई',
    consentButton: '{date} को बटन दबाकर सहमति दी गई (आवाज़ रिकॉर्ड नहीं हो सकी)',
    consentButtonAudio: '{date} को बटन दबाकर सहमति दी गई; आपकी आवाज़ रिकॉर्ड की गई',
    micBusy: 'अभी आवाज़ पहचानना काम नहीं कर रहा। आपकी आवाज़ रिकॉर्ड हो रही है: अगर आप समझ गए और सहमत हैं तो बटन दबाइए।',
  },
  mr: {
    listenAndAgree: 'ऐका आणि संमती द्या',
    readbackIntro: 'वकिलांनी तुमची कायदेशीर नोटीस मंजूर केली आहे. सोप्या शब्दांत त्यात हे लिहिले आहे.',
    point: 'मुद्दा {n}.',
    consentAsk: 'तुम्हाला हे कागदपत्र समजले का आणि तुम्ही सहमत आहात का? म्हणा: हो, मला समजले आणि मी सहमत आहे.',
    consentHelp: 'तुम्ही “पुन्हा वाचा” असेही म्हणू शकता, किंवा पूर्ण नोटीस इंग्रजीत ऐकण्यासाठी “इंग्रजी” म्हणा.',
    englishIntro: 'ही पूर्ण कायदेशीर नोटीस, इंग्रजीत.',
    consentThanks: 'धन्यवाद. तुमची संमती रेकॉर्ड झाली आहे आणि तुमच्या कागदपत्रासोबत सेव्ह केली आहे.',
    consentDeclined: 'ठीक आहे. मी तुमची संमती रेकॉर्ड केलेली नाही. तुम्ही केव्हाही पुन्हा ऐकू शकता, किंवा वकिलांशी बोलू शकता.',
    agreeButton: 'मला समजले आणि मी सहमत आहे',
    hearEnglish: 'इंग्रजीत ऐका',
    readAgain: 'पुन्हा ऐका',
    recordingNow: 'तुमचे उत्तर रेकॉर्ड होत आहे…',
    consentTitle: 'तुमची संमती',
    consentVoice: 'तुमची बोललेली संमती, {date} रोजी रेकॉर्ड केली',
    consentButton: '{date} रोजी बटण दाबून संमती दिली (आवाज रेकॉर्ड होऊ शकला नाही)',
    consentButtonAudio: '{date} रोजी बटण दाबून संमती दिली; तुमचा आवाज रेकॉर्ड केला',
    micBusy: 'सध्या आवाज ओळखणे काम करत नाही. तुमचा आवाज रेकॉर्ड होत आहे: समजले असेल आणि सहमत असाल तर बटण दाबा.',
  },
};
for (const lang of Object.keys(CONSENT)) Object.assign(STRINGS[lang], CONSENT[lang]);

// PDF, history and sharing (step 8).
const HISTORY = {
  en: {
    downloadPdf: 'Download PDF',
    shareWhatsApp: 'Share on WhatsApp',
    shareMessage: 'My legal notice for the security deposit, checked by an advocate (made with Arzi): {url}',
    noDocuments: 'You have no documents on this phone yet.',
    earlierVersions: 'Earlier versions',
    author_system: 'First draft',
    author_citizen: 'Your correction',
    author_advocate: 'Advocate’s edit',
    openDocument: 'Open',
    madeOn: 'Made on {date}',
    shareFailed: 'Could not create the share link. Please try again.',
  },
  hi: {
    downloadPdf: 'PDF डाउनलोड करें',
    shareWhatsApp: 'WhatsApp पर भेजें',
    shareMessage: 'सिक्योरिटी डिपॉज़िट के लिए मेरा लीगल नोटिस, वकील से जाँचा हुआ (अर्ज़ी से बनाया): {url}',
    noDocuments: 'इस फ़ोन पर अभी कोई दस्तावेज़ नहीं है।',
    earlierVersions: 'पुराने संस्करण',
    author_system: 'पहला ड्राफ़्ट',
    author_citizen: 'आपका सुधार',
    author_advocate: 'वकील का बदलाव',
    openDocument: 'खोलें',
    madeOn: '{date} को बना',
    shareFailed: 'शेयर लिंक नहीं बन सका। कृपया फिर से कोशिश कीजिए।',
  },
  mr: {
    downloadPdf: 'PDF डाउनलोड करा',
    shareWhatsApp: 'WhatsApp वर पाठवा',
    shareMessage: 'अनामत रकमेसाठी माझी कायदेशीर नोटीस, वकिलांनी तपासलेली (अर्ज़ीने तयार केली): {url}',
    noDocuments: 'या फोनवर अजून कोणतेही कागदपत्र नाही.',
    earlierVersions: 'जुन्या आवृत्त्या',
    author_system: 'पहिला मसुदा',
    author_citizen: 'तुमची दुरुस्ती',
    author_advocate: 'वकिलांचा बदल',
    openDocument: 'उघडा',
    madeOn: '{date} रोजी तयार',
    shareFailed: 'शेअर लिंक तयार झाली नाही. कृपया पुन्हा प्रयत्न करा.',
  },
};
for (const lang of Object.keys(HISTORY)) Object.assign(STRINGS[lang], HISTORY[lang]);

// Sample case, AI consent and read-back controls (before the Render deploy).
const DEMO = {
  en: {
    trySample: 'Try a sample case',
    trySampleHelp: 'Watch Arzi take a sample case by voice. No microphone needed.',
    skipToApproved: 'Skip to an approved document',
    sampleBanner: 'Sample case: the answers are typed in automatically, as if spoken.',
    demoAdvocateChecking: 'The demo advocate is checking this sample case…',
    pause: 'Pause',
    resume: 'Continue',
    repeatPoint: 'Repeat this point',
    slower: 'Slower',
    faster: 'Faster',
    speed: 'Speed {n}×',
  },
  hi: {
    trySample: 'एक नमूना केस आज़माइए',
    trySampleHelp: 'देखिए अर्ज़ी आवाज़ से एक नमूना केस कैसे लेती है। माइक की ज़रूरत नहीं।',
    skipToApproved: 'सीधे मंज़ूर दस्तावेज़ पर जाइए',
    sampleBanner: 'नमूना केस: जवाब अपने आप लिखे जा रहे हैं, जैसे बोले गए हों।',
    demoAdvocateChecking: 'डेमो वकील इस नमूना केस को जाँच रहे हैं…',
    pause: 'रोकिए',
    resume: 'आगे सुनिए',
    repeatPoint: 'यह बिंदु फिर से',
    slower: 'धीरे',
    faster: 'तेज़',
    speed: 'गति {n}×',
  },
  mr: {
    trySample: 'एक नमुना केस करून पाहा',
    trySampleHelp: 'अर्ज़ी आवाजाने नमुना केस कशी घेते ते पाहा. माइकची गरज नाही.',
    skipToApproved: 'थेट मंजूर कागदपत्रावर जा',
    sampleBanner: 'नमुना केस: उत्तरे आपोआप लिहिली जात आहेत, जणू बोलली गेली आहेत.',
    demoAdvocateChecking: 'डेमो वकील ही नमुना केस तपासत आहेत…',
    pause: 'थांबा',
    resume: 'पुढे ऐका',
    repeatPoint: 'हा मुद्दा पुन्हा',
    slower: 'हळू',
    faster: 'जलद',
    speed: 'वेग {n}×',
  },
};
for (const lang of Object.keys(DEMO)) Object.assign(STRINGS[lang], DEMO[lang]);

// Home page explainer, trust cues, sample-playback state (design pass after live test).
const DESIGN = {
  en: {
    howItWorks: 'How it works',
    step1Title: 'Speak',
    step1Body: 'Tell Arzi about your deposit in your own words. No typing.',
    step2Title: 'An advocate checks it',
    step2Body: 'An advocate reads the notice and approves it or asks for a fix.',
    step3Title: 'Hear it and agree',
    step3Body: 'Arzi reads it to you in simple words. You say yes, and get the PDF.',
    verifiedBadge: 'Advocate-verified',
    verifiedBody: 'Every notice is checked by an advocate before it is final.',
    privateBadge: 'Your details stay private',
    privateBody: 'No login, no phone number. Only you and the checking advocate see your notice.',
    playingSample: 'Playing sample',
    sampleAnswer: 'Sample answer',
    skipToEnd: 'Skip to end',
    yourAnswers: 'Your answers',
    opening: 'Opening…',
    skipFailed: 'Could not open the sample. Check your internet and tap again.',
    statusLine: 'Voice: {speech}. Mode: {mode}.',
    modeDemo: 'demo (no AI keys)',
    modeAi: 'AI',
    speechBrowser: 'browser speech',
  },
  hi: {
    howItWorks: 'यह कैसे काम करता है',
    step1Title: 'बोलिए',
    step1Body: 'अपने डिपॉज़िट के बारे में अपने शब्दों में बताइए। कुछ लिखना नहीं है।',
    step2Title: 'वकील जाँचते हैं',
    step2Body: 'एक वकील नोटिस पढ़कर मंज़ूर करते हैं या सुधार माँगते हैं।',
    step3Title: 'सुनिए और सहमति दीजिए',
    step3Body: 'अर्ज़ी आसान शब्दों में पढ़कर सुनाती है। आप हाँ बोलिए और PDF पाइए।',
    verifiedBadge: 'वकील से जाँचा हुआ',
    verifiedBody: 'हर नोटिस पक्का होने से पहले एक वकील जाँचते हैं।',
    privateBadge: 'आपकी जानकारी सुरक्षित है',
    privateBody: 'न लॉगिन, न फ़ोन नंबर। आपका नोटिस सिर्फ़ आप और जाँचने वाले वकील देखते हैं।',
    playingSample: 'नमूना चल रहा है',
    sampleAnswer: 'नमूना जवाब',
    skipToEnd: 'सीधे अंत पर जाइए',
    yourAnswers: 'आपके जवाब',
    opening: 'खुल रहा है…',
    skipFailed: 'नमूना नहीं खुला। इंटरनेट जाँचिए और फिर से दबाइए।',
  },
  mr: {
    howItWorks: 'हे कसे काम करते',
    step1Title: 'बोला',
    step1Body: 'तुमच्या अनामत रकमेबद्दल तुमच्या शब्दांत सांगा. काहीही लिहायचे नाही.',
    step2Title: 'वकील तपासतात',
    step2Body: 'एक वकील नोटीस वाचून मंजूर करतात किंवा दुरुस्ती सुचवतात.',
    step3Title: 'ऐका आणि संमती द्या',
    step3Body: 'अर्ज़ी सोप्या शब्दांत वाचून दाखवते. तुम्ही हो म्हणा आणि PDF मिळवा.',
    verifiedBadge: 'वकिलांनी तपासलेले',
    verifiedBody: 'प्रत्येक नोटीस अंतिम होण्यापूर्वी एक वकील तपासतात.',
    privateBadge: 'तुमची माहिती सुरक्षित आहे',
    privateBody: 'लॉगिन नाही, फोन नंबर नाही. तुमची नोटीस फक्त तुम्ही आणि तपासणारे वकील पाहतात.',
    playingSample: 'नमुना सुरू आहे',
    sampleAnswer: 'नमुना उत्तर',
    skipToEnd: 'थेट शेवटी जा',
    yourAnswers: 'तुमची उत्तरे',
    opening: 'उघडत आहे…',
    skipFailed: 'नमुना उघडला नाही. इंटरनेट तपासा आणि पुन्हा दाबा.',
  },
};
for (const lang of Object.keys(DESIGN)) Object.assign(STRINGS[lang], DESIGN[lang]);

// The home headline is the tagline with one word set in a serif accent.
// taglineAccent must appear exactly once inside tagline.
const ACCENT = {
  en: { taglineAccent: 'notice' },
  hi: { taglineAccent: 'नोटिस' },
  mr: { taglineAccent: 'नोटीस' },
};
for (const lang of Object.keys(ACCENT)) Object.assign(STRINGS[lang], ACCENT[lang]);

// Faster mic, whole-story listening, consent checkbox (2026-11-28).
const FLOW = {
  en: {
    tapToAnswer: 'Tap to answer now',
    tapWhenDone: 'Listening… tap when you are done',
    and: 'and',
    aiConsentCheck: 'I agree my voice and details are processed by {providers} to create my document.',
    aiConsentHelp: 'If you leave this unticked, Arzi uses your browser’s free speech recognition and simple drafting.',
    storyNoted: 'From what you told me, I noted:',
    storyFacts: 'I also noted: {facts}',
    storyAsk: 'Is that right? Say yes, or say what to change.',
    storyRest: 'Now a few more questions.',
  },
  hi: {
    tapToAnswer: 'अभी जवाब देने के लिए दबाइए',
    tapWhenDone: 'माइक चालू है… पूरा होने पर दबाइए',
    and: 'और',
    aiConsentCheck: 'मैं सहमत हूँ कि मेरा दस्तावेज़ बनाने के लिए मेरी आवाज़ और जानकारी {providers} द्वारा प्रोसेस की जाए।',
    aiConsentHelp: 'टिक न करने पर अर्ज़ी आपके ब्राउज़र की मुफ़्त आवाज़ पहचान और साधारण ड्राफ़्टिंग इस्तेमाल करेगी।',
    storyNoted: 'आपने जो बताया, उससे मैंने यह लिखा:',
    storyFacts: 'यह भी लिखा: {facts}',
    storyAsk: 'क्या यह सही है? हाँ बोलिए, या बताइए क्या बदलना है।',
    storyRest: 'अब कुछ और सवाल।',
  },
  mr: {
    tapToAnswer: 'आत्ता उत्तर देण्यासाठी दाबा',
    tapWhenDone: 'ऐकत आहे… बोलून झाल्यावर दाबा',
    and: 'आणि',
    aiConsentCheck: 'माझे कागदपत्र तयार करण्यासाठी माझा आवाज आणि माहिती {providers} द्वारे प्रोसेस केली जावी, याला माझी संमती आहे.',
    aiConsentHelp: 'टिक न केल्यास अर्ज़ी तुमच्या ब्राउझरची मोफत आवाज ओळख आणि साधे ड्राफ्टिंग वापरेल.',
    storyNoted: 'तुम्ही जे सांगितले त्यावरून मी हे लिहिले:',
    storyFacts: 'हेही लिहिले: {facts}',
    storyAsk: 'हे बरोबर आहे का? हो म्हणा, किंवा काय बदलायचे ते सांगा.',
    storyRest: 'आता अजून काही प्रश्न.',
  },
};
for (const lang of Object.keys(FLOW)) Object.assign(STRINGS[lang], FLOW[lang]);

// Telugu lives in its own file (checked by a Telugu speaker).
STRINGS.te = { ...TE };

// Round 3 (loan notice, lanes, compliance, consent sheet, walkthrough): added and
// replaced keys for every language; the Telugu part is new and awaits review.
for (const lang of Object.keys(R3)) Object.assign(STRINGS[lang], R3[lang]);
for (const lang of Object.keys(UX)) Object.assign(STRINGS[lang], UX[lang]);
for (const lang of Object.keys(FINALE)) Object.assign(STRINGS[lang], FINALE[lang]);
for (const lang of Object.keys(VOICE)) Object.assign(STRINGS[lang], VOICE[lang]);
// Beta languages: only what was translated; everything else falls back to English.
for (const [lang, strings] of Object.entries(BETA_STRINGS)) STRINGS[lang] = { ...strings };
// Polish (2026-12-11): headline, short consent sheet, first question, step labels.
for (const [lang, strings] of Object.entries(POLISH)) Object.assign((STRINGS[lang] ??= {}), strings);
// Finale Saturday (2026-12-12): EWS affidavit, free legal aid card.
for (const [lang, strings] of Object.entries(FINALE_SAT)) Object.assign((STRINGS[lang] ??= {}), strings);
// Website check (2026-12-12): change a detail, footer voice line, typed retries, date order.
for (const [lang, strings] of Object.entries(CHECK)) Object.assign(STRINGS[lang], strings);
// Notice families (data files): kind_<id>, confirm_<id>, trySample_<id>.
for (const f of FAMILIES) {
  for (const lang of Object.keys(STRINGS)) {
    // A Beta file may translate these itself; the family file's own text wins otherwise.
    STRINGS[lang][`kind_${f.id}`] = f.label[lang] ?? STRINGS[lang][`kind_${f.id}`] ?? f.label.en;
    STRINGS[lang][`confirm_${f.id}`] = f.confirm[lang] ?? STRINGS[lang][`confirm_${f.id}`] ?? f.confirm.en;
    STRINGS[lang][`trySample_${f.id}`] = f.sampleLabel[lang] ?? STRINGS[lang][`trySample_${f.id}`] ?? f.sampleLabel.en;
  }
}

// t('hi', 'confirmHeard', { value: '₹20,000' }) fills {value}.
export function t(lang, key, vars) {
  const s = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

// For tests and the translation review sheet: which keys a language has.
export const stringKeys = (lang) => Object.keys(STRINGS[lang] ?? {});
