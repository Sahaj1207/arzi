// The "money lent, not returned" notice (added 2026-11-28). Same rules as the
// deposit notice: sent by the lender in their own name, 15 days to pay, claims the
// amount lent only and reserves interest and legal costs. Plus the plain-language
// summary in the citizen's language (5 points; a 6th for extra facts from the story).
import { formatINR, formatDate, amountInWordsEn } from '../index.js';

export const DAYS_TO_PAY = 15;

const on = ({ iso, precision }, lang = 'en') =>
  precision === 'month' ? `in ${formatDate(iso, lang, 'month')}` : `on ${formatDate(iso, lang)}`;

const PAID_BY_EN = { cash: 'in cash', upi: 'through UPI', bank: 'by bank transfer', cheque: 'by cheque' };

export function buildLoanNotice(fields, { today = new Date(), facts = [] } = {}) {
  const lender = fields.lenderName.text;
  const lenderAddress = fields.lenderAddress.text;
  const borrower = fields.borrowerName.text;
  const borrowerAddress = fields.borrowerAddress.text;
  const money = `${formatINR(fields.loanAmount.amount)} (Rupees ${amountInWordsEn(fields.loanAmount.amount)} only)`;
  const dated = formatDate(today.toISOString().slice(0, 10), 'en');
  const promise = fields.promisedDate;
  const sentence = (s) => s.trim().replace(/[.\s]*$/, '.');

  const paragraphs = [
    `I, ${lender}, residing at ${lenderAddress}, lent you a sum of ${money} ${on(fields.loanDate)}, ${PAID_BY_EN[fields.paymentMode.mode]}, as a friendly loan.`,
    promise.kind === 'date'
      ? `You promised to return the said amount to me ${promise.precision === 'month' ? 'by' : 'on or before'} ${formatDate(promise.iso, 'en', promise.precision)}.`
      : 'No date was fixed for repayment, and the said amount is therefore repayable to me on demand. I have asked you to return it.',
    'Despite my requests, you have not returned the said amount to me till date.',
    ...(facts.length ? [`I further state that: ${facts.map((x) => sentence(x.en)).join(' ')}`] : []),
    // Never claims "no lawful reason": Arzi does not ask about part payments or disputes.
    `If you dispute the said amount or any part of it, I call upon you to state your reasons in writing, with supporting documents, within ${DAYS_TO_PAY} (fifteen) days from the date of receipt of this notice. Failing this, the full amount is payable to me.`,
    `I therefore call upon you to pay me the sum of ${money} within ${DAYS_TO_PAY} (fifteen) days from the date of receipt of this notice.`,
    `Please take notice that if you fail to pay the said amount within ${DAYS_TO_PAY} days, I shall be constrained to initiate appropriate legal proceedings against you for its recovery, entirely at your risk as to costs and consequences. I reserve my right to claim interest and the costs of legal proceedings in such proceedings.`,
  ];

  return [
    'LEGAL NOTICE',
    'Demand for repayment of money lent',
    '',
    `Date: ${dated}`,
    '',
    'From:',
    lender,
    lenderAddress,
    '',
    'To:',
    borrower,
    borrowerAddress,
    '',
    `Subject: Legal notice for repayment of ${money} lent to you`,
    '',
    'Sir/Madam,',
    '',
    ...paragraphs.flatMap((p, i) => [`${i + 1}. ${p}`, '']),
    'Yours faithfully,',
    '',
    lender,
    '(Lender)',
  ].join('\n');
}

// ---------- plain-language summary ----------
const PAID_BY = {
  en: PAID_BY_EN,
  hi: { cash: 'नकद', upi: 'यूपीआई से', bank: 'बैंक ट्रांसफ़र से', cheque: 'चेक से' },
  mr: { cash: 'रोख', upi: 'यूपीआयद्वारे', bank: 'बँक ट्रान्सफरद्वारे', cheque: 'चेकद्वारे' },
  te: { cash: 'నగదుగా', upi: 'యూపీఐ ద్వారా', bank: 'బ్యాంక్ ట్రాన్స్‌ఫర్ ద్వారా', cheque: 'చెక్ ద్వారా' },
};
const PROMISE = {
  en: (d) => (d ? `and they promised to return it by ${d}` : 'with no fixed date to return it'),
  hi: (d) => (d ? `उन्होंने ${d} तक लौटाने का वादा किया था` : 'लौटाने की कोई तारीख तय नहीं हुई थी'),
  mr: (d) => (d ? `त्यांनी ${d} पर्यंत परत करण्याचे वचन दिले होते` : 'परत करण्याची तारीख ठरली नव्हती'),
  te: (d) => (d ? `వారు ${d}లోగా తిరిగి ఇస్తామని మాట ఇచ్చారని` : 'తిరిగి ఇచ్చే తేదీ నిర్ణయించలేదని'),
};

const TEMPLATES = {
  en: (f) => [
    `This is a legal notice from you, ${f.from}, to ${f.to}, at ${f.toAddress}.`,
    `It says that you lent ${f.amount} to them on ${f.given}, ${f.paidBy}, ${f.promise}, and that the money has not been returned.`,
    `It asks them to return ${f.amount}. It does not ask for anything more now, but it keeps your right to ask for interest and legal costs later, if you go to court.`,
    `They get ${DAYS_TO_PAY} days from receiving the notice to pay you.`,
    `If they do not pay within ${DAYS_TO_PAY} days, you can file a case to get your money back. An advocate checks this notice before it is final.`,
  ],
  hi: (f) => [
    `यह आपकी, ${f.from} की ओर से, ${f.to} को, पता ${f.toAddress} पर, भेजा जाने वाला लीगल नोटिस है।`,
    `इसमें लिखा है कि आपने ${f.given} को ${f.paidBy} ${f.amount} उधार दिए थे, ${f.promise}, और पैसे अभी तक वापस नहीं मिले।`,
    `इसमें उनसे ${f.amount} लौटाने को कहा गया है। अभी इससे ज़्यादा कुछ नहीं माँगा गया है, लेकिन अगर आप कोर्ट जाते हैं तो बाद में ब्याज और कानूनी खर्च माँगने का आपका हक़ बना रहता है।`,
    `नोटिस मिलने के बाद उनके पास पैसे लौटाने के लिए ${DAYS_TO_PAY} दिन हैं।`,
    `अगर ${DAYS_TO_PAY} दिनों में पैसे नहीं लौटाए गए, तो आप पैसे वापस पाने के लिए केस कर सकते हैं। यह नोटिस पक्का होने से पहले एक वकील इसे जाँचते हैं।`,
  ],
  mr: (f) => [
    `ही तुमच्याकडून, ${f.from} यांच्याकडून, ${f.to} यांना, ${f.toAddress} या पत्त्यावर पाठवायची कायदेशीर नोटीस आहे.`,
    `यात लिहिले आहे की तुम्ही ${f.given} रोजी ${f.paidBy} ${f.amount} उसने दिले होते, ${f.promise}, आणि ते पैसे अजून परत मिळालेले नाहीत.`,
    `यात त्यांच्याकडे ${f.amount} परत करण्याची मागणी केली आहे. सध्या यापेक्षा जास्त काही मागितलेले नाही, पण तुम्ही कोर्टात गेलात तर नंतर व्याज आणि कायदेशीर खर्च मागण्याचा तुमचा हक्क राखून ठेवला आहे.`,
    `नोटीस मिळाल्यापासून त्यांच्याकडे पैसे परत करण्यासाठी ${DAYS_TO_PAY} दिवस आहेत.`,
    `${DAYS_TO_PAY} दिवसांत पैसे परत न केल्यास, तुम्ही पैसे परत मिळवण्यासाठी केस दाखल करू शकता. ही नोटीस अंतिम होण्यापूर्वी एक वकील ती तपासतात.`,
  ],
  te: (f) => [
    `ఇది మీ నుండి, ${f.from} నుండి, ${f.to}కు, ${f.toAddress} చిరునామాకు పంపే లీగల్ నోటీసు.`,
    `మీరు ${f.given}న ${f.paidBy} ${f.amount} అప్పుగా ఇచ్చారని, ${f.promise}, ఆ డబ్బు ఇంకా తిరిగి రాలేదని ఇందులో ఉంది.`,
    `ఇందులో వారిని ${f.amount} తిరిగి ఇవ్వమని అడిగారు. ప్రస్తుతం ఇంతకంటే ఎక్కువ ఏమీ అడగలేదు, కానీ మీరు కోర్టుకు వెళ్తే తర్వాత వడ్డీ, న్యాయ ఖర్చులు అడిగే హక్కు మీకు ఉంటుంది.`,
    `నోటీసు అందిన తర్వాత డబ్బు తిరిగి ఇవ్వడానికి వారికి ${DAYS_TO_PAY} రోజుల సమయం ఉంది.`,
    `${DAYS_TO_PAY} రోజుల్లో డబ్బు తిరిగి ఇవ్వకపోతే, మీ డబ్బు తిరిగి పొందడానికి మీరు కేసు వేయవచ్చు. ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు.`,
  ],
};

export function loanSummaryPoints(fields, lang) {
  const l = TEMPLATES[lang] ? lang : 'en';
  const p = fields.promisedDate;
  return TEMPLATES[l]({
    from: fields.lenderName.text,
    to: fields.borrowerName.text,
    toAddress: fields.borrowerAddress.text,
    amount: formatINR(fields.loanAmount.amount),
    given: formatDate(fields.loanDate.iso, l, fields.loanDate.precision),
    paidBy: PAID_BY[l][fields.paymentMode.mode],
    promise: PROMISE[l](p.kind === 'date' ? formatDate(p.iso, l, p.precision) : null),
  });
}
