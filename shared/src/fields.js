// The facts Arzi collects for each notice it can draft, in the order it asks.
//   deposit — security deposit not returned by a landlord / PG owner (7 facts)
//   loan    — money lent and not returned (8 facts)
// Field ids are unique across kinds, so getField(id) works for any document.
// `type` decides which parser reads the answer and how it is shown and read back.
// `advocateLabel` is the wording on the advocate's desk; `label` is the citizen's.
// Telugu (te) text was checked by a Telugu speaker (docs/telugu-review.md).
import { FAMILIES } from './families/index.js';

export const DEPOSIT_FIELDS = [
  {
    id: 'tenantName',
    type: 'name',
    advocateLabel: 'Tenant name',
    label: { en: 'Your full name', hi: 'आपका पूरा नाम', mr: 'तुमचे पूर्ण नाव', te: 'మీ పూర్తి పేరు' },
    question: {
      en: 'What is your full name?',
      hi: 'आपका पूरा नाम क्या है?',
      mr: 'तुमचे पूर्ण नाव काय आहे?',
      te: 'మీ పూర్తి పేరు ఏమిటి?',
    },
  },
  {
    id: 'tenantAddress',
    type: 'address',
    advocateLabel: 'Tenant address',
    label: { en: 'Address of the rented place', hi: 'किराए के घर का पता', mr: 'भाड्याच्या घराचा पत्ता', te: 'అద్దె ఇంటి చిరునామా' },
    question: {
      en: 'What is the full address of the house or PG you rented?',
      hi: 'जिस घर या पीजी में आप किराए पर रहते थे, उसका पूरा पता बताइए।',
      mr: 'तुम्ही भाड्याने राहत होता त्या घराचा किंवा पीजीचा पूर्ण पत्ता सांगा.',
      te: 'మీరు అద్దెకు ఉన్న ఇల్లు లేదా పీజీ పూర్తి చిరునామా చెప్పండి.',
    },
  },
  {
    id: 'landlordName',
    type: 'name',
    advocateLabel: 'Landlord name',
    label: { en: 'Landlord / owner name', hi: 'मकान मालिक का नाम', mr: 'घरमालकाचे नाव', te: 'ఇంటి యజమాని పేరు' },
    question: {
      en: 'What is the full name of your landlord or PG owner?',
      hi: 'आपके मकान मालिक या पीजी मालिक का पूरा नाम क्या है?',
      mr: 'तुमच्या घरमालकाचे किंवा पीजी मालकाचे पूर्ण नाव काय आहे?',
      te: 'మీ ఇంటి యజమాని లేదా పీజీ యజమాని పూర్తి పేరు ఏమిటి?',
    },
  },
  {
    id: 'landlordAddress',
    type: 'address',
    sameAs: 'tenantAddress', // "same" → the tenant's address
    advocateLabel: 'Landlord address',
    label: { en: 'Landlord address', hi: 'मकान मालिक का पता', mr: 'घरमालकाचा पत्ता', te: 'యజమాని చిరునామా' },
    question: {
      en: 'What is your landlord’s address? If it is the same building, say “same”.',
      hi: 'मकान मालिक का पता क्या है? अगर वही इमारत है तो “वही” बोलिए।',
      mr: 'घरमालकाचा पत्ता काय आहे? तीच इमारत असेल तर “तोच” म्हणा.',
      te: 'మీ ఇంటి యజమాని చిరునామా ఏమిటి? అదే భవనం అయితే “అదే” అని చెప్పండి.',
    },
  },
  {
    id: 'depositAmount',
    type: 'amount',
    advocateLabel: 'Deposit amount',
    label: { en: 'Deposit amount', hi: 'जमा राशि (डिपॉज़िट)', mr: 'अनामत रक्कम', te: 'డిపాజిట్ మొత్తం' },
    question: {
      en: 'How much security deposit did you pay, in rupees?',
      hi: 'आपने कितने रुपये सिक्योरिटी डिपॉज़िट दिया था?',
      mr: 'तुम्ही किती रुपये अनामत रक्कम दिली होती?',
      te: 'మీరు ఎన్ని రూపాయలు సెక్యూరిటీ డిపాజిట్ కట్టారు?',
    },
  },
  {
    id: 'movedOutDate',
    type: 'date',
    advocateLabel: 'Date vacated',
    label: { en: 'Date you moved out', hi: 'घर छोड़ने की तारीख', mr: 'घर सोडल्याची तारीख', te: 'ఇల్లు ఖాళీ చేసిన తేదీ' },
    question: {
      en: 'On what date did you move out?',
      hi: 'आपने किस तारीख को घर छोड़ा?',
      mr: 'तुम्ही कोणत्या तारखेला घर सोडले?',
      te: 'మీరు ఏ తేదీన ఇల్లు ఖాళీ చేశారు?',
    },
  },
  {
    id: 'dueDate',
    type: 'pending',
    advocateLabel: 'Pending since',
    label: { en: 'Deposit due since', hi: 'डिपॉज़िट कब से बाकी है', mr: 'रक्कम कधीपासून बाकी आहे', te: 'డిపాజిట్ ఎప్పటి నుంచి బాకీ' },
    question: {
      en: 'When was the deposit supposed to be returned? Or, for how long has it been pending?',
      hi: 'डिपॉज़िट कब तक लौटाना था? या कितने समय से बाकी है?',
      mr: 'अनामत रक्कम कधीपर्यंत परत मिळायला हवी होती? किंवा किती दिवसांपासून बाकी आहे?',
      te: 'డిపాజిట్ ఎప్పుడు తిరిగి ఇవ్వాల్సి ఉంది? లేదా ఎంత కాలంగా బాకీ ఉంది?',
    },
  },
];

// Money lent and not returned (added 2026-11-28; Telugu lines need the review).
export const LOAN_FIELDS = [
  {
    id: 'lenderName',
    type: 'name',
    advocateLabel: 'Lender name',
    label: { en: 'Your full name', hi: 'आपका पूरा नाम', mr: 'तुमचे पूर्ण नाव', te: 'మీ పూర్తి పేరు' },
    question: {
      en: 'What is your full name?',
      hi: 'आपका पूरा नाम क्या है?',
      mr: 'तुमचे पूर्ण नाव काय आहे?',
      te: 'మీ పూర్తి పేరు ఏమిటి?',
    },
  },
  {
    id: 'lenderAddress',
    type: 'address',
    advocateLabel: 'Lender address',
    label: { en: 'Your address', hi: 'आपका पता', mr: 'तुमचा पत्ता', te: 'మీ చిరునామా' },
    question: {
      en: 'What is your full address?',
      hi: 'आपका पूरा पता क्या है?',
      mr: 'तुमचा पूर्ण पत्ता काय आहे?',
      te: 'మీ పూర్తి చిరునామా ఏమిటి?',
    },
  },
  {
    id: 'borrowerName',
    type: 'name',
    advocateLabel: 'Borrower name',
    label: { en: 'Borrower’s name', hi: 'उधार लेने वाले का नाम', mr: 'उसने पैसे घेणाऱ्याचे नाव', te: 'అప్పు తీసుకున్నవారి పేరు' },
    question: {
      en: 'What is the full name of the person you lent the money to?',
      hi: 'आपने जिसे पैसे उधार दिए, उनका पूरा नाम क्या है?',
      mr: 'तुम्ही ज्यांना पैसे उसने दिले, त्यांचे पूर्ण नाव काय आहे?',
      te: 'మీరు ఎవరికి డబ్బు అప్పుగా ఇచ్చారు? వారి పూర్తి పేరు ఏమిటి?',
    },
  },
  {
    id: 'borrowerAddress',
    type: 'address',
    sameAs: 'lenderAddress',
    advocateLabel: 'Borrower address',
    label: { en: 'Borrower’s address', hi: 'उधार लेने वाले का पता', mr: 'उसने पैसे घेणाऱ्याचा पत्ता', te: 'అప్పు తీసుకున్నవారి చిరునామా' },
    question: {
      en: 'What is their address? If it is the same as yours, say “same”.',
      hi: 'उनका पता क्या है? अगर आपका ही पता है तो “वही” बोलिए।',
      mr: 'त्यांचा पत्ता काय आहे? तुमचाच पत्ता असेल तर “तोच” म्हणा.',
      te: 'వారి చిరునామా ఏమిటి? మీ చిరునామాయే అయితే “అదే” అని చెప్పండి.',
    },
  },
  {
    id: 'loanAmount',
    type: 'amount',
    advocateLabel: 'Amount lent',
    label: { en: 'Amount lent', hi: 'उधार दी गई रकम', mr: 'उसनी दिलेली रक्कम', te: 'అప్పుగా ఇచ్చిన మొత్తం' },
    question: {
      en: 'How much money did you lend, in rupees?',
      hi: 'आपने कितने रुपये उधार दिए थे?',
      mr: 'तुम्ही किती रुपये उसने दिले होते?',
      te: 'మీరు ఎన్ని రూపాయలు అప్పుగా ఇచ్చారు?',
    },
  },
  {
    id: 'loanDate',
    type: 'date',
    advocateLabel: 'Date given',
    label: { en: 'Date you gave the money', hi: 'पैसे देने की तारीख', mr: 'पैसे दिल्याची तारीख', te: 'డబ్బు ఇచ్చిన తేదీ' },
    question: {
      en: 'On what date did you give the money?',
      hi: 'आपने किस तारीख को पैसे दिए थे?',
      mr: 'तुम्ही कोणत्या तारखेला पैसे दिले होते?',
      te: 'మీరు ఏ తేదీన డబ్బు ఇచ్చారు?',
    },
  },
  {
    id: 'promisedDate',
    type: 'promise',
    advocateLabel: 'Promised return',
    label: { en: 'Promised return date', hi: 'लौटाने की तय तारीख', mr: 'परत करण्याची ठरलेली तारीख', te: 'తిరిగి ఇస్తానన్న తేదీ' },
    question: {
      en: 'By what date did they promise to return it? If no date was fixed, say “no date”.',
      hi: 'उन्होंने किस तारीख तक पैसे लौटाने का वादा किया था? अगर कोई तारीख तय नहीं हुई थी तो “कोई तारीख नहीं” बोलिए।',
      mr: 'त्यांनी कोणत्या तारखेपर्यंत पैसे परत करण्याचे वचन दिले होते? तारीख ठरली नसेल तर “तारीख नाही” म्हणा.',
      te: 'వారు ఏ తేదీలోగా తిరిగి ఇస్తామని మాట ఇచ్చారు? తేదీ ఏదీ చెప్పకపోతే “తేదీ లేదు” అని చెప్పండి.',
    },
  },
  {
    id: 'paymentMode',
    type: 'payment',
    advocateLabel: 'Paid by',
    label: { en: 'How you gave the money', hi: 'पैसे कैसे दिए', mr: 'पैसे कसे दिले', te: 'డబ్బు ఎలా ఇచ్చారు' },
    question: {
      en: 'How did you give the money: cash, UPI, or bank transfer?',
      hi: 'आपने पैसे कैसे दिए थे: नकद, यूपीआई, या बैंक ट्रांसफ़र?',
      mr: 'तुम्ही पैसे कसे दिले होते: रोख, यूपीआय, की बँक ट्रान्सफर?',
      te: 'మీరు డబ్బు ఎలా ఇచ్చారు: నగదుగా, యూపీఐ ద్వారా, లేదా బ్యాంక్ ట్రాన్స్‌ఫర్?',
    },
  },
];

// Back-compat: FIELDS is the deposit notice's list.
export const FIELDS = DEPOSIT_FIELDS;

// The notices Arzi can draft (lane 1). `roles` names the fields every screen needs
// (who sends it, to whom, how much), so lists and titles work for any kind.
export const NOTICE_KINDS = {
  deposit: {
    docKind: 'deposit_notice',
    fields: DEPOSIT_FIELDS,
    roles: { fromName: 'tenantName', fromAddress: 'tenantAddress', toName: 'landlordName', toAddress: 'landlordAddress', amount: 'depositAmount' },
  },
  loan: {
    docKind: 'loan_notice',
    fields: LOAN_FIELDS,
    roles: { fromName: 'lenderName', fromAddress: 'lenderAddress', toName: 'borrowerName', toAddress: 'borrowerAddress', amount: 'loanAmount' },
  },
};
// Families defined as data files (shared/src/families/): e.g. 'owed' (money owed).
for (const f of FAMILIES) NOTICE_KINDS[f.id] = { docKind: f.docKind, fields: f.fields, roles: f.roles, family: f };
export const KIND_IDS = Object.keys(NOTICE_KINDS);
const kindInfo = (kind) => NOTICE_KINDS[kind] ?? NOTICE_KINDS.deposit;
export const fieldsFor = (kind) => kindInfo(kind).fields;
export const kindFromDocKind = (docKind) => KIND_IDS.find((k) => NOTICE_KINDS[k].docKind === docKind) ?? 'deposit';
export const docKindFor = (kind) => kindInfo(kind).docKind;

// { fromName, fromAddress, toName, toAddress, amount } for any kind of notice.
export function noticeParties(kind, fields = {}) {
  const r = kindInfo(kind).roles;
  return {
    fromName: fields[r.fromName]?.text ?? '',
    fromAddress: fields[r.fromAddress]?.text ?? '',
    toName: fields[r.toName]?.text ?? '',
    toAddress: fields[r.toAddress]?.text ?? '',
    amount: fields[r.amount]?.amount ?? null,
  };
}

const ALL_FIELDS = [...DEPOSIT_FIELDS, ...LOAN_FIELDS, ...FAMILIES.flatMap((f) => f.fields)];
// Every docKind that is a notice (for SQL lists): 'deposit_notice', 'loan_notice', …
export const NOTICE_DOC_KINDS = Object.values(NOTICE_KINDS).map((k) => k.docKind);
export const FIELD_IDS = DEPOSIT_FIELDS.map((f) => f.id);
export const getField = (id) => ALL_FIELDS.find((f) => f.id === id) ?? null;

// Words meaning "same as my address" for the landlord-address question.
export const SAME_ADDRESS_WORDS = [
  'same', 'same address', 'wahi', 'vahi', 'वही', 'वही पता', 'तोच', 'तेच', 'सेम', 'అదే', 'అదే చిరునామా', 'సేమ్',
  'ಅದೇ', 'ಅದೆ', 'ಅದೇ ವಿಳಾಸ', 'ಅದೆ ವಿಳಾಸ', // Kannada (Beta)
];
