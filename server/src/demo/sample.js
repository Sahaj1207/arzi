// Demo data, because the Render free tier wipes the database on every restart.
//
//   seedDemoData()   on every startup: puts sample cases on the advocate desk
//                    (deposit waiting for review, deposit approved, money-lent waiting
//                    for review, one consultation request),
//                    only if they are not there yet.
//   /api/demo/sample          "Skip to approved document": a sample notice in the
//                             visitor's own history, already approved.
//   /api/documents/:id/demo-approve   the demo advocate approves a sample case
//                             (used by "Try a sample case" after the scripted interview).
// The demo advocate itself needs no data: it is the PIN + name in config.js.
import { Router } from 'express';
import { LANGUAGES, INTERVIEW_READY_BETA, familyFor } from '@arzi/shared';
import { autoApprove } from '../queue.js';
import { seedAccounts, systemAccount } from '../auth/accounts.js';
import { createDocument, serializeDocument, getDocumentRow } from '../routes/documents.js';
import { buildConsultSummary, saveConsultation } from '../routes/consultations.js';

// The same story in each language. Dates are fixed and in the past.
const COMMON = {
  depositAmount: { amount: 25000 },
  movedOutDate: { iso: '2026-09-15', precision: 'day' },
  dueDate: { kind: 'date', iso: '2026-09-30', precision: 'day' },
};
export const SAMPLE = {
  en: {
    problem: 'I left my PG two months ago but the owner has not returned my security deposit.',
    fields: {
      tenantName: { text: 'Priya Sharma' },
      tenantAddress: { text: 'Room 12, Shanti PG, Kothrud, Pune 411038' },
      landlordName: { text: 'Rajesh Gupta' },
      landlordAddress: { text: '8 Paud Road, Kothrud, Pune 411038' },
      ...COMMON,
    },
  },
  hi: {
    problem: 'मैंने दो महीने पहले पीजी छोड़ दिया लेकिन मालिक ने मेरा सिक्योरिटी डिपॉज़िट वापस नहीं किया।',
    fields: {
      tenantName: { text: 'प्रिया शर्मा' },
      tenantAddress: { text: 'कमरा 12, शांति पीजी, कोथरूड, पुणे 411038' },
      landlordName: { text: 'राजेश गुप्ता' },
      landlordAddress: { text: '8 पौड रोड, कोथरूड, पुणे 411038' },
      ...COMMON,
    },
  },
  mr: {
    problem: 'मी दोन महिन्यांपूर्वी पीजी सोडली पण मालकाने माझी अनामत रक्कम परत दिली नाही.',
    fields: {
      tenantName: { text: 'प्रिया शर्मा' },
      tenantAddress: { text: 'खोली 12, शांती पीजी, कोथरूड, पुणे 411038' },
      landlordName: { text: 'राजेश गुप्ता' },
      landlordAddress: { text: '8 पौड रोड, कोथरूड, पुणे 411038' },
      ...COMMON,
    },
  },
};

// Telugu sample (draft, awaiting review): the same story, set in Hyderabad.
SAMPLE.te = {
  problem: 'నేను రెండు నెలల క్రితం పీజీ ఖాళీ చేశాను కానీ యజమాని నా సెక్యూరిటీ డిపాజిట్ తిరిగి ఇవ్వలేదు.',
  fields: {
    tenantName: { text: 'ప్రియా శర్మ' },
    tenantAddress: { text: 'రూమ్ 12, శాంతి పీజీ, అమీర్‌పేట్, హైదరాబాద్ 500016' },
    landlordName: { text: 'రాజేష్ గుప్తా' },
    landlordAddress: { text: '8 మైత్రివనం రోడ్, అమీర్‌పేట్, హైదరాబాద్ 500016' },
    ...COMMON,
  },
};

// Kannada sample (Beta, not yet checked by a Kannada speaker): the same story, in Bengaluru.
SAMPLE.kn = {
  problem: 'ನಾನು ಎರಡು ತಿಂಗಳ ಹಿಂದೆ ಪಿಜಿ ಖಾಲಿ ಮಾಡಿದೆ ಆದರೆ ಮಾಲೀಕರು ನನ್ನ ಸೆಕ್ಯುರಿಟಿ ಡೆಪಾಸಿಟ್ ಹಿಂದಿರುಗಿಸಿಲ್ಲ.',
  fields: {
    tenantName: { text: 'ಪ್ರಿಯಾ ಶರ್ಮಾ' },
    tenantAddress: { text: 'ರೂಮ್ 12, ಶಾಂತಿ ಪಿಜಿ, ಜಯನಗರ, ಬೆಂಗಳೂರು 560041' },
    landlordName: { text: 'ರಾಜೇಶ್ ಗುಪ್ತಾ' },
    landlordAddress: { text: '8 ಮಾರೇನಹಳ್ಳಿ ರಸ್ತೆ, ಜಯನಗರ, ಬೆಂಗಳೂರು 560041' },
    ...COMMON,
  },
};

// Money lent, not returned: Amit lent Suresh ₹50,000 by UPI on 10 June 2026,
// to be returned by 10 August 2026. Same story in every language.
const LOAN_COMMON = {
  loanAmount: { amount: 50000 },
  loanDate: { iso: '2026-06-10', precision: 'day' },
  promisedDate: { kind: 'date', iso: '2026-08-10', precision: 'day' },
  paymentMode: { mode: 'upi' },
};
export const LOAN_SAMPLE = {
  en: {
    problem: 'I gave my friend Suresh fifty thousand rupees five months ago and he has not returned it.',
    fields: {
      lenderName: { text: 'Amit Verma' },
      lenderAddress: { text: 'Flat 7, Green Park Society, Baner, Pune 411045' },
      borrowerName: { text: 'Suresh Patil' },
      borrowerAddress: { text: '22 MG Road, Camp, Pune 411001' },
      ...LOAN_COMMON,
    },
  },
  hi: {
    problem: 'मैंने पाँच महीने पहले अपने दोस्त सुरेश को पचास हज़ार रुपये उधार दिए थे, उसने अब तक वापस नहीं किए।',
    fields: {
      lenderName: { text: 'अमित वर्मा' },
      lenderAddress: { text: 'फ्लैट 7, ग्रीन पार्क सोसाइटी, बानेर, पुणे 411045' },
      borrowerName: { text: 'सुरेश पाटिल' },
      borrowerAddress: { text: '22 एमजी रोड, कैंप, पुणे 411001' },
      ...LOAN_COMMON,
    },
  },
  mr: {
    problem: 'मी पाच महिन्यांपूर्वी माझ्या मित्राला, सुरेशला, पन्नास हजार रुपये उसने दिले होते, त्याने अजून परत दिले नाहीत.',
    fields: {
      lenderName: { text: 'अमित वर्मा' },
      lenderAddress: { text: 'फ्लॅट 7, ग्रीन पार्क सोसायटी, बाणेर, पुणे 411045' },
      borrowerName: { text: 'सुरेश पाटील' },
      borrowerAddress: { text: '22 एमजी रोड, कॅम्प, पुणे 411001' },
      ...LOAN_COMMON,
    },
  },
  te: {
    problem: 'నేను ఐదు నెలల క్రితం నా స్నేహితుడు సురేష్‌కు యాభై వేల రూపాయలు అప్పుగా ఇచ్చాను, అతను ఇంకా తిరిగి ఇవ్వలేదు.',
    fields: {
      lenderName: { text: 'అమిత్ వర్మ' },
      lenderAddress: { text: 'ఫ్లాట్ 7, గ్రీన్ పార్క్ సొసైటీ, మాదాపూర్, హైదరాబాద్ 500081' },
      borrowerName: { text: 'సురేష్ పాటిల్' },
      borrowerAddress: { text: '22 ఎంజీ రోడ్, సికింద్రాబాద్ 500003' },
      ...LOAN_COMMON,
    },
  },
};

const SEED_USER = 'sample-citizen-seed';
// Sample cases are approved by the system account (no login), audited as automatic,
// and say so on the document: never "Reviewed by Advocate".
function approveAsDemoAdvocate(id) {
  autoApprove(id, systemAccount());
}

export async function seedDemoData() {
  seedAccounts(); // the system account must exist before a sample is approved
  let added = 0;
  if (!getDocumentRow('sample-seed-pending-hi')) {
    await createDocument({ id: 'sample-seed-pending-hi', userId: SEED_USER, lang: 'hi', isSample: true, ...SAMPLE.hi });
    added++;
  }
  if (!getDocumentRow('sample-seed-approved-mr')) {
    await createDocument({ id: 'sample-seed-approved-mr', userId: SEED_USER, lang: 'mr', isSample: true, ...SAMPLE.mr });
    approveAsDemoAdvocate('sample-seed-approved-mr');
    added++;
  }
  if (!getDocumentRow('sample-seed-loan-en')) {
    await createDocument({ id: 'sample-seed-loan-en', userId: SEED_USER, lang: 'en', kind: 'loan', isSample: true, ...LOAN_SAMPLE.en });
    added++;
  }
  if (!getDocumentRow('sample-seed-owed-en')) {
    const owed = familyFor('owed').sample.en;
    await createDocument({ id: 'sample-seed-owed-en', userId: SEED_USER, lang: 'en', kind: 'owed', isSample: true, ...owed });
    added++;
  }
  if (!getDocumentRow('sample-seed-affidavit-hi')) {
    // Affidavit: a name affidavit in Hindi, waiting for the demo notary.
    const aff = familyFor('nameAffidavit').sample.hi;
    await createDocument({ id: 'sample-seed-affidavit-hi', userId: SEED_USER, lang: 'hi', kind: 'nameAffidavit', isSample: true, ...aff });
    added++;
  }
  if (!getDocumentRow('sample-seed-consult-en')) {
    // Unpaid salary is now a money-owed notice (lane 1); this one needs a lawyer.
    const problem = 'I was dismissed from Sai Packaging in Bhosari without any notice or reason after working there since March 2025. I want my job back.';
    const summary = await buildConsultSummary({ lang: 'en', category: 'employment', problem });
    saveConsultation({ id: 'sample-seed-consult-en', userId: SEED_USER, lang: 'en', category: 'employment', problem, summary, isSample: true });
    added++;
  }
  return added;
}

// ---------- routes ----------
export const demoRouter = Router();
const USER_ID = /^[A-Za-z0-9-]{8,64}$/;
const LANG_CODES = new Set([...LANGUAGES.map((l) => l.code), ...INTERVIEW_READY_BETA]);

// "Skip to approved document": a sample notice, already approved, in the visitor's history.
demoRouter.post('/sample', async (req, res, next) => {
  try {
    const { userId, lang, kind = 'deposit' } = req.body ?? {};
    if (!USER_ID.test(userId ?? '')) return res.status(400).json({ error: 'invalid_user' });
    const l = LANG_CODES.has(lang) && SAMPLE[lang] ? lang : 'en';
    const family = familyFor(kind);
    // Beta languages have only the deposit sample; other kinds use the English one.
    const sample = family ? { kind, ...(family.sample[l] ?? family.sample.en) } : kind === 'loan' ? { kind: 'loan', ...(LOAN_SAMPLE[l] ?? LOAN_SAMPLE.en) } : SAMPLE[l];
    const row = await createDocument({ userId, lang: l, isSample: true, ...sample });
    approveAsDemoAdvocate(row.id);
    res.status(201).json(serializeDocument(getDocumentRow(row.id), { versions: true }));
  } catch (err) {
    next(err);
  }
});

// After the scripted sample interview: the demo advocate approves it (sample cases only).
export function demoApproveHandler(req, res) {
  const row = getDocumentRow(req.params.id);
  if (!row || row.user_id !== req.query.userId) return res.status(404).json({ error: 'not_found' });
  if (row.is_sample !== 1) return res.status(403).json({ error: 'not_a_sample' });
  if (row.status !== 'pending_review') return res.status(409).json({ error: 'not_pending' });
  approveAsDemoAdvocate(row.id);
  res.json(serializeDocument(getDocumentRow(row.id), { versions: true }));
}
