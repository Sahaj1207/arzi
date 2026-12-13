# Telugu review sheet

Generated from the code by `npm run review:telugu`. Please do not edit the Telugu here — write corrections in the last column (or in a comment), and they will be copied into the code.

**What to check in every line:** Is it natural, polite everyday Telugu (the way a tenant or student in Hyderabad would speak)? Is the meaning the same as the English? Are there words a person with little schooling would not understand? `{value}`, `{n}`, `{date}` and similar are filled in by the app — keep them.

**Try it live:** open <https://arzi-2p1d.onrender.com/> in Chrome on your Android phone and choose **తెలుగు**. Telugu is available to everyone.

## 0. NEW — please check these first

Added on 28 Nov 2026 for the money-lent notice, the consultation summary, the helplines, the privacy and consent screens and the first-visit walkthrough. **None of these has been checked yet.** Lines marked ⟳ replace an older line you already approved (the wording changed).

### 0a. New screen and spoken text

| # | Key | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|---|
| N1 | `shareMessage` ⟳ | My legal notice, reviewed by an advocate (made with Arzi): {url} | నా లీగల్ నోటీసు, లాయర్ పరిశీలించినది (అర్జీతో తయారైంది): {url} | |
| N2 | `step1Body` ⟳ | Tell Arzi your problem in your own words. No typing. | మీ సమస్యను మీ మాటల్లో అర్జీకి చెప్పండి. టైప్ చేయాల్సిన అవసరం లేదు. | |
| N3 | `trySampleLoan` | Try a money-lent sample | అప్పు నమూనా కేసు ప్రయత్నించండి | |
| N4 | `confirmLoan` | You lent money and it has not been returned. I will make a legal notice asking for it back. Is that right? Say yes or no. | మీరు డబ్బు అప్పుగా ఇచ్చారు, అది తిరిగి రాలేదు. ఆ డబ్బు తిరిగి అడిగేందుకు నేను లీగల్ నోటీసు తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| N5 | `consultIntro` | This problem needs a lawyer’s advice, so Arzi will not draft a document for it. I can write a short case summary that an advocate can read. For free legal help now, call 15100. | ఈ సమస్యకు లాయర్ సలహా అవసరం, కాబట్టి అర్జీ దీనికి పత్రం తయారు చేయదు. ఒక లాయర్ చదవగలిగేలా నేను చిన్న కేసు సారాంశం రాయగలను. ఇప్పుడే ఉచిత న్యాయ సహాయం కోసం 15100కి కాల్ చేయండి. | |
| N6 | `consultAsk` | Shall I save this summary and send it to an advocate as a consultation request? Say yes or no. | ఈ సారాంశాన్ని సేవ్ చేసి, సలహా కోసం అభ్యర్థనగా లాయర్‌కు పంపమంటారా? అవును లేదా కాదు అని చెప్పండి. | |
| N7 | `consultSaved` | Done. Your consultation request is saved. Here is what happens next. | అయింది. మీ సలహా అభ్యర్థన సేవ్ అయింది. తర్వాత ఏమి జరుగుతుందో వినండి. | |
| N8 | `consultNotSaved` | Okay, nothing is saved. You can still get free legal help on 15100. | సరే, ఏదీ సేవ్ చేయలేదు. ఉచిత న్యాయ సహాయం కోసం మీరు 15100కి కాల్ చేయవచ్చు. | |
| N9 | `emergency` ⟳ | This sounds like an emergency or a threat. Please call 112 right now. I have stopped making the notice. | ఇది అత్యవసర పరిస్థితి లేదా బెదిరింపులా ఉంది. దయచేసి ఇప్పుడే 112కి కాల్ చేయండి. నేను నోటీసు తయారు చేయడం ఆపేశాను. | |
| N10 | `cyberStop` | This sounds like online fraud. Please call 1930, the cyber crime helpline, right away. I have stopped here. | ఇది ఆన్‌లైన్ మోసంలా ఉంది. దయచేసి వెంటనే 1930, సైబర్ క్రైమ్ హెల్ప్‌లైన్‌కు కాల్ చేయండి. నేను ఇక్కడే ఆపుతున్నాను. | |
| N11 | `consultTitle` | Consultation request | సలహా అభ్యర్థన | |
| N12 | `consultSavedNote` | Saved. An advocate can read this summary. For free legal help now, call 15100. | సేవ్ అయింది. ఒక లాయర్ ఈ సారాంశాన్ని చదవవచ్చు. ఇప్పుడే ఉచిత న్యాయ సహాయం కోసం 15100కి కాల్ చేయండి. | |
| N13 | `consultNotSavedNote` | Nothing was saved. You can still call for free legal help. | ఏదీ సేవ్ చేయలేదు. ఉచిత న్యాయ సహాయం కోసం మీరు ఇప్పటికీ కాల్ చేయవచ్చు. | |
| N14 | `consultMaking` | Writing your case summary… | మీ కేసు సారాంశం రాస్తున్నాను… | |
| N15 | `consultWhatNext` | What happens next | తర్వాత ఏమి జరుగుతుంది | |
| N16 | `consultNext1` | An advocate can read your case summary. No appointment has been booked. | ఒక లాయర్ మీ కేసు సారాంశాన్ని చదవవచ్చు. అపాయింట్‌మెంట్ ఏదీ బుక్ కాలేదు. | |
| N17 | `consultNext2` | Keep the documents listed in your summary ready. | మీ సారాంశంలో ఉన్న పత్రాలను సిద్ధంగా ఉంచుకోండి. | |
| N18 | `consultNext3` | For free legal help any time, call 15100 (NALSA, free legal aid). | ఉచిత న్యాయ సహాయం కోసం ఎప్పుడైనా 15100 (నల్సా, ఉచిత న్యాయ సహాయం)కి కాల్ చేయండి. | |
| N19 | `consultYours` | Your case summary | మీ కేసు సారాంశం | |
| N20 | `consultEnglish` | In English (for the advocate) | ఇంగ్లీషులో (లాయర్ కోసం) | |
| N21 | `consultFacts` | What happened | ఏమి జరిగింది | |
| N22 | `consultDates` | Dates | తేదీలు | |
| N23 | `consultAmounts` | Amounts | మొత్తాలు | |
| N24 | `consultPeople` | People involved | సంబంధిత వ్యక్తులు | |
| N25 | `consultDocs` | Documents to bring | తీసుకురావాల్సిన పత్రాలు | |
| N26 | `consultAsSaid` | In your words | మీ మాటల్లో | |
| N27 | `cat_property` | Property or land | భూమి లేదా ఆస్తి | |
| N28 | `cat_family` | Family matter | కుటుంబ విషయం | |
| N29 | `cat_employment` | Job or salary | ఉద్యోగం లేదా జీతం | |
| N30 | `cat_cheque` | Cheque bounce | చెక్ బౌన్స్ | |
| N31 | `cat_consumer` | Consumer complaint | వినియోగదారు ఫిర్యాదు | |
| N32 | `cat_other` | Other legal problem | ఇతర న్యాయ సమస్య | |
| N33 | `kind_deposit` | Deposit notice | డిపాజిట్ నోటీసు | |
| N34 | `kind_loan` | Money lent notice | అప్పు డబ్బు నోటీసు | |
| N35 | `helplinesTitle` | Get help now | ఇప్పుడే సహాయం పొందండి | |
| N36 | `help112` | Police, ambulance, any emergency | పోలీసు, అంబులెన్స్, ఏ అత్యవసరమైనా | |
| N37 | `help1930` | Cyber crime and online fraud | సైబర్ క్రైమ్, ఆన్‌లైన్ మోసం | |
| N38 | `help15100` | Free legal aid (NALSA) | ఉచిత న్యాయ సహాయం (నల్సా) | |
| N39 | `callNow` ⟳ | Call {n} | {n}కి కాల్ చేయండి | |
| N40 | `verifiedBadge` ⟳ | Reviewed by an advocate | లాయర్ పరిశీలించినది | |
| N41 | `verifiedBody` ⟳ | Every notice is reviewed by an advocate before it is final. | ప్రతి నోటీసును ఖరారు చేసే ముందు ఒక లాయర్ పరిశీలిస్తారు. | |
| N42 | `privateBadge` ⟳ | Your details stay private | మీ వివరాలు సురక్షితం | |
| N43 | `privateBody` ⟳ | No login or phone number. Your notice is seen only by you and the reviewing advocate. If you choose AI, your voice is processed by our speech services to create it. | లాగిన్ లేదు, ఫోన్ నంబర్ లేదు. మీ నోటీసును మీరు, పరిశీలించే లాయర్ మాత్రమే చూస్తారు. మీరు AI ఎంచుకుంటే, నోటీసు తయారు చేయడానికి మీ గొంతును మా స్పీచ్ సేవలు ప్రాసెస్ చేస్తాయి. | |
| N44 | `footerTool` | Arzi is a document tool. It does not give legal advice or recommend lawyers. | అర్జీ ఒక పత్రాలు తయారు చేసే సాధనం. ఇది న్యాయ సలహా ఇవ్వదు, లాయర్లను సిఫార్సు చేయదు. | |
| N45 | `reviewingAdvocate` | Reviewing advocate | పరిశీలించే లాయర్ | |
| N46 | `enrolment` | Enrolment no. | నమోదు సంఖ్య | |
| N47 | `practiceArea` | Area of practice | ప్రాక్టీస్ రంగం | |
| N48 | `deleteAll` | Delete my documents | నా పత్రాలను తొలగించండి | |
| N49 | `deleteConfirm` | Delete all your documents, consent recordings and PDFs from Arzi? This cannot be undone. | అర్జీ నుండి మీ అన్ని పత్రాలు, అంగీకార రికార్డింగ్‌లు, PDFలను తొలగించాలా? దీన్ని తిరిగి తేలేరు. | |
| N50 | `deleteYes` | Delete everything | అన్నీ తొలగించండి | |
| N51 | `deleteNo` | Cancel | రద్దు చేయండి | |
| N52 | `deleted` | Your documents have been deleted from Arzi. | మీ పత్రాలు అర్జీ నుండి తొలగించబడ్డాయి. | |
| N53 | `deleteFailed` | Could not delete. Check your internet and try again. | తొలగించలేకపోయాను. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి. | |
| N54 | `consentSheetTitle` | Before you start | మొదలుపెట్టే ముందు | |
| N55 | `consentSheetBody` | Arzi can use AI speech services ({providers}) to understand you better. Your voice and the details you give are processed by them only to create your document. | మిమ్మల్ని బాగా అర్థం చేసుకోవడానికి అర్జీ AI స్పీచ్ సేవలను ({providers}) ఉపయోగించగలదు. మీ గొంతు, వివరాలను అవి మీ పత్రం తయారు చేయడానికి మాత్రమే ప్రాసెస్ చేస్తాయి. | |
| N56 | `consentSheetNo` | Without AI, you type your answers, or speak if your phone can recognise speech by itself. Nothing is sent to an AI service. | AI లేకుండా, మీరు మీ సమాధానాలు టైప్ చేస్తారు, లేదా మీ ఫోన్ స్వయంగా మాటను గుర్తించగలిగితే మాట్లాడవచ్చు. ఏ AI సేవకూ ఏమీ పంపబడదు. | |
| N57 | `consentSheetDpdp` | Arzi asks before using AI, as India’s Digital Personal Data Protection Act, 2023 expects. You can change this any time under “Privacy & AI”. | భారత డిజిటల్ వ్యక్తిగత డేటా రక్షణ చట్టం, 2023 ఆశించినట్లు, AI వాడే ముందు Arzi మిమ్మల్ని అడుగుతుంది. దీన్ని ఎప్పుడైనా “గోప్యత & AI”లో మార్చవచ్చు. | |
| N58 | `consentAccept` | Accept & continue | అంగీకరించి కొనసాగండి | |
| N59 | `consentDecline` | Use without AI | AI లేకుండా వాడండి | |
| N60 | `privacyLink` | Privacy & AI | గోప్యత & AI | |
| N61 | `walk1Title` | Speak your problem | మీ సమస్యను చెప్పండి | |
| N62 | `walk1Body` | Tell Arzi what happened, in your own words and language. No typing. | ఏమి జరిగిందో మీ మాటల్లో, మీ భాషలో అర్జీకి చెప్పండి. టైప్ చేయనక్కర్లేదు. | |
| N63 | `walk2Title` | An advocate reviews it | లాయర్ పరిశీలిస్తారు | |
| N64 | `walk2Body` | Arzi drafts the notice, and an advocate reviews it before it is final. | అర్జీ నోటీసు తయారు చేస్తుంది, ఖరారుకు ముందు ఒక లాయర్ దాన్ని పరిశీలిస్తారు. | |
| N65 | `walk3Title` | Hear it and agree | విని అంగీకరించండి | |
| N66 | `walk3Body` | Arzi reads it back in simple words. You agree by voice, then download or share it. | అర్జీ సులభమైన మాటల్లో చదివి వినిపిస్తుంది. మీరు మాటతో అంగీకరించి, డౌన్‌లోడ్ లేదా షేర్ చేస్తారు. | |
| N67 | `walkNext` | Next | తర్వాత | |
| N68 | `walkSkip` | Skip | దాటవేయండి | |
| N69 | `walkDone` | Get started | మొదలుపెట్టండి | |
| N70 | `howItWorksLink` | How it works | ఇది ఎలా పనిచేస్తుంది | |
| N71 | `micNoteTitle` | Arzi needs your microphone to hear you | మీ మాట వినడానికి అర్జీకి మైక్ కావాలి | |
| N72 | `micNoteBody` | Your browser will ask for permission next. Please tap “Allow”. | ఇప్పుడు మీ బ్రౌజర్ అనుమతి అడుగుతుంది. దయచేసి “Allow” నొక్కండి. | |
| N73 | `micNoteOk` | Continue | కొనసాగండి | |
| N74 | `tapToSpeak` ⟳ | Tap to speak | నొక్కి మాట్లాడండి | |

### 0a+. My documents, sharing and the step tracker (added 29 Nov 2026)

| # | Key | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|---|
| U1 | `advocateDeskLink` | Advocate desk (demo) | న్యాయవాది డెస్క్ (డెమో) | |
| U2 | `btn_skip` | Skip | దాటవేయండి | |
| U3 | `crashTitle` | Something went wrong | ఏదో పొరపాటు జరిగింది | |
| U4 | `crashBody` | Your answers are saved. Please try again. | మీ జవాబులు సేవ్ అయ్యాయి. దయచేసి మళ్లీ ప్రయత్నించండి. | |
| U5 | `crashRetry` | Try again | మళ్లీ ప్రయత్నించండి | |
| U6 | `crashMyDocs` | My documents | నా పత్రాలు | |
| U7 | `tapButtons` | Please tap Yes or No above. You can also tap the mic to speak again. | దయచేసి పైన అవును లేదా కాదు నొక్కండి. మళ్లీ మాట్లాడడానికి మైక్ కూడా నొక్కవచ్చు. | |
| U8 | `btn_yes` | Yes | అవును | |
| U9 | `btn_no` | No | కాదు | |
| U10 | `btn_change` | Change | మార్చండి | |
| U11 | `choiceLabel` | What do you want to make? | మీరు ఏమి తయారు చేయాలనుకుంటున్నారు? | |
| U12 | `choiceNotice` | Draft a legal notice | లీగల్ నోటీసు తయారు చేయండి | |
| U13 | `choiceNoticeSub` | Deposit, money lent, fees or refund, other money owed | డిపాజిట్, అప్పుగా ఇచ్చిన డబ్బు, ఫీజు లేదా రీఫండ్, ఇతర బాకీ | |
| U14 | `choiceAffidavit` | Draft an affidavit (for notary) | అఫిడవిట్ తయారు చేయండి (నోటరీ కోసం) | |
| U15 | `choiceAffidavitSub` | Name affidavit: your name is written differently on documents | పేరు అఫిడవిట్: పత్రాలలో మీ పేరు వేరుగా ఉంది | |
| U16 | `choiceUnsure` | Not sure? Just speak | ఖచ్చితంగా తెలియదా? మాట్లాడండి | |
| U17 | `greetingNotice` | Let us make your legal notice. Tell me in your own words who owes you money and why: a deposit, money you lent, a fee or refund, or anything else. Tap the mic when you are done. | మీ లీగల్ నోటీసు తయారు చేద్దాం. మీ మాటల్లో చెప్పండి, ఎవరు మీ డబ్బు ఇవ్వలేదు, ఎందుకు: డిపాజిట్, అప్పుగా ఇచ్చిన డబ్బు, ఫీజు లేదా రీఫండ్, లేదా ఇంకేదైనా. పూర్తయ్యాక మైక్ నొక్కండి. | |
| U18 | `chosenAffidavit` | Let us make your name affidavit. I will ask a few short questions, one at a time. | మీ పేరు అఫిడవిట్ తయారు చేద్దాం. ఒక్కొక్కటిగా కొన్ని చిన్న ప్రశ్నలు అడుగుతాను. | |
| U19 | `amountLarge` | That is a large amount: {value} rupees. Please check it once more. Is it right? Say yes or no. | ఇది పెద్ద మొత్తం: {value} రూపాయలు. దయచేసి మళ్లీ ఒకసారి చూడండి. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| U20 | `certificateInfo` | Arzi cannot issue certificates. EWS, income and caste certificates are issued by your tehsil, taluka or local government office. An EWS affidavit is coming soon to Arzi. | అర్జీ ధృవీకరణ పత్రాలు ఇవ్వలేదు. EWS, ఆదాయ, కుల ధృవీకరణ పత్రాలు మీ తహసీల్ లేదా స్థానిక ప్రభుత్వ కార్యాలయం ఇస్తుంది. EWS అఫిడవిట్ త్వరలో అర్జీలో వస్తుంది. | |
| U21 | `certificateNameAsk` | If your name is written differently on any of your documents, I can make a name affidavit for you now. Is your name written differently? Say yes or no. If you say no, I can save a short case summary for an advocate. | మీ ఏదైనా పత్రంలో మీ పేరు వేరుగా ఉంటే, ఇప్పుడే మీ కోసం పేరు అఫిడవిట్ తయారు చేయగలను. మీ పేరు ఎక్కడైనా వేరుగా ఉందా? అవును లేదా కాదు అని చెప్పండి. కాదు అంటే, న్యాయవాది కోసం ఒక చిన్న సారాంశం సేవ్ చేయగలను. | |
| U22 | `cat_certificate` | Certificate (EWS, income, caste) | ధృవీకరణ పత్రం (EWS, ఆదాయం, కులం) | |
| U23 | `templateNote` | Template not yet reviewed by a notary. Prototype only. | ఈ నమూనాను ఇంకా నోటరీ పరిశీలించలేదు. ప్రోటోటైప్ మాత్రమే. | |
| U24 | `consentHelpAffidavit` | You can also say “read again”, or tap the button below to hear the full affidavit. | మీరు “మళ్ళీ చదవండి” అని కూడా చెప్పవచ్చు, లేదా పూర్తి అఫిడవిట్ వినడానికి క్రింది బటన్ నొక్కండి. | |
| U25 | `unlockHintNotice` | Listen to or read all {n} points, then say “Yes, I understood and I agree” or tap the button below to unlock your PDF. | మొత్తం {n} అంశాలు వినండి లేదా చదవండి, తర్వాత “అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను” అని చెప్పండి లేదా క్రింది బటన్ నొక్కండి, అప్పుడు మీ PDF అందుబాటులోకి వస్తుంది. | |
| U26 | `unlockHintAffidavit` | Listen to or read all {n} points, then say “Yes, I understood and I agree” or tap the button below to unlock your PDF and Word file. | మొత్తం {n} అంశాలు వినండి లేదా చదవండి, తర్వాత “అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను” అని చెప్పండి లేదా క్రింది బటన్ నొక్కండి, అప్పుడు మీ PDF, Word ఫైల్ అందుబాటులోకి వస్తాయి. | |
| U27 | `consentNowHint` | Say “Yes, I understood and I agree”, or tap the button below. | “అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను” అని చెప్పండి, లేదా క్రింది బటన్ నొక్కండి. | |
| U28 | `step_drafted_affidavit` | Drafted | అఫిడవిట్ తయారైంది | |
| U29 | `status_pending_review_notary` | Sent to the notary (demo) for checking | పరిశీలన కోసం నోటరీకి పంపారు (డెమో) | |
| U30 | `status_changes_requested_notary` | The notary asked for changes | నోటరీ మార్పులు అడిగారు | |
| U31 | `status_approved_notary` | Checked by the notary (demo) | నోటరీ పరిశీలించారు (డెమో) | |
| U32 | `status_consented_notary` | Checked and agreed | పరిశీలించారు, మీరు అంగీకరించారు | |
| U33 | `sentSpokenNotary` | Your affidavit has been sent to a notary for checking. This page will update by itself. | మీ అఫిడవిట్‌ను పరిశీలన కోసం నోటరీకి పంపారు. ఈ పేజీ దానంతట అదే మారుతుంది. | |
| U34 | `approvedSpokenNotary` | Good news. The notary has checked your affidavit. Tap the big button to hear it and give your consent. | శుభవార్త. నోటరీ మీ అఫిడవిట్‌ను పరిశీలించారు. దాన్ని విని అంగీకారం ఇవ్వడానికి పెద్ద బటన్ నొక్కండి. | |
| U35 | `changesSpokenNotary` | The notary has asked for some changes. Please see the note on the screen. | నోటరీ కొన్ని మార్పులు అడిగారు. దయచేసి స్క్రీన్‌పై ఉన్న నోట్ చూడండి. | |
| U36 | `step_reviewed_notary` | Checked by notary (demo) | నోటరీ పరిశీలించారు (డెమో) | |
| U37 | `step_ready_print` | Ready to print | ప్రింట్‌కు సిద్ధం | |
| U38 | `downloadWord` | Word file (.docx) | Word ఫైల్ (.docx) | |
| U39 | `reviewingNotary` | Checking notary | పరిశీలించే నోటరీ | |
| U40 | `notaryReg` | Registration | నమోదు | |
| U41 | `notaryArea` | Area | ప్రాంతం | |
| U42 | `notaryBadge` | Checked by a notary (demo) | నోటరీ పరిశీలించారు (డెమో) | |
| U43 | `affidavitHeading` | Affidavit ({lang}) | అఫిడవిట్ ({lang}) | |
| U44 | `affidavitIntro` | Here is the full affidavit, in {lang}. | ఇదిగో పూర్తి అఫిడవిట్, {lang}లో. | |
| U45 | `hearAffidavit` | Hear the affidavit in {lang} | అఫిడవిట్‌ను {lang}లో వినండి | |
| U46 | `copyFailed` | Could not copy. Press and hold the link above to copy it. | కాపీ కాలేదు. పైన ఉన్న లింక్‌ను నొక్కి పట్టి కాపీ చేయండి. | |
| U47 | `chip_pending_review` | Waiting for review | పరిశీలన కోసం | |
| U48 | `chip_changes_requested` | Changes needed | మార్పులు కావాలి | |
| U49 | `chip_approved` | Approved | ఆమోదించబడింది | |
| U50 | `chip_consented` | Ready | సిద్ధం | |
| U51 | `filterAll` | All | అన్నీ | |
| U52 | `filterAction` | Needs action | మీరు చేయాల్సినవి | |
| U53 | `filterReady` | Ready | సిద్ధం | |
| U54 | `emptyTitle` | No documents yet | ఇంకా పత్రాలు లేవు | |
| U55 | `emptyBody` | Speak your problem and Arzi will make a notice for an advocate to review. | మీ సమస్య చెప్పండి, అర్జీ ఒక నోటీసు తయారు చేస్తుంది, దాన్ని ఒక న్యాయవాది పరిశీలిస్తారు. | |
| U56 | `emptyFiltered` | Nothing here right now. | ప్రస్తుతం ఇక్కడ ఏమీ లేదు. | |
| U57 | `moreActions` | More actions | మరిన్ని ఎంపికలు | |
| U58 | `share` | Share | షేర్ చేయండి | |
| U59 | `copyLink` | Copy link | లింక్ కాపీ చేయండి | |
| U60 | `linkCopied` | Link copied | లింక్ కాపీ అయింది | |
| U61 | `shareTitle` | Share the notice | నోటీసును షేర్ చేయండి | |
| U62 | `deleteOne` | Delete | తొలగించండి | |
| U63 | `select` | Select | ఎంచుకోండి | |
| U64 | `selectedCount` | {n} selected | {n} ఎంచుకున్నారు | |
| U65 | `deleteSelected` | Delete ({n}) | తొలగించండి ({n}) | |
| U66 | `deleteOneTitle` | Delete this document? | ఈ పత్రాన్ని తొలగించాలా? | |
| U67 | `deleteManyTitle` | Delete {n} documents? | {n} పత్రాలను తొలగించాలా? | |
| U68 | `deleteSomeBody` | They are removed from Arzi with their recordings and PDFs. You can undo for 5 seconds. | రికార్డింగ్‌లు, PDFలతో సహా ఇవి అర్జీ నుండి తొలగించబడతాయి. 5 సెకన్ల వరకు మీరు దీన్ని వెనక్కి తీసుకోవచ్చు. | |
| U69 | `toastDeleted` | Deleted | తొలగించబడింది | |
| U70 | `toastDeletedN` | {n} deleted | {n} తొలగించబడ్డాయి | |
| U71 | `undo` | Undo | వెనక్కి | |
| U72 | `pdfReady` | PDF ready | PDF సిద్ధంగా ఉంది | |
| U73 | `back` | Back | వెనక్కి | |
| U74 | `lockedHint` | Listen and agree first to unlock your PDF | మీ PDF కోసం ముందు విని అంగీకరించండి | |
| U75 | `step_drafted` | Drafted | నోటీసు తయారైంది | |
| U76 | `step_reviewed` | Reviewed by advocate | న్యాయవాది పరిశీలించారు | |
| U77 | `step_agreed` | You agreed | మీరు అంగీకరించారు | |
| U78 | `step_ready` | Ready to send | పంపడానికి సిద్ధం | |
| U79 | `stepsLabel` | Progress | పురోగతి | |
| U80 | `stepDone` | done | పూర్తయింది | |
| U81 | `stepNow` | current step | ప్రస్తుత దశ | |
| U82 | `deleteAllLink` | Delete all my documents | నా అన్ని పత్రాలను తొలగించండి | |
| U83 | `listenAgain` | Listen again | మళ్ళీ వినండి | |
| U84 | `waitingAdvocate` | An advocate is checking your notice. This page updates by itself. | ఒక న్యాయవాది మీ నోటీసును పరిశీలిస్తున్నారు. ఈ పేజీ దానంతట అదే మారుతుంది. | |

### 0a++. Review queue status, documents link, private browsing (added Dec 2026, finale)

| # | Key | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|---|
| F1 | `status_autoApproved` | Sample: approved automatically | నమూనా: ఆటోమేటిక్‌గా ఆమోదించబడింది | |
| F2 | `step_autoApproved` | Auto-approved (sample) | ఆటోమేటిక్ ఆమోదం (నమూనా) | |
| F3 | `approvedSpokenSample` | This sample was approved automatically for the demo. It was not reviewed by an advocate. Tap the big button to hear it and give your consent. | ఈ నమూనా డెమో కోసం ఆటోమేటిక్‌గా ఆమోదించబడింది. ఏ న్యాయవాదీ దీన్ని పరిశీలించలేదు. దీన్ని వినడానికి, మీ అంగీకారం ఇవ్వడానికి పెద్ద బటన్‌ను నొక్కండి. | |
| F4 | `waitingForReviewer` | No reviewer for this language is available yet. Your document is saved and waits in the queue. | ఈ భాషకు ఇంకా పరిశీలించేవారు అందుబాటులో లేరు. మీ పత్రం సేవ్ అయింది, వరుసలో వేచి ఉంది. | |
| F5 | `sampleAutoApproved` | Sample document — auto-approved for the demo. Not reviewed by an advocate. | నమూనా పత్రం — డెమో కోసం ఆటోమేటిక్‌గా ఆమోదించబడింది. ఏ న్యాయవాదీ పరిశీలించలేదు. | |
| F6 | `consultTitle` | Your consultation requests | మీ సలహా అభ్యర్థనలు | |
| F7 | `consultWaiting` | Waiting for an advocate to pick it up | ఒక న్యాయవాది తీసుకునే వరకు వేచి ఉంది | |
| F8 | `consultPickedUp` | An advocate has picked up your request | ఒక న్యాయవాది మీ అభ్యర్థనను తీసుకున్నారు | |
| F9 | `consultHandled` | An advocate has handled your request | ఒక న్యాయవాది మీ అభ్యర్థనపై పని పూర్తి చేశారు | |
| F10 | `saveLinkTitle` | Save my documents link | నా పత్రాల లింక్‌ను సేవ్ చేయండి | |
| F11 | `saveLinkBody` | Keep this link safe. Anyone who has it can see your documents. Open it on any phone to get your documents back. | ఈ లింక్‌ను జాగ్రత్తగా ఉంచండి. ఇది ఎవరి దగ్గర ఉంటే వారు మీ పత్రాలను చూడగలరు. ఏ ఫోన్‌లోనైనా దీన్ని తెరిచి మీ పత్రాలను తిరిగి పొందండి. | |
| F12 | `saveLinkSend` | Send to my WhatsApp | నా WhatsAppకి పంపండి | |
| F13 | `saveLinkNew` | Make a new link | కొత్త లింక్ చేయండి | |
| F14 | `saveLinkNewDone` | New link made. The old link no longer works. | కొత్త లింక్ తయారైంది. పాత లింక్ ఇక పనిచేయదు. | |
| F15 | `saveLinkMessage` | My Arzi documents link. Keep it private: | నా Arzi పత్రాల లింక్. దీన్ని ఎవరికీ ఇవ్వకండి: | |
| F16 | `saveLinkError` | Could not make the link. Please try again. | లింక్ చేయలేకపోయాం. మళ్ళీ ప్రయత్నించండి. | |
| F17 | `restoring` | Bringing back your documents… | మీ పత్రాలను తిరిగి తెస్తున్నాం… | |
| F18 | `restored` | Your documents are back on this phone. | మీ పత్రాలు ఈ ఫోన్‌లోకి తిరిగి వచ్చాయి. | |
| F19 | `restoreFailed` | This link no longer works. Make a new one on the phone where you saved it. | ఈ లింక్ ఇక పనిచేయదు. మీరు సేవ్ చేసిన ఫోన్‌లో కొత్త లింక్ చేయండి. | |
| F20 | `privateNote` | You seem to be in private browsing. Your documents may disappear when you close it. Save your documents link to get them back. | మీరు ప్రైవేట్ బ్రౌజింగ్‌లో ఉన్నట్టు ఉంది. దాన్ని మూసేస్తే మీ పత్రాలు కనిపించకపోవచ్చు. వాటిని తిరిగి పొందడానికి పత్రాల లింక్‌ను సేవ్ చేయండి. | |
| F21 | `pageNotFoundTitle` | Page not found | పేజీ కనిపించలేదు | |
| F22 | `pageNotFoundBody` | This page does not exist. | ఈ పేజీ లేదు. | |
| F23 | `pageNotFoundHome` | Go to the home page | హోమ్ పేజీకి వెళ్ళండి | |

### 0a+++. Website check (added or reworded 12 Dec 2026)

Also reworded that day: `consultIntro`, `consultSavedNote`, `consultNext1` (in 0a), and in the money-owed summary (below) the reason and the promise are now inside quote marks.

| # | Key | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|---|
| W1 | `changeDetail` | Change a detail | వివరం మార్చండి | |
| W2 | `footVoice` | Voice: {how} | వాయిస్: {how} | |
| W3 | `footTyping` | typing, nothing sent | టైపింగ్, ఏదీ పంపబడదు | |
| W4 | `footOnDevice` | on this phone, nothing sent | ఈ ఫోన్‌లోనే, ఏదీ పంపబడదు | |
| W5 | `footArzi` | Arzi’s server, not stored | Arzi సర్వర్, సేవ్ కాదు | |
| W6 | `notUnderstoodTyped` | Sorry, I did not understand that. Please type it again. | క్షమించండి, అది అర్థం కాలేదు. దయచేసి మళ్ళీ టైప్ చేయండి. | |
| W7 | `typeAgain` | Okay, please type it again. | సరే, దయచేసి మళ్ళీ టైప్ చేయండి. | |
| W8 | `dateBeforeMoved` | That date is before you moved out. Is it right? | ఆ తేదీ మీరు ఇల్లు ఖాళీ చేయడానికి ముందుది. ఇది సరైనదేనా? | |
| W9 | `dateBeforeGiven` | That date is before you gave the money. Is it right? | ఆ తేదీ మీరు డబ్బు ఇవ్వడానికి ముందుది. ఇది సరైనదేనా? | |
| W10 | `pincodeAgain` | The pincode should have 6 digits. I heard {value}. Please say the pincode again. | పిన్‌కోడ్‌లో 6 అంకెలు ఉండాలి. నేను విన్నది: {value}. దయచేసి పిన్‌కోడ్ మళ్ళీ చెప్పండి. | |
| W11 | `pincodeZero` | A pincode cannot start with 0. I heard {value}. Please say the pincode again. | పిన్‌కోడ్ 0తో మొదలవదు. నేను విన్నది: {value}. దయచేసి పిన్‌కోడ్ మళ్ళీ చెప్పండి. | |
| W12 | `pincodeAsk` | Please say the 6-digit pincode again. | దయచేసి 6 అంకెల పిన్‌కోడ్ మళ్ళీ చెప్పండి. | |
| W13 | `storyDiffers` | Your story says {story}, but you said {said}. Which is right? | మీ కథనంలో {story} ఉంది, కానీ మీరు {said} అని చెప్పారు. ఏది సరైనది? | |
| W14 | `readbackIntroPlain` | Here is what your document says, in simple words. | మీ పత్రంలో ఏముందో సులభమైన మాటల్లో ఇదిగో. | |
| W15 | `next_title` | What to do next | తర్వాత ఏం చేయాలి | |
| W16 | `next_1` | Print the notice and sign it. Keep a copy for yourself. | నోటీసును ప్రింట్ చేసి, దానిపై సంతకం చేయండి. ఒక కాపీ మీ దగ్గర ఉంచుకోండి. | |
| W17 | `next_2` | Send it by Speed Post to the address on the notice. Ask the post office for proof of delivery. | నోటీసులో ఉన్న చిరునామాకు స్పీడ్ పోస్ట్ ద్వారా పంపండి. డెలివరీ రుజువు కోసం పోస్టాఫీసులో అడగండి. | |
| W18 | `next_3` | Keep the receipt and the delivery record. They help show that you sent the notice. | రసీదును, డెలివరీ రికార్డును జాగ్రత్తగా ఉంచండి. మీరు నోటీసు పంపారని చూపించడానికి అవి సహాయపడతాయి. | |
| W19 | `next_4` | Count 15 days from the day the notice is delivered. | నోటీసు చేరిన రోజు నుండి 15 రోజులు లెక్కించండి. | |
| W20 | `next_5` | If you are not paid by then, speak to an advocate or call 15100 for free legal aid. Courts have time limits, so do not wait too long. | అప్పటికీ డబ్బు రాకపోతే, న్యాయవాదితో మాట్లాడండి లేదా ఉచిత న్యాయ సహాయం కోసం 15100కు కాల్ చేయండి. కోర్టుకు వెళ్లడానికి గడువు ఉంటుంది, కాబట్టి ఎక్కువ ఆలస్యం చేయకండి. | |
| W21 | `next_note` | Arzi does not send the notice for you. | Arzi మీ తరఫున నోటీసు పంపదు. | |
| W22 | summary, after approval | An advocate has checked this notice. | ఒక లాయర్ ఈ నోటీసును పరిశీలించారు. | |
| W+ | `betterOff` | Off (default): your voice stays on this device, or is processed by Arzi and not stored. You may need to type. | ఆఫ్ (మొదటి నుంచి): మీ గొంతు ఈ పరికరంలోనే ఉంటుంది, లేదా Arzi లో ప్రాసెస్ అయి సేవ్ అవ్వదు. టైప్ చేయాల్సి రావచ్చు. | |
| W+ | `betterIsOff` | Off now. | ఇప్పుడు ఆఫ్‌లో ఉంది. | |
| W+ | `betterIsOn` | On now. | ఇప్పుడు ఆన్‌లో ఉంది. | |
| W+ | `betterKeepOff` | Keep it off | ఆఫ్‌లోనే ఉంచండి | |
| W+ | `betterBodySpeech` | Sends your voice to {providers} to hear you better. Used only to make your document. | మిమ్మల్ని బాగా అర్థం చేసుకోవడానికి మీ గొంతు {providers} కి పంపబడుతుంది. మీ పత్రం తయారు చేయడానికి మాత్రమే. | |
| W+ | `consentSheetDpdp` | Arzi asks before using AI, as India’s Digital Personal Data Protection Act, 2023 expects. You can change this any time under “Privacy & AI”. | భారత డిజిటల్ వ్యక్తిగత డేటా రక్షణ చట్టం, 2023 ఆశించినట్లు, AI వాడే ముందు Arzi మిమ్మల్ని అడుగుతుంది. దీన్ని ఎప్పుడైనా “గోప్యత & AI”లో మార్చవచ్చు. | |

### 0a++. Money owed notice: questions, labels and summary (data file `shared/src/families/`, added 29 Nov 2026)

| Item | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|
| Notice name | Money owed notice | బాకీ డబ్బు నోటీసు | |
| Confirmation | Someone owes you money and has not paid it. I will make a legal notice asking them to pay. Is that right? Say yes or no. | ఎవరో మీకు డబ్బు బాకీ ఉన్నారు, ఇంకా చెల్లించలేదు. డబ్బు చెల్లించమని అడిగే లీగల్ నోటీసు తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| Sample button | Try a fee-refund sample | ఫీజు రీఫండ్ నమూనా కేసు ప్రయత్నించండి | |
| Label `claimantName` | Your full name | మీ పూర్తి పేరు | |
| Question `claimantName` | What is your full name? | మీ పూర్తి పేరు ఏమిటి? | |
| Label `claimantAddress` | Your address | మీ చిరునామా | |
| Question `claimantAddress` | What is your full address, with the pincode? | పిన్‌కోడ్‌తో సహా మీ పూర్తి చిరునామా ఏమిటి? | |
| Label `partyName` | Who owes you | ఎవరు బాకీ ఉన్నారు | |
| Question `partyName` | Who owes you this money? Say the full name of the person, or of the college, company or business. | ఈ డబ్బు మీకు ఎవరు బాకీ ఉన్నారు? ఆ వ్యక్తి పూర్తి పేరు, లేదా కాలేజీ, కంపెనీ, వ్యాపారం పేరు చెప్పండి. | |
| Label `partyAddress` | Their address | వారి చిరునామా | |
| Question `partyAddress` | What is their full address, with the pincode? | పిన్‌కోడ్‌తో సహా వారి పూర్తి చిరునామా ఏమిటి? | |
| Label `owedAmount` | Amount owed | బాకీ మొత్తం | |
| Question `owedAmount` | How much money do they owe you? | వారు మీకు ఎంత డబ్బు బాకీ ఉన్నారు? | |
| Label `owedReason` | Why they owe it | ఎందుకు బాకీ | |
| Question `owedReason` | In one sentence, why do they owe you this money? For example: a refund of my college fee, or my salary for March. | ఒక్క వాక్యంలో చెప్పండి, ఈ డబ్బు మీకు ఎందుకు రావాలి? ఉదాహరణకు: నా కాలేజీ ఫీజు రీఫండ్, లేదా మార్చి నెల నా జీతం. | |
| Label `owedDate` | Due since | ఎప్పటి నుండి బాకీ | |
| Question `owedDate` | From which date should you have got this money? Say the date, or the month and year. | ఈ డబ్బు మీకు ఏ తేదీకల్లా రావాలి? తేదీ, లేదా నెల మరియు సంవత్సరం చెప్పండి. | |
| Label `owedPromise` | Promise or rule | హామీ లేదా నియమం | |
| Question `owedPromise` | Did they promise to pay, or is there a written rule or policy about this money? Tell me what it says, or say no. | వారు డబ్బు ఇస్తామని మాట ఇచ్చారా, లేదా దీని గురించి రాతపూర్వక నియమం లేదా పాలసీ ఉందా? అది చెప్పండి, లేదా కాదు అనండి. | |
| Label `paymentMode` | How it was paid | డబ్బు ఎలా చెల్లించారు | |
| Question `paymentMode` | How did you pay them: cash, UPI, bank transfer, cheque or card? If they owe you for your work or salary, say: for my work. | మీరు వారికి డబ్బు ఎలా చెల్లించారు: నగదు, యూపీఐ, బ్యాంక్ ట్రాన్స్‌ఫర్, చెక్ లేదా కార్డ్? మీ పని లేదా జీతం కోసం బాకీ అయితే, నా పని కోసం అని చెప్పండి. | |
| Summary point 1 | This is a legal notice from you, {from}, to {to}, at {toAddress}. | ఇది మీ నుండి, {from} నుండి, {to}కు, {toAddress} చిరునామాకు పంపే లీగల్ నోటీసు. | |
| Summary point 2 | It says that they owe you {amount} for “{reason}”, that it was due on {dueDate}, that {paid}{promise}, and that the money has not been paid. | వారు మీకు “{reason}” కోసం {amount} బాకీ ఉన్నారని, అది {dueDate}కల్లా రావాలని, {paid}{promise}, ఆ డబ్బు ఇంకా రాలేదని ఇందులో ఉంది. | |
| Summary point 3 | It asks them to pay {amount}. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court. | ఇందులో వారిని {amount} చెల్లించమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది. | |
| Summary point 4 | They get {days} days from receiving the notice to pay you. | నోటీసు అందిన తర్వాత డబ్బు చెల్లించడానికి వారికి {days} రోజుల సమయం ఉంది. | |
| Summary point 5 | If they do not pay within {days} days, you can file a case to get your money. An advocate checks this notice before it is final. | {days} రోజుల్లో డబ్బు చెల్లించకపోతే, మీ డబ్బు పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు. | |
| Sample story | I withdrew from my engineering college after the first year and asked for my fee refund of one lakh rupees, but the college has not paid me anything | మొదటి సంవత్సరం తర్వాత నేను ఇంజనీరింగ్ కాలేజీ మానేసి లక్ష రూపాయల ఫీజు తిరిగి అడిగాను, కానీ కాలేజీ ఇంకా ఏమీ ఇవ్వలేదు | |

### 0a++. Name affidavit: questions, labels and summary (data file `shared/src/families/`, added 29 Nov 2026)

| Item | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|
| Notice name | Name affidavit | పేరు అఫిడవిట్ | |
| Confirmation | Your name is written differently on your documents. I will make a name affidavit saying that both names are of the same person, you. Is that right? Say yes or no. | మీ పత్రాల్లో మీ పేరు వేర్వేరుగా ఉంది. రెండు పేర్లూ ఒకే వ్యక్తివి, అంటే మీవే అని చెప్పే పేరు అఫిడవిట్ తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| Sample button | Try a name-affidavit sample | పేరు అఫిడవిట్ నమూనా కేసు ప్రయత్నించండి | |
| Label `affidavitLanguage` | Affidavit language | అఫిడవిట్ భాష | |
| Question `affidavitLanguage` | In which language should the affidavit be written: English, Hindi, Marathi or Telugu? | అఫిడవిట్ ఏ భాషలో రాయాలి: ఇంగ్లీష్, హిందీ, మరాఠీ లేదా తెలుగు? | |
| Label `fullName` | Your correct full name | మీ సరైన పూర్తి పేరు | |
| Question `fullName` | What is your correct full name, the one you want to use? | మీరు వాడాలనుకునే మీ సరైన పూర్తి పేరు ఏమిటి? | |
| Label `correctDocument` | Correct name is in | సరైన పేరు ఏ పత్రంలో ఉంది | |
| Question `correctDocument` | In which document is your name written correctly? For example: Aadhaar card, passport, marksheet. Say only the type of document, not its number. | ఏ పత్రంలో మీ పేరు సరిగ్గా ఉంది? ఉదాహరణకు: ఆధార్ కార్డ్, పాస్‌పోర్ట్, మార్కుల జాబితా. పత్రం రకం మాత్రమే చెప్పండి, దాని నంబర్ కాదు. | |
| Label `variantName` | Name on the other document | మరో పత్రంలో ఉన్న పేరు | |
| Question `variantName` | How is your name written differently on the other document? For example: N. P. Cheranthi instead of Naa Peru Cheranthi. | మరో పత్రంలో మీ పేరు ఎలా వేరుగా రాసి ఉంది? ఉదాహరణకు: నా పేరు చెరంతి బదులు ఎన్. పి. చెరంతి. | |
| Label `variantDocument` | Written that way in | అలా ఏ పత్రంలో ఉంది | |
| Question `variantDocument` | In which document is your name written that way? Say only the type of document. | ఏ పత్రంలో మీ పేరు అలా రాసి ఉంది? పత్రం రకం మాత్రమే చెప్పండి. | |
| Label `moreVariants` | Any other differences | ఇంకా ఏమైనా తేడాలు | |
| Question `moreVariants` | Is your name written differently in any other document? Say the name and the document, or say no. | ఇంకా ఏదైనా పత్రంలో మీ పేరు వేరుగా ఉందా? పేరు, పత్రం చెప్పండి, లేదా కాదు అనండి. | |
| Label `relative` | Father's or husband's name | తండ్రి లేదా భర్త పేరు | |
| Question `relative` | What is your father's or husband's full name? Start with father or husband, for example: father, Suresh Kulkarni. | మీ తండ్రి లేదా భర్త పూర్తి పేరు ఏమిటి? తండ్రి లేదా భర్త అని మొదలుపెట్టండి, ఉదాహరణకు: తండ్రి, సురేష్ కులకర్ణి. | |
| Label `age` | Your age | మీ వయస్సు | |
| Question `age` | How old are you, in years? | మీ వయస్సు ఎన్ని సంవత్సరాలు? | |
| Label `address` | Your address | మీ చిరునామా | |
| Question `address` | What is your full address, with the pincode? | పిన్‌కోడ్‌తో సహా మీ పూర్తి చిరునామా ఏమిటి? | |
| Label `purpose` | What it is for | దేని కోసం | |
| Question `purpose` | What do you need this affidavit for? For example: passport, college admission, bank account. | ఈ అఫిడవిట్ మీకు దేని కోసం కావాలి? ఉదాహరణకు: పాస్‌పోర్ట్, కాలేజీ అడ్మిషన్, బ్యాంక్ ఖాతా. | |
| Label `place` | Place of signing | సంతకం చేసే ఊరు | |
| Question `place` | In which city or town will you sign it in front of the notary? | ఏ నగరం లేదా ఊరిలో నోటరీ ముందు దీనిపై సంతకం చేస్తారు? | |
| Summary point 1 | This is a name affidavit in {docLanguage}. In it, you, {fullName}, aged {age}, declare these facts on oath. | ఇది {docLanguage}లో పేరు అఫిడవిట్. ఇందులో మీరు, {fullName}, వయస్సు {age}, ప్రమాణపూర్వకంగా ఈ విషయాలు చెబుతారు. | |
| Summary point 2 | It says your correct name is {fullName}, as written in your {correctDocument}. | మీ సరైన పేరు {fullName} అని, మీ {correctDocument}లో రాసి ఉన్నట్లు ఇందులో ఉంది. | |
| Summary point 3 | It says that in your {variantDocument} your name is written as {variantName}{more}, and that these names are of one and the same person: you. | మీ {variantDocument}లో మీ పేరు {variantName} అని రాసి ఉందని{more}, ఈ పేర్లన్నీ ఒకే వ్యక్తివి, అంటే మీవే అని ఇందులో ఉంది. | |
| Summary point 4 | You need it for “{purpose}”. Everything in it must be true. | ఇది మీకు “{purpose}” కోసం కావాలి. ఇందులోని ప్రతి విషయం నిజమై ఉండాలి. | |
| Summary point 5 | Next step: print this on stamp paper of the value your state requires, then sign it in front of a notary with your original documents. Arzi cannot notarise documents. | తదుపరి దశ: మీ రాష్ట్రంలో అవసరమైన విలువ గల స్టాంప్ పేపర్‌పై దీన్ని ప్రింట్ చేయించండి, తర్వాత మీ అసలు పత్రాలతో నోటరీ ముందు దీనిపై సంతకం చేయండి. అర్జీ పత్రాలను నోటరీ చేయలేదు. | |
| Sample story | My name is different on my documents. On my Aadhaar card it is Priya Ramesh Sharma but on my 10th marksheet it is only Priya Sharma | నా పత్రాల్లో నా పేరు వేర్వేరుగా ఉంది. ఆధార్ కార్డ్‌లో ప్రియా రమేష్ శర్మ అని ఉంది కానీ పదో తరగతి మార్కుల జాబితాలో ప్రియా శర్మ అని మాత్రమే ఉంది | |

### 0a++. EWS income and assets affidavit: questions, labels and summary (data file `shared/src/families/`, added 29 Nov 2026)

| Item | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|
| Notice name | EWS income and assets affidavit | EWS ఆదాయం, ఆస్తుల అఫిడవిట్ | |
| Confirmation | You need an EWS affidavit. I will make a self-declaration of your family income and assets, for a notary. Arzi cannot issue the EWS certificate itself. Is that right? Say yes or no. | మీకు EWS అఫిడవిట్ కావాలి. నోటరీ కోసం మీ కుటుంబ ఆదాయం, ఆస్తుల స్వీయ ప్రకటన తయారు చేస్తాను. EWS ధృవీకరణ పత్రాన్ని అర్జీ ఇవ్వలేదు. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| Sample button | Try an EWS affidavit sample | EWS అఫిడవిట్ నమూనా కేసు ప్రయత్నించండి | |
| Label `affidavitLanguage` | Affidavit language | అఫిడవిట్ భాష | |
| Question `affidavitLanguage` | In which language should the affidavit be written: English, Hindi, Marathi or Telugu? | అఫిడవిట్ ఏ భాషలో రాయాలి: ఇంగ్లీష్, హిందీ, మరాఠీ లేదా తెలుగు? | |
| Label `fullName` | Your full name | మీ పూర్తి పేరు | |
| Question `fullName` | What is your full name? | మీ పూర్తి పేరు ఏమిటి? | |
| Label `relative` | Father's or husband's name | తండ్రి లేదా భర్త పేరు | |
| Question `relative` | What is your father's or husband's full name? Start with father or husband, for example: father, Suresh Kulkarni. | మీ తండ్రి లేదా భర్త పూర్తి పేరు ఏమిటి? తండ్రి లేదా భర్త అని మొదలుపెట్టండి, ఉదాహరణకు: తండ్రి, సురేష్ కులకర్ణి. | |
| Label `age` | Your age | మీ వయస్సు | |
| Question `age` | How old are you, in years? | మీ వయస్సు ఎన్ని సంవత్సరాలు? | |
| Label `address` | Your address | మీ చిరునామా | |
| Question `address` | What is your full address, with the pincode? | పిన్‌కోడ్‌తో సహా మీ పూర్తి చిరునామా ఏమిటి? | |
| Label `state` | Your state | మీ రాష్ట్రం | |
| Question `state` | In which state do you live? | మీరు ఏ రాష్ట్రంలో నివసిస్తున్నారు? | |
| Label `familyIncome` | Family income last year | గత ఏడాది కుటుంబ ఆదాయం | |
| Question `familyIncome` | What was the total income of your whole family, from all sources, in the last financial year, April to March? Say the amount in rupees. | గత ఆర్థిక సంవత్సరంలో, అంటే ఏప్రిల్ నుండి మార్చి వరకు, మీ కుటుంబం మొత్తానికి అన్ని మార్గాల నుండి వచ్చిన మొత్తం ఆదాయం ఎంత? మొత్తాన్ని రూపాయల్లో చెప్పండి. | |
| Label `purpose` | What it is for | దేని కోసం | |
| Question `purpose` | What do you need this affidavit for? For example: an EWS certificate application, college admission, a job application. | ఈ అఫిడవిట్ మీకు దేని కోసం కావాలి? ఉదాహరణకు: EWS ధృవీకరణ పత్రం దరఖాస్తు, కాలేజీ అడ్మిషన్, ఉద్యోగ దరఖాస్తు. | |
| Label `place` | Place of signing | సంతకం చేసే ఊరు | |
| Question `place` | In which city or town will you sign it in front of the notary? | ఏ నగరం లేదా ఊరిలో నోటరీ ముందు దీనిపై సంతకం చేస్తారు? | |
| Summary point 1 | This is an EWS income and assets affidavit in {docLanguage}. In it, you, {fullName}, aged {age}, declare these facts on oath. | ఇది {docLanguage}లో EWS ఆదాయం, ఆస్తుల అఫిడవిట్. ఇందులో మీరు, {fullName}, వయస్సు {age}, ప్రమాణపూర్వకంగా ఈ విషయాలు చెబుతారు. | |
| Summary point 2 | It says you live in {state}, and your whole family’s total income last financial year was {familyIncome}. | మీరు {state}లో నివసిస్తున్నారని, గత ఆర్థిక సంవత్సరంలో మీ కుటుంబం మొత్తం ఆదాయం {familyIncome} అని ఇందులో ఉంది. | |
| Summary point 3 | It says your family does not own agricultural land, a residential flat or a residential plot above the limits that apply to you. Everything in it must be true. | మీకు వర్తించే పరిమితికి మించి మీ కుటుంబానికి వ్యవసాయ భూమి, నివాస ఫ్లాట్ లేదా ప్లాట్ లేవని ఇందులో ఉంది. ఇందులోని ప్రతి విషయం నిజమై ఉండాలి. | |
| Summary point 4 | You need it for “{purpose}”. Formats differ by state and authority; check with the issuing office. | ఇది మీకు “{purpose}” కోసం కావాలి. ఫార్మాట్‌లు రాష్ట్రాన్ని, కార్యాలయాన్ని బట్టి మారుతాయి; జారీ చేసే కార్యాలయంలో అడిగి తెలుసుకోండి. | |
| Summary point 5 | Next step: print this on stamp paper of the value your state requires, then sign it in front of a notary. Arzi cannot notarise documents or issue the EWS certificate. | తదుపరి దశ: మీ రాష్ట్రంలో అవసరమైన విలువ గల స్టాంప్ పేపర్‌పై దీన్ని ప్రింట్ చేయించండి, తర్వాత నోటరీ ముందు సంతకం చేయండి. అర్జీ నోటరీ చేయలేదు, EWS ధృవీకరణ పత్రం ఇవ్వలేదు. | |
| Sample story | I need an EWS affidavit for my college admission. My family income is low | కాలేజీ అడ్మిషన్ కోసం నాకు EWS అఫిడవిట్ కావాలి. మా కుటుంబ ఆదాయం తక్కువ | |

### 0b. Money-lent notice: the eight questions

| Field | English label | Telugu label (NEW) | English question | Telugu question (NEW) | OK? / correction |
|---|---|---|---|---|---|
| Lender name | Your full name | మీ పూర్తి పేరు | What is your full name? | మీ పూర్తి పేరు ఏమిటి? | |
| Lender address | Your address | మీ చిరునామా | What is your full address? | మీ పూర్తి చిరునామా ఏమిటి? | |
| Borrower name | Borrower’s name | అప్పు తీసుకున్నవారి పేరు | What is the full name of the person you lent the money to? | మీరు ఎవరికి డబ్బు అప్పుగా ఇచ్చారు? వారి పూర్తి పేరు ఏమిటి? | |
| Borrower address | Borrower’s address | అప్పు తీసుకున్నవారి చిరునామా | What is their address? If it is the same as yours, say “same”. | వారి చిరునామా ఏమిటి? మీ చిరునామాయే అయితే “అదే” అని చెప్పండి. | |
| Amount lent | Amount lent | అప్పుగా ఇచ్చిన మొత్తం | How much money did you lend, in rupees? | మీరు ఎన్ని రూపాయలు అప్పుగా ఇచ్చారు? | |
| Date given | Date you gave the money | డబ్బు ఇచ్చిన తేదీ | On what date did you give the money? | మీరు ఏ తేదీన డబ్బు ఇచ్చారు? | |
| Promised return | Promised return date | తిరిగి ఇస్తానన్న తేదీ | By what date did they promise to return it? If no date was fixed, say “no date”. | వారు ఏ తేదీలోగా తిరిగి ఇస్తామని మాట ఇచ్చారు? తేదీ ఏదీ చెప్పకపోతే “తేదీ లేదు” అని చెప్పండి. | |
| Paid by | How you gave the money | డబ్బు ఎలా ఇచ్చారు | How did you give the money: cash, UPI, or bank transfer? | మీరు డబ్బు ఎలా ఇచ్చారు: నగదుగా, యూపీఐ ద్వారా, లేదా బ్యాంక్ ట్రాన్స్‌ఫర్? | |

### 0c. Money-lent notice: the summary read aloud before consent

Shown with the money-lent sample (Amit lent Suresh ₹50,000 by UPI).

| Point | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|
| 1 | This is a legal notice from you, Amit Verma, to Suresh Patil, at 22 MG Road, Secunderabad 500003. | ఇది మీ నుండి, అమిత్ వర్మ నుండి, సురేష్ పాటిల్కు, 22 ఎంజీ రోడ్, సికింద్రాబాద్ 500003 చిరునామాకు పంపే లీగల్ నోటీసు. | |
| 2 | It says that you lent ₹50,000 to them on 10 June 2026, through UPI, and they promised to return it by 10 August 2026, and that the money has not been returned. | మీరు 10 జూన్ 2026న యూపీఐ ద్వారా ₹50,000 అప్పుగా ఇచ్చారని, వారు 10 ఆగస్టు 2026లోగా తిరిగి ఇస్తామని మాట ఇచ్చారని, ఆ డబ్బు ఇంకా తిరిగి రాలేదని ఇందులో ఉంది. | |
| 3 | It asks them to return ₹50,000. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court. | ఇందులో వారిని ₹50,000 తిరిగి ఇవ్వమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది. | |
| 4 | They get 15 days from receiving the notice to pay you. | నోటీసు అందిన తర్వాత డబ్బు తిరిగి ఇవ్వడానికి వారికి 15 రోజుల సమయం ఉంది. | |
| 5 | If they do not pay within 15 days, you can file a case to get your money back. An advocate checks this notice before it is final. | 15 రోజుల్లో డబ్బు తిరిగి ఇవ్వకపోతే, మీ డబ్బు తిరిగి పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు. | |

### 0d. Documents to bring (consultation summary)

| Problem | English | Telugu (NEW) | OK? / correction |
|---|---|---|---|
| certificate | ID proof (by type; no numbers needed here) | గుర్తింపు కార్డు (రకం మాత్రమే; ఇక్కడ నంబర్ అవసరం లేదు) | |
|  | Proof of income for the family, such as salary slips or an income statement | కుటుంబ ఆదాయ రుజువు, జీతం స్లిప్పులు లేదా ఆదాయ వివరణ వంటివి | |
|  | Any earlier certificate or application | ఇంతకు ముందు తీసుకున్న ధృవీకరణ పత్రం లేదా దరఖాస్తు | |
|  | Ration card or proof of address | రేషన్ కార్డ్ లేదా చిరునామా రుజువు | |
| property | Sale deed or title papers | అమ్మకపు దస్తావేజు లేదా హక్కు పత్రాలు | |
|  | Property tax receipts | ఆస్తి పన్ను రసీదులు | |
|  | Any agreement or letters about the property | ఆస్తికి సంబంధించిన ఒప్పందం లేదా లేఖలు | |
|  | ID proof | గుర్తింపు కార్డు | |
| family | Marriage certificate or photos | పెళ్లి సర్టిఫికెట్ లేదా ఫోటోలు | |
|  | Children’s birth certificates | పిల్లల జనన ధృవీకరణ పత్రాలు | |
|  | Proof of income and expenses | ఆదాయం, ఖర్చుల రుజువులు | |
|  | Any messages or complaints already made | ఇప్పటికే చేసిన ఫిర్యాదులు లేదా మెసేజ్‌లు | |
|  | ID proof | గుర్తింపు కార్డు | |
| employment | Appointment letter or ID card | నియామక పత్రం లేదా ఐడీ కార్డు | |
|  | Salary slips or bank statements | జీతం స్లిప్పులు లేదా బ్యాంక్ స్టేట్‌మెంట్లు | |
|  | Attendance records | హాజరు రికార్డులు | |
|  | Termination letter or messages from the employer | ఉద్యోగం నుండి తీసేసిన లేఖ లేదా యజమాని మెసేజ్‌లు | |
|  | ID proof | గుర్తింపు కార్డు | |
| cheque | The bounced cheque | బౌన్స్ అయిన చెక్ | |
|  | Bank’s return memo | బ్యాంక్ రిటర్న్ మెమో | |
|  | Proof of the debt (agreement, messages) | అప్పుకు రుజువు (ఒప్పందం, మెసేజ్‌లు) | |
|  | Any notice already sent | ఇప్పటికే పంపిన నోటీసు | |
|  | ID proof | గుర్తింపు కార్డు | |
| consumer | Bill or invoice | బిల్లు లేదా ఇన్‌వాయిస్ | |
|  | Warranty card | వారంటీ కార్డు | |
|  | Photos of the problem | సమస్య ఫోటోలు | |
|  | Complaint emails or messages to the seller | విక్రేతకు పంపిన ఫిర్యాదులు లేదా మెసేజ్‌లు | |
|  | ID proof | గుర్తింపు కార్డు | |
| other | Any papers, receipts or agreements about the problem | సమస్యకు సంబంధించిన పత్రాలు, రసీదులు లేదా ఒప్పందాలు | |
|  | Messages or letters exchanged | పంపుకున్న మెసేజ్‌లు లేదా లేఖలు | |
|  | ID proof | గుర్తింపు కార్డు | |

## 1. Screen and spoken text (reviewed)

| # | Key | English | Telugu | OK? / correction |
|---|---|---|---|---|
| 1 | `tagline` | Speak your problem. An advocate checks your notice. | మీ సమస్య చెప్పండి. లాయర్ పరిశీలించిన నోటీసు పొందండి. | |
| 2 | `taglineAccent` | notice | నోటీసు | |
| 3 | `chooseLanguage` | Choose your language | మీ భాషను ఎంచుకోండి | |
| 4 | `tapToSpeak` | Tap to speak | ~~నొక్కి మాట్లాడండి~~ ⟳ replaced, see 0a | |
| 5 | `greeting` | What happened? Tell me in your own words. | నమస్కారం, నేను అర్జీ. మాట్లాడి లీగల్ నోటీసు తయారు చేయడంలో నేను మీకు సహాయం చేస్తాను. దయచేసి మీ సమస్యను మీ మాటల్లో చెప్పండి. | |
| 6 | `notLegalAdvice` | Prototype — not legal advice | ప్రోటోటైప్ — ఇది న్యాయ సలహా కాదు | |
| 7 | `unsupportedBrowser` | Voice input does not work in this browser. Please open Arzi in Google Chrome or Microsoft Edge. | ఈ బ్రౌజర్‌లో మాటలతో పని చేయదు. దయచేసి అర్జీని Google Chrome లేదా Microsoft Edgeలో తెరవండి. | |
| 8 | `history` | My documents | నా పత్రాలు | |
| 9 | `howItWorks` | How it works | ఇది ఎలా పని చేస్తుంది | |
| 10 | `step1Title` | Speak | మాట్లాడండి | |
| 11 | `step1Body` | Tell Arzi your problem in your own words. No typing. | ~~మీ డిపాజిట్ గురించి మీ మాటల్లో అర్జీకి చెప్పండి. టైప్ చేయాల్సిన అవసరం లేదు.~~ ⟳ replaced, see 0a | |
| 12 | `step2Title` | An advocate reviews it | లాయర్ పరిశీలిస్తారు | |
| 13 | `step2Body` | An advocate reads the notice and approves it or asks for a fix. | ఒక లాయర్ నోటీసును చదివి ఆమోదిస్తారు, లేదా సవరణ అడుగుతారు. | |
| 14 | `step3Title` | Hear it and agree | విని, అంగీకరించండి | |
| 15 | `step3Body` | Arzi reads it to you in simple words. You say yes, and get the PDF. | అర్జీ సులభమైన మాటల్లో చదివి వినిపిస్తుంది. మీరు అవును అని చెప్పి PDF పొందండి. | |
| 16 | `verifiedBadge` | Reviewed by an advocate | ~~లాయర్ పరిశీలించినది~~ ⟳ replaced, see 0a | |
| 17 | `verifiedBody` | Every notice is reviewed by an advocate before it is final. | ~~ప్రతి నోటీసును ఖరారు చేసే ముందు ఒక లాయర్ పరిశీలిస్తారు.~~ ⟳ replaced, see 0a | |
| 18 | `privateBadge` | Your details stay private | ~~మీ వివరాలు గోప్యంగా ఉంటాయి~~ ⟳ replaced, see 0a | |
| 19 | `privateBody` | No login or phone number. Your notice is seen only by you and the reviewing advocate. If you choose AI, your voice is processed by our speech services to create it. | ~~లాగిన్ లేదు, ఫోన్ నంబర్ లేదు. మీ నోటీసును మీరు, పరిశీలించే లాయర్ మాత్రమే చూస్తారు.~~ ⟳ replaced, see 0a | |
| 20 | `trySample` | Try a sample case | ఒక నమూనా కేసు చూడండి | |
| 21 | `trySampleHelp` | Watch Arzi take a sample case by voice. No microphone needed. | అర్జీ మాటలతో ఒక నమూనా కేసును ఎలా తీసుకుంటుందో చూడండి. మైక్రోఫోన్ అవసరం లేదు. | |
| 22 | `skipToApproved` | Skip to an approved document | నేరుగా ఆమోదించిన పత్రానికి వెళ్ళండి | |
| 23 | `opening` | Opening… | తెరుస్తోంది… | |
| 24 | `skipFailed` | Could not open the sample. Check your internet and tap again. | నమూనా తెరుచుకోలేదు. ఇంటర్నెట్ చూసి మళ్ళీ నొక్కండి. | |
| 25 | `listening` | Listening… speak now | వింటున్నాను… ఇప్పుడు మాట్లాడండి | |
| 26 | `youSaid` | You said | మీరు చెప్పింది | |
| 27 | `couldNotHear` | I could not hear you clearly. Please move to a quieter place or hold the phone closer, and try again. | మీ మాట నాకు స్పష్టంగా వినిపించలేదు. దయచేసి నిశ్శబ్దంగా ఉండే చోటికి వెళ్ళండి లేదా ఫోన్‌ను దగ్గరగా పట్టుకోండి, మళ్ళీ చెప్పండి. | |
| 28 | `notUnderstood` | Sorry, I did not understand that. Please say it again. | క్షమించండి, నాకు అర్థం కాలేదు. దయచేసి మళ్ళీ చెప్పండి. | |
| 29 | `silenceRepeat` | I did not hear anything. Let me ask again. | నాకు ఏమీ వినిపించలేదు. మళ్ళీ అడుగుతాను. | |
| 30 | `pausedPrompt` | I have paused. Tap the button when you are ready. | నేను ఆగాను. మీరు సిద్ధంగా ఉన్నప్పుడు బటన్ నొక్కండి. | |
| 31 | `tapToContinue` | Tap to continue | కొనసాగించడానికి నొక్కండి | |
| 32 | `typeInstead` | Type your answer here | మీ సమాధానం ఇక్కడ టైప్ చేయండి | |
| 33 | `keyboardHelp` | Voice is not working well. You can type your answer instead. | మాటలు సరిగ్గా పని చేయడం లేదు. మీరు మీ సమాధానాన్ని టైప్ కూడా చేయవచ్చు. | |
| 34 | `send` | Send | పంపండి | |
| 35 | `micDenied` | Arzi cannot use the microphone. Please allow microphone access in your browser settings, or type your answer. | అర్జీ మైక్రోఫోన్‌ను ఉపయోగించలేకపోతోంది. దయచేసి బ్రౌజర్ సెట్టింగ్స్‌లో మైక్రోఫోన్‌కు అనుమతి ఇవ్వండి, లేదా మీ సమాధానం టైప్ చేయండి. | |
| 36 | `speechNetwork` | Voice needs an internet connection. Please check your internet, or type your answer. | మాటల కోసం ఇంటర్నెట్ అవసరం. దయచేసి ఇంటర్నెట్ చూడండి, లేదా మీ సమాధానం టైప్ చేయండి. | |
| 37 | `langUnsupported` | This browser cannot understand this language by voice. Please type your answer, or choose another language. | ఈ బ్రౌజర్ ఈ భాషను మాటల ద్వారా అర్థం చేసుకోలేదు. దయచేసి మీ సమాధానం టైప్ చేయండి, లేదా వేరే భాష ఎంచుకోండి. | |
| 38 | `stop` | Stop | ఆపండి | |
| 39 | `confirmDeposit` | Your landlord has not returned your deposit. I will make a legal notice. Is that right? Say yes or no. | మీ ఇంటి యజమాని మీ డిపాజిట్ తిరిగి ఇవ్వలేదు. నేను ఒక లీగల్ నోటీసు తయారు చేస్తాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| 40 | `describeAgain` | Okay. Please tell me your problem again, in your own words. | సరే. దయచేసి మీ సమస్యను మళ్ళీ మీ మాటల్లో చెప్పండి. | |
| 41 | `wrongRequest` | Sorry, right now Arzi can only make a legal notice for a security deposit that was not returned. | క్షమించండి, ప్రస్తుతం అర్జీ తిరిగి ఇవ్వని సెక్యూరిటీ డిపాజిట్ కోసం మాత్రమే లీగల్ నోటీసు తయారు చేయగలదు. | |
| 42 | `offerNote` | Shall I note your problem so an advocate can look at it? Say yes or no. | ఒక లాయర్ చూడటానికి మీ సమస్యను నమోదు చేయమంటారా? అవును లేదా కాదు అని చెప్పండి. | |
| 43 | `noted` | I have noted your problem. An advocate will look at it. Thank you. | మీ సమస్యను నమోదు చేశాను. ఒక లాయర్ దాన్ని చూస్తారు. ధన్యవాదాలు. | |
| 44 | `notNoted` | Okay. Thank you for using Arzi. | సరే. అర్జీని ఉపయోగించినందుకు ధన్యవాదాలు. | |
| 45 | `emergency` | This sounds like an emergency or a threat. Please call 112 right now. I have stopped making the notice. | ~~ఇది అత్యవసర పరిస్థితిలా ఉంది. దయచేసి ఇప్పుడే 112కి కాల్ చేయండి. నేను నోటీసు తయారు చేయడం ఆపేశాను.~~ ⟳ replaced, see 0a | |
| 46 | `emergencyTitle` | Emergency? Call 112 | అత్యవసరమా? 112కి కాల్ చేయండి | |
| 47 | `emergencyBody` | If you are in danger or someone has hurt you, call 112 now. Arzi has stopped making the notice. | మీరు ప్రమాదంలో ఉంటే లేదా ఎవరైనా మిమ్మల్ని గాయపరిచి ఉంటే, ఇప్పుడే 112కి కాల్ చేయండి. అర్జీ నోటీసు తయారు చేయడం ఆపేసింది. | |
| 48 | `callNow` | Call {n} | ~~112కి కాల్ చేయండి~~ ⟳ replaced, see 0a | |
| 49 | `confirmHeard` | I heard: {value}. Is that right? Say yes or no. | నేను విన్నది: {value}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి. | |
| 50 | `sayAgain` | Okay, please say it again. | సరే, దయచేసి మళ్ళీ చెప్పండి. | |
| 51 | `pleaseType` | Please type it, so I get it exactly right. | సరిగ్గా రాయడానికి, దయచేసి దీన్ని టైప్ చేయండి. | |
| 52 | `summaryIntro` | Here is what I have noted. | నేను నమోదు చేసిన వివరాలు ఇవి. | |
| 53 | `summaryAsk` | Is everything correct? Say yes, or tell me what to change, for example: change the amount. | అన్నీ సరిగ్గా ఉన్నాయా? అవును అని చెప్పండి, లేదా ఏది మార్చాలో చెప్పండి, ఉదాహరణకు: మొత్తం మార్చండి. | |
| 54 | `whichField` | Which detail should I change? For example, say: the amount, or the landlord’s name. | ఏ వివరం మార్చాలి? ఉదాహరణకు చెప్పండి: మొత్తం, లేదా యజమాని పేరు. | |
| 55 | `allSet` | Thank you. Everything is ready. I will now prepare your legal notice. | ధన్యవాదాలు. అన్ని వివరాలు సిద్ధంగా ఉన్నాయి. ఇప్పుడు నేను మీ లీగల్ నోటీసు తయారు చేస్తాను. | |
| 56 | `languageChanged` | Okay, I will speak in English. | సరే, ఇకపై తెలుగులో మాట్లాడతాను. | |
| 57 | `startOver` | Start again | మళ్ళీ మొదలుపెట్టండి | |
| 58 | `readyTitle` | Details confirmed | వివరాలు నిర్ధారించబడ్డాయి | |
| 59 | `otherTitle` | Not a deposit problem | ఇది డిపాజిట్ సమస్య కాదు | |
| 60 | `step` | Question {n} of {total} | ప్రశ్న {n} / {total} | |
| 61 | `sameAsAbove` | (same as rented place) | (అద్దె ఇంటి చిరునామానే) | |
| 62 | `yourAnswers` | Your answers | మీ సమాధానాలు | |
| 63 | `tapToAnswer` | Tap to answer now | ఇప్పుడే జవాబు చెప్పడానికి నొక్కండి | |
| 64 | `tapWhenDone` | Listening… tap when you are done | వింటున్నాను… పూర్తయ్యాక నొక్కండి | |
| 65 | `and` | and | మరియు | |
| 66 | `aiConsentCheck` | I agree my voice and details are processed by {providers} to create my document. | నా పత్రం తయారు చేయడానికి నా గొంతు, వివరాలను {providers} ప్రాసెస్ చేయడానికి నేను అంగీకరిస్తున్నాను. | |
| 67 | `aiConsentHelp` | If you leave this unticked, Arzi uses your browser’s free speech recognition and simple drafting. | టిక్ చేయకపోతే, అర్జీ మీ బ్రౌజర్ ఉచిత వాయిస్ గుర్తింపు, సాధారణ డ్రాఫ్ట్‌ను వాడుతుంది. | |
| 68 | `storyNoted` | From what you told me, I noted: | మీరు చెప్పిన దాని నుండి నేను ఇది రాసుకున్నాను: | |
| 69 | `storyFacts` | I also noted: {facts} | ఇది కూడా రాసుకున్నాను: {facts} | |
| 70 | `storyAsk` | Is that right? Say yes, or say what to change. | ఇది సరైనదేనా? అవును అనండి, లేదా ఏమి మార్చాలో చెప్పండి. | |
| 71 | `storyRest` | Now a few more questions. | ఇప్పుడు ఇంకొన్ని ప్రశ్నలు. | |
| 72 | `sampleBanner` | Sample case: the answers are typed in automatically, as if spoken. | నమూనా కేసు: సమాధానాలు మాట్లాడినట్లుగా వాటంతట అవే టైప్ అవుతున్నాయి. | |
| 73 | `demoAdvocateChecking` | The demo advocate is checking this sample case… | డెమో లాయర్ ఈ నమూనా కేసును పరిశీలిస్తున్నారు… | |
| 74 | `playingSample` | Playing sample | నమూనా నడుస్తోంది | |
| 75 | `sampleAnswer` | Sample answer | నమూనా సమాధానం | |
| 76 | `skipToEnd` | Skip to end | నేరుగా చివరికి వెళ్ళండి | |
| 77 | `saving` | Saving your details… | మీ వివరాలు సేవ్ అవుతున్నాయి… | |
| 78 | `saveFailed` | Could not save. Please check your internet and try again. | సేవ్ కాలేదు. దయచేసి ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి. | |
| 79 | `retry` | Try again | మళ్ళీ ప్రయత్నించండి | |
| 80 | `status_pending_review` | Sent to advocate for checking | లాయర్ పరిశీలనకు పంపబడింది | |
| 81 | `status_changes_requested` | The advocate asked for changes | లాయర్ మార్పులు అడిగారు | |
| 82 | `status_approved` | Checked and approved by the advocate | లాయర్ పరిశీలించి ఆమోదించారు | |
| 83 | `status_consented` | Approved and agreed | ఆమోదించబడింది, మీరు అంగీకరించారు | |
| 84 | `sentSpoken` | Your legal notice has been sent to an advocate for checking. This page will update by itself when the advocate has checked it. | మీ లీగల్ నోటీసు పరిశీలన కోసం లాయర్‌కు పంపబడింది. లాయర్ చూసిన తర్వాత ఈ పేజీ దానంతట అదే మారుతుంది. | |
| 85 | `approvedSpoken` | Good news. The advocate has checked and approved your legal notice. Tap the big button to hear it and give your consent. | శుభవార్త. లాయర్ మీ లీగల్ నోటీసును పరిశీలించి ఆమోదించారు. దాన్ని వినడానికి, మీ అంగీకారం ఇవ్వడానికి పెద్ద బటన్ నొక్కండి. | |
| 86 | `changesSpoken` | The advocate has asked for some changes. Please see the note on the screen. | లాయర్ కొన్ని మార్పులు అడిగారు. దయచేసి స్క్రీన్‌పై ఉన్న నోట్ చూడండి. | |
| 87 | `autoUpdate` | This page updates by itself. | ఈ పేజీ దానంతట అదే అప్‌డేట్ అవుతుంది. | |
| 88 | `summaryHeading` | In simple words | సులభమైన మాటల్లో | |
| 89 | `noticeHeading` | Legal notice (English) | లీగల్ నోటీసు (ఇంగ్లీషులో) | |
| 90 | `detailsHeading` | Your details | మీ వివరాలు | |
| 91 | `advocateNote` | Note from the advocate | లాయర్ నోట్ | |
| 92 | `newNotice` | Make a new notice | కొత్త నోటీసు తయారు చేయండి | |
| 93 | `notFound` | This document was not found on this device. | ఈ పత్రం ఈ ఫోన్‌లో కనిపించలేదు. | |
| 94 | `offline` | No connection. Trying again… | కనెక్షన్ లేదు. మళ్ళీ ప్రయత్నిస్తోంది… | |
| 95 | `version` | Version {n} | వెర్షన్ {n} | |
| 96 | `fixDetails` | Fix my details | నా వివరాలు సరిచేయండి | |
| 97 | `fixIntro` | The advocate wrote: {note}. Let us fix your details. | లాయర్ ఇలా రాశారు: {note}. మీ వివరాలు సరిచేద్దాం. | |
| 98 | `fixSent` | Thank you. Your corrected notice has been sent back to the advocate. | ధన్యవాదాలు. సరిచేసిన నోటీసు మళ్ళీ లాయర్‌కు పంపబడింది. | |
| 99 | `fixTitle` | Fix your details | మీ వివరాలు సరిచేయండి | |
| 100 | `listenAndAgree` | Listen and give consent | విని, అంగీకారం ఇవ్వండి | |
| 101 | `readbackIntro` | Your legal notice has been approved by the advocate. Here is what it says, in simple words. | లాయర్ మీ లీగల్ నోటీసును ఆమోదించారు. సులభమైన మాటల్లో అందులో ఇలా ఉంది. | |
| 102 | `point` | Point {n}. | అంశం {n}. | |
| 103 | `consentAsk` | Did you understand this document and do you agree? Say: yes, I understood and I agree. | మీకు ఈ పత్రం అర్థమైందా, మీరు అంగీకరిస్తున్నారా? ఇలా చెప్పండి: అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను. | |
| 104 | `consentHelp` | You can also say “read again”, or “English” to hear the full notice in English. | మీరు “మళ్ళీ చదవండి” అని కూడా చెప్పవచ్చు, లేదా పూర్తి నోటీసును ఇంగ్లీషులో వినడానికి “ఇంగ్లీష్” అని చెప్పండి. | |
| 105 | `englishIntro` | Here is the full legal notice, in English. | ఇదిగో పూర్తి లీగల్ నోటీసు, ఇంగ్లీషులో. | |
| 106 | `consentThanks` | Thank you. Your consent has been recorded and saved with your document. | ధన్యవాదాలు. మీ అంగీకారం రికార్డ్ అయింది, మీ పత్రంతో పాటు సేవ్ చేయబడింది. | |
| 107 | `consentDeclined` | Okay. I have not recorded your agreement. You can listen again any time, or talk to the advocate. | సరే. మీ అంగీకారాన్ని నేను రికార్డ్ చేయలేదు. మీరు ఎప్పుడైనా మళ్ళీ వినవచ్చు, లేదా లాయర్‌తో మాట్లాడవచ్చు. | |
| 108 | `agreeButton` | I understood and I agree | నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను | |
| 109 | `hearEnglish` | Hear it in English | ఇంగ్లీషులో వినండి | |
| 110 | `readAgain` | Read again | మళ్ళీ వినండి | |
| 111 | `recordingNow` | Recording your answer… | మీ సమాధానం రికార్డ్ అవుతోంది… | |
| 112 | `consentTitle` | Your consent | మీ అంగీకారం | |
| 113 | `consentVoice` | Your spoken consent, recorded on {date} | మీరు మాటలతో ఇచ్చిన అంగీకారం, {date}న రికార్డ్ చేయబడింది | |
| 114 | `consentButton` | Agreed by tapping the button on {date} (voice could not be recorded) | {date}న బటన్ నొక్కి అంగీకారం ఇచ్చారు (మాట రికార్డ్ కాలేదు) | |
| 115 | `consentButtonAudio` | Agreed by tapping the button on {date}; your voice was recorded | {date}న బటన్ నొక్కి అంగీకారం ఇచ్చారు; మీ మాట రికార్డ్ చేయబడింది | |
| 116 | `micBusy` | Voice is not working right now. Your voice is still being recorded: tap the button if you understood and agree. | ప్రస్తుతం మాటలను గుర్తించడం పని చేయడం లేదు. మీ మాట రికార్డ్ అవుతోంది: మీకు అర్థమై, అంగీకరిస్తే బటన్ నొక్కండి. | |
| 117 | `pause` | Pause | ఆపండి | |
| 118 | `resume` | Continue | కొనసాగించండి | |
| 119 | `repeatPoint` | Repeat this point | ఈ అంశం మళ్ళీ | |
| 120 | `slower` | Slower | నెమ్మదిగా | |
| 121 | `faster` | Faster | వేగంగా | |
| 122 | `speed` | Speed {n}× | వేగం {n}× | |
| 123 | `downloadPdf` | Download PDF | PDF డౌన్‌లోడ్ చేయండి | |
| 124 | `shareWhatsApp` | Share on WhatsApp | WhatsAppలో పంపండి | |
| 125 | `shareMessage` | My legal notice, reviewed by an advocate (made with Arzi): {url} | ~~సెక్యూరిటీ డిపాజిట్ కోసం నా లీగల్ నోటీసు, లాయర్ పరిశీలించినది (అర్జీతో తయారైంది): {url}~~ ⟳ replaced, see 0a | |
| 126 | `noDocuments` | You have no documents on this phone yet. | ఈ ఫోన్‌లో ఇంకా పత్రాలు ఏవీ లేవు. | |
| 127 | `earlierVersions` | Earlier versions | పాత వెర్షన్లు | |
| 128 | `author_system` | First draft | మొదటి డ్రాఫ్ట్ | |
| 129 | `author_citizen` | Your correction | మీ సవరణ | |
| 130 | `author_advocate` | Advocate’s edit | లాయర్ మార్పు | |
| 131 | `openDocument` | Open | తెరవండి | |
| 132 | `madeOn` | Made on {date} | {date}న తయారైంది | |
| 133 | `shareFailed` | Could not create the share link. Please try again. | షేర్ లింక్ తయారు కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి. | |

## 2. The seven questions

| Field | English label | Telugu label | English question | Telugu question | OK? / correction |
|---|---|---|---|---|---|
| Tenant name | Your full name | మీ పూర్తి పేరు | What is your full name? | మీ పూర్తి పేరు ఏమిటి? | |
| Tenant address | Address of the rented place | అద్దె ఇంటి చిరునామా | What is the full address of the house or PG you rented? | మీరు అద్దెకు ఉన్న ఇల్లు లేదా పీజీ పూర్తి చిరునామా చెప్పండి. | |
| Landlord name | Landlord / owner name | ఇంటి యజమాని పేరు | What is the full name of your landlord or PG owner? | మీ ఇంటి యజమాని లేదా పీజీ యజమాని పూర్తి పేరు ఏమిటి? | |
| Landlord address | Landlord address | యజమాని చిరునామా | What is your landlord’s address? If it is the same building, say “same”. | మీ ఇంటి యజమాని చిరునామా ఏమిటి? అదే భవనం అయితే “అదే” అని చెప్పండి. | |
| Deposit amount | Deposit amount | డిపాజిట్ మొత్తం | How much security deposit did you pay, in rupees? | మీరు ఎన్ని రూపాయలు సెక్యూరిటీ డిపాజిట్ కట్టారు? | |
| Date vacated | Date you moved out | ఇల్లు ఖాళీ చేసిన తేదీ | On what date did you move out? | మీరు ఏ తేదీన ఇల్లు ఖాళీ చేశారు? | |
| Pending since | Deposit due since | డిపాజిట్ ఎప్పటి నుంచి బాకీ | When was the deposit supposed to be returned? Or, for how long has it been pending? | డిపాజిట్ ఎప్పుడు తిరిగి ఇవ్వాల్సి ఉంది? లేదా ఎంత కాలంగా బాకీ ఉంది? | |

## 3. Plain-language summary of the notice (read aloud before consent)

Shown with the sample case values. This is the most important part: the citizen agrees to the notice based on this.

| Point | English | Telugu (draft) | OK? / correction |
|---|---|---|---|
| 1 | This is a legal notice from you, Priya Sharma, to your landlord Rajesh Gupta, at 8 Maitrivanam Road, Ameerpet, Hyderabad 500016. | ఇది మీ నుండి, ప్రియా శర్మ నుండి, మీ ఇంటి యజమాని రాజేష్ గుప్తాకు, 8 మైత్రివనం రోడ్, అమీర్‌పేట్, హైదరాబాద్ 500016 చిరునామాకు పంపే లీగల్ నోటీసు. | |
| 2 | It says that you paid a security deposit of ₹25,000 for Room 12, Shanti PG, Ameerpet, Hyderabad 500016, that you moved out on 15 September 2026, and that the deposit has not been returned. | మీరు రూమ్ 12, శాంతి పీజీ, అమీర్‌పేట్, హైదరాబాద్ 500016 కోసం ₹25,000 సెక్యూరిటీ డిపాజిట్ కట్టారని, 15 సెప్టెంబర్ 2026న ఇల్లు ఖాళీ చేశారని, ఆ డిపాజిట్ ఇంకా తిరిగి రాలేదని ఇందులో ఉంది. | |
| 3 | It asks the landlord to return ₹25,000. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court. | ఇందులో యజమానిని ₹25,000 తిరిగి ఇవ్వమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది. | |
| 4 | The landlord gets 15 days from receiving the notice to pay you. | నోటీసు అందిన తర్వాత డబ్బు తిరిగి ఇవ్వడానికి యజమానికి 15 రోజుల సమయం ఉంది. | |
| 5 | If the landlord does not pay within 15 days, you can file a case to get your money back. An advocate checks this notice before it is final. | 15 రోజుల్లో డబ్బు తిరిగి ఇవ్వకపోతే, మీ డబ్బు తిరిగి పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు. | |

## 4. Words Arzi listens for in Telugu

Arzi understands Telugu answers by looking for these words. Please add words people commonly say that are missing, and remove any that could mean something else in normal speech.

| Where | List | Telugu words | Missing / wrong? |
|---|---|---|---|
| Yes / no | `YES` | అవును, ఔను, అవునండి, సరే, సరి, సరైనది, సరిగ్గా, కరెక్ట్, ఓకే, హా | |
| Yes / no | `NO` | కాదు, కాదండి, లేదు, లేదండి, వద్దు, తప్పు, సరికాదు, సరి కాదు | |
| Problem type, emergency, language switch, consent, corrections | `EMERGENCY` | కాపాడండి, కొట్టాడు, కొట్టారు, కొట్టింది, కొడుతున్నాడు, దాడి, చంపుతా, చంపేస్తా, చంపుతాను, కత్తి, రక్తం, గాయం, హింస, ప్రమాదంలో, బెదిరింపు, బెదిరిస్తున్నాడు, బెదిరించాడు, కొడతాడు, కొడతారు, కొడుతున్నారు, కొడుతోంది | |
| Problem type, emergency, language switch, consent, corrections | `CYBER` | సైబర్, ఓటీపీ, ఆన్‌లైన్ మోసం, హ్యాక్ | |
| Problem type, emergency, language switch, consent, corrections | `LOAN` | అప్పు, అప్పుగా, లోన్, చేబదులు | |
| Problem type, emergency, language switch, consent, corrections | `PERSON` | స్నేహితుడు, స్నేహితుడికి, ఫ్రెండ్, బంధువు, అన్న, తమ్ముడు, పక్కింటి | |
| Problem type, emergency, language switch, consent, corrections | `GAVE` | ఇచ్చాను, ఇచ్చా, ఇచ్చిన | |
| Problem type, emergency, language switch, consent, corrections | `cheque` | చెక్ బౌన్స్ | |
| Problem type, emergency, language switch, consent, corrections | `property` | భూమి, ఆస్తి, స్థలం, ప్లాట్, బిల్డర్, కబ్జా | |
| Problem type, emergency, language switch, consent, corrections | `family` | విడాకులు, భర్త, భార్య, కట్నం, పెళ్లి, అత్తగారు | |
| Problem type, emergency, language switch, consent, corrections | `employment` | జీతం, ఉద్యోగం, కంపెనీ, బాస్ | |
| Problem type, emergency, language switch, consent, corrections | `consumer` | వినియోగదారు, వారంటీ, ఆర్డర్, డెలివరీ, షాప్, దుకాణం | |
| Problem type, emergency, language switch, consent, corrections | `CERTIFICATE` | ఆదాయ ధృవీకరణ, ఆదాయ సర్టిఫికెట్, కుల ధృవీకరణ, కుల సర్టిఫికెట్, నివాస ధృవీకరణ | |
| Problem type, emergency, language switch, consent, corrections | `DEPOSIT` | డిపాజిట్, డిపాజిట్టు, అడ్వాన్స్, అడ్వాన్సు, సెక్యూరిటీ, సెక్యూరిటీ డిపాజిట్ | |
| Problem type, emergency, language switch, consent, corrections | `DEPOSIT_LIKE` | అడ్వాన్స్ | |
| Problem type, emergency, language switch, consent, corrections | `LANDLORD` | యజమాని, ఇంటి యజమాని, ఓనర్, ఇంటి ఓనర్, అద్దె, పీజీ, హాస్టల్, రూమ్ | |
| Problem type, emergency, language switch, consent, corrections | `MONEY_BACK` | తిరిగి, ఇవ్వలేదు, ఇవ్వడం లేదు, డబ్బులు, డబ్బు | |
| Problem type, emergency, language switch, consent, corrections | `en` | ఇంగ్లీష్, ఇంగ్లీషు, ఇంగ్లీషులో | |
| Problem type, emergency, language switch, consent, corrections | `te` | తెలుగు, తెలుగులో | |
| Problem type, emergency, language switch, consent, corrections | `SWITCH_WORDS` | మాట్లాడు, మాట్లాడండి, చెప్పండి, భాష, భాషలో | |
| Problem type, emergency, language switch, consent, corrections | `CONSENT_AGREE` | అవును, అర్థమైంది, అంగీకరిస్తున్నాను, అంగీకరిస్తాను, సమ్మతమే, సరే, ఒప్పుకుంటున్నాను | |
| Problem type, emergency, language switch, consent, corrections | `CONSENT_NO` | లేదు, కాదు, వద్దు, కాలేదు, ఒప్పుకోను, అంగీకరించను | |
| Problem type, emergency, language switch, consent, corrections | `CONSENT_ENGLISH` | ఇంగ్లీష్, ఇంగ్లీషు, ఆంగ్లం | |
| Problem type, emergency, language switch, consent, corrections | `CONSENT_REPEAT` | మళ్ళీ, మళ్లీ, ఇంకోసారి, మరోసారి | |
| Problem type, emergency, language switch, consent, corrections | `name` | పేరు | |
| Problem type, emergency, language switch, consent, corrections | `address` | చిరునామా, అడ్రస్ | |
| Problem type, emergency, language switch, consent, corrections | `landlord` | యజమాని, ఓనర్ | |
| Problem type, emergency, language switch, consent, corrections | `amount` | మొత్తం, డబ్బు, రూపాయలు, డిపాజిట్ | |
| Problem type, emergency, language switch, consent, corrections | `movedOut` | ఖాళీ, వదిలిన, వదిలేసిన | |
| Problem type, emergency, language switch, consent, corrections | `due` | బాకీ, పెండింగ్, ఎప్పటి నుంచి | |
| Problem type, emergency, language switch, consent, corrections | `other` | వారి, అతని, ఆమె, స్నేహితుడు | |
| Problem type, emergency, language switch, consent, corrections | `given` | ఇచ్చిన, ఇచ్చాను | |
| Problem type, emergency, language switch, consent, corrections | `promise` | మాట, హామీ | |
| Problem type, emergency, language switch, consent, corrections | `payment` | నగదు, యూపీఐ, ఎలా | |
| Numbers | `1` | ఒకటి, ఒక, రెండు, మూడు, నాలుగు, ఐదు, అయిదు | |
| Numbers | `6` | ఆరు, ఏడు, ఎనిమిది, తొమ్మిది, పది | |
| Numbers | `11` | పదకొండు, పన్నెండు, పదమూడు, పద్నాలుగు, పదిహేను | |
| Numbers | `16` | పదహారు, పదిహేడు, పద్దెనిమిది, పందొమ్మిది | |
| Numbers | `20` | ఇరవై, ముప్పై, ముప్పయి, నలభై, నలబై, యాభై, యాబై | |
| Numbers | `60` | అరవై, డెబ్బై, ఎనభై, ఎనబై, తొంభై, తొంబై, ఒకటిన్నర, రెండున్నర | |
| Numbers | `100` | వంద, వందలు, వందల, నూరు | |
| Numbers | `1000` | వెయ్యి, వేలు, వేల | |
| Numbers | `100000` | లక్ష, లక్షలు, లక్షల | |
| Numbers | `10000000` | కోటి, కోట్లు, కోట్ల | |
| Numbers | `CONNECTORS` | మరియు | |
| Months and "ago / last month / yesterday" | `MONTH_WORDS` | జనవరి, ఫిబ్రవరి, ఫిబ్రవరీ, మార్చి, మార్చ్, ఏప్రిల్, ఏప్రిల, మే, జూన్, జూను, జూలై, జులై, ఆగస్టు, ఆగస్ట్, సెప్టెంబర్, సెప్టెంబరు, అక్టోబర్, అక్టోబరు, నవంబర్, నవంబరు, డిసెంబర్, డిసెంబరు | |
| Months and "ago / last month / yesterday" | `WEAK_MONTHS` | మే | |
| Months and "ago / last month / yesterday" | `AGO_WORDS` | క్రితం, ముందు | |
| Months and "ago / last month / yesterday" | `LAST_MONTH` | గత నెల, పోయిన నెల, పోయిన నెలలో, గత నెలలో | |
| Months and "ago / last month / yesterday" | `LAST_WEEK` | గత వారం, పోయిన వారం | |
| Months and "ago / last month / yesterday" | `TODAY` | ఈరోజు, ఇవాళ, ఈ రోజు | |
| Months and "ago / last month / yesterday" | `YESTERDAY` | నిన్న | |
| Days, weeks, months, years (word starts) | `day` | రోజు, రోజుల, దినాల | |
| Days, weeks, months, years (word starts) | `week` | వారం, వారాల, వారాలు | |
| Days, weeks, months, years (word starts) | `month` | నెల | |
| Days, weeks, months, years (word starts) | `year` | సంవత్సర, ఏడాది, ఏళ్ల | |
| "Same address" | `DEPOSIT_FIELDS` | మీ పూర్తి పేరు, మీ పూర్తి పేరు ఏమిటి?, అద్దె ఇంటి చిరునామా, మీరు అద్దెకు ఉన్న ఇల్లు లేదా పీజీ పూర్తి చిరునామా చెప్పండి., ఇంటి యజమాని పేరు, మీ ఇంటి యజమాని లేదా పీజీ యజమాని పూర్తి పేరు ఏమిటి?, యజమాని చిరునామా, మీ ఇంటి యజమాని చిరునామా ఏమిటి? అదే భవనం అయితే “అదే” అని చెప్పండి., డిపాజిట్ మొత్తం, మీరు ఎన్ని రూపాయలు సెక్యూరిటీ డిపాజిట్ కట్టారు?, ఇల్లు ఖాళీ చేసిన తేదీ, మీరు ఏ తేదీన ఇల్లు ఖాళీ చేశారు?, డిపాజిట్ ఎప్పటి నుంచి బాకీ, డిపాజిట్ ఎప్పుడు తిరిగి ఇవ్వాల్సి ఉంది? లేదా ఎంత కాలంగా బాకీ ఉంది? | |
| "Same address" | `LOAN_FIELDS` | మీ పూర్తి పేరు, మీ పూర్తి పేరు ఏమిటి?, మీ చిరునామా, మీ పూర్తి చిరునామా ఏమిటి?, అప్పు తీసుకున్నవారి పేరు, మీరు ఎవరికి డబ్బు అప్పుగా ఇచ్చారు? వారి పూర్తి పేరు ఏమిటి?, అప్పు తీసుకున్నవారి చిరునామా, వారి చిరునామా ఏమిటి? మీ చిరునామాయే అయితే “అదే” అని చెప్పండి., అప్పుగా ఇచ్చిన మొత్తం, మీరు ఎన్ని రూపాయలు అప్పుగా ఇచ్చారు?, డబ్బు ఇచ్చిన తేదీ, మీరు ఏ తేదీన డబ్బు ఇచ్చారు?, తిరిగి ఇస్తానన్న తేదీ, వారు ఏ తేదీలోగా తిరిగి ఇస్తామని మాట ఇచ్చారు? తేదీ ఏదీ చెప్పకపోతే “తేదీ లేదు” అని చెప్పండి., డబ్బు ఎలా ఇచ్చారు, మీరు డబ్బు ఎలా ఇచ్చారు: నగదుగా, యూపీఐ ద్వారా, లేదా బ్యాంక్ ట్రాన్స్‌ఫర్? | |
| "Same address" | `SAME_ADDRESS_WORDS` | అదే, అదే చిరునామా, సేమ్ | |

## 5. Sample case (what "Try a sample case" types in Telugu)

1. నేను రెండు నెలల క్రితం పీజీ ఖాళీ చేశాను కానీ యజమాని నా సెక్యూరిటీ డిపాజిట్ తిరిగి ఇవ్వలేదు
2. అవును
3. నా పేరు ప్రియా శర్మ
4. అవును
5. రూమ్ 12, శాంతి పీజీ, అమీర్‌పేట్, హైదరాబాద్ 500016
6. రాజేష్ గుప్తా
7. అవును
8. 8 మైత్రివనం రోడ్, అమీర్‌పేట్, హైదరాబాద్ 500016
9. ఇరవై ఐదు వేల రూపాయలు
10. అవును
11. 15 సెప్టెంబర్ 2026
12. అవును
13. 30 సెప్టెంబర్ 2026
14. అవును
15. అవును, అన్నీ సరిగ్గా ఉన్నాయి

## 6. What to test on the phone

1. Open <https://arzi-2p1d.onrender.com/> in **Chrome on Android**. Choose **తెలుగు**.
2. **Voice output:** tap the mic. Do you *hear* Arzi in Telugu? Many phones have no Telugu voice: then the text is shown highlighted instead. Note which phone/Android version and what happened. (Phone settings → Text-to-speech → Google → install Telugu voice data improves this.)
3. **Full interview by voice:** say a real deposit problem in your own words, then answer all 7 questions. For each answer note: what you said, what Arzi heard (shown on screen), and whether it understood first time. Try names, a Hyderabad address, an amount in words ("ఇరవై ఐదు వేలు"), a date ("సెప్టెంబర్ 15"), and "రెండు నెలలుగా".
4. **Read-back:** is every number and date read correctly, digit by digit?
5. **Corrections:** at the summary say "మొత్తం మార్చండి" and fix the amount.
6. **Mixed speech:** answer some questions in Telugu-English mix ("deposit ఇవ్వలేదు").
7. **Errors:** stay silent for 8 s; speak with TV noise; say "తెలుగులో మాట్లాడండి" while in English; say something about violence (it must show 112).
8. **Consent:** after approval (use the advocate desk with PIN 1234, or "Skip to an approved document"), listen to the 5 points and say "అవును, నాకు అర్థమైంది, నేను అంగీకరిస్తున్నాను". Check the recording plays in My documents.
9. **PDF:** download it. Is the Telugu summary readable (no boxes, no broken letters)?
10. Send back: this sheet with corrections, plus a short list of exact phrases Arzi failed to understand.
