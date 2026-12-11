// Outside AI services, used only when a key is set AND the citizen said yes to the
// consent question (the browser sends aiConsent=yes; without it we refuse).
// Speech-to-text: Sarvam, then Groq (free backup). Voice + understanding: Sarvam.
// Every route answers a failure with { error, fallback } so the browser switches
// back to free browser speech / demo parsing and keeps going.
//
//   POST /api/ai/stt?userId=&lang=&aiConsent=yes   body: recorded audio → { text, provider }
//   POST /api/ai/tts      { userId, lang, text, aiConsent }       → { audios: [base64 wav] }
//   POST /api/ai/extract  { userId, lang, field, text, aiConsent } → { value } | { value: null }
//   POST /api/ai/intent   { userId, lang, text, aiConsent }        → { intent }
//   POST /api/ai/story    { userId, lang, text, aiConsent }        → { fields, facts }
import express, { Router } from 'express';
import { fieldsFor, KIND_IDS, CONSULT_CATEGORIES, getField, isValidFieldValue, LANGUAGES, INTERVIEW_READY_BETA, SAME_ADDRESS_WORDS, familyFor, FAMILIES } from '@arzi/shared';
import { synthesize, chat, sarvamConfigured } from '../providers/sarvam.js';
import { ProviderError } from '../providers/errors.js';
import { transcribeWithFallback, sttChain } from '../providers/speech.js';
import { takeQuota } from '../usage.js';
import { prepareFields } from '../drafting/index.js';

export const aiRouter = Router();
const LANG_CODES = new Set([...LANGUAGES.map((l) => l.code), ...INTERVIEW_READY_BETA]);
const USER_ID = /^[A-Za-z0-9-]{8,64}$/;
const AUDIO_TYPES = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg']);

// Shared checks: key present, consent given, valid user, quota left.
// configured: is there a service for this job (Sarvam by default).
function guard(req, { userId, lang, aiConsent }, configured = sarvamConfigured) {
  if (!configured()) throw new ProviderError('not_configured', 'no key');
  if (aiConsent !== true && aiConsent !== 'yes') throw new ProviderError('no_consent', 'citizen did not agree to AI');
  if (!USER_ID.test(userId ?? '')) throw new ProviderError('bad_request', 'invalid user');
  if (lang && !LANG_CODES.has(lang)) throw new ProviderError('bad_request', 'invalid language');
  takeQuota({ userId, ip: req.ip });
}

const STATUS = { not_configured: 503, no_consent: 403, limit: 429, quota: 503, auth: 503, unavailable: 503, bad_request: 400 };
function fail(res, err) {
  const kind = err instanceof ProviderError ? err.kind : 'unavailable';
  if (!(err instanceof ProviderError)) console.error('[ai] unexpected:', err);
  else if (kind !== 'no_consent' && kind !== 'not_configured') console.warn(`[ai] ${kind}: ${err.message}`);
  res.status(STATUS[kind] ?? 503).json({ error: kind, fallback: 'browser' });
}

// "Better accuracy" only: before the preview, write names and addresses in English
// letters and free answers in English (Sarvam). Nothing is stored; the citizen then sees
// the result in "What the advocate will see" and decides whether to send it.
aiRouter.post('/prepare', async (req, res) => {
  try {
    const { userId, lang, kind = 'deposit', fields, aiConsent } = req.body ?? {};
    guard(req, { userId, lang, aiConsent });
    if (!KIND_IDS.includes(kind) || !fields || typeof fields !== 'object') throw new ProviderError('bad_request', 'bad fields');
    for (const f of fieldsFor(kind)) if (!isValidFieldValue(f, fields[f.id])) throw new ProviderError('bad_request', `invalid_field:${f.id}`);
    const clean = Object.fromEntries(fieldsFor(kind).map((f) => [f.id, fields[f.id]]));
    res.json(await prepareFields({ fields: clean, lang, kind, ai: { userId, ip: req.ip } }));
  } catch (err) {
    fail(res, err);
  }
});

aiRouter.post('/stt', express.raw({ type: () => true, limit: 4 * 1024 * 1024 }), async (req, res) => {
  try {
    const { userId, lang, aiConsent } = req.query;
    guard(req, { userId, lang, aiConsent }, () => sttChain().length > 0);
    const mime = String(req.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase();
    if (!AUDIO_TYPES.has(mime) || !req.body?.length) throw new ProviderError('bad_request', 'no audio');
    res.json(await transcribeWithFallback(req.body, mime, lang));
  } catch (err) {
    fail(res, err);
  }
});

aiRouter.post('/tts', async (req, res) => {
  try {
    const { userId, lang, text, aiConsent } = req.body ?? {};
    guard(req, { userId, lang, aiConsent });
    if (!text || typeof text !== 'string') throw new ProviderError('bad_request', 'no text');
    res.json({ audios: await synthesize(text, lang), format: 'wav' });
  } catch (err) {
    fail(res, err);
  }
});

// ---------- LLM helpers: understanding free-form answers ----------
// The LLM only PROPOSES a value. The interview still reads it back and the
// citizen must confirm it, exactly like a value parsed without AI.
const SHAPES = {
  name: '{"text": "<the person\'s name exactly as said, in the same script>"}',
  address: '{"text": "<the full address exactly as said, in the same script>"}',
  amount: '{"amount": <integer rupees>}',
  date: '{"iso": "YYYY-MM-DD", "precision": "day" or "month"}',
  pending:
    '{"kind": "date", "iso": "YYYY-MM-DD", "precision": "day" or "month"}  OR  {"kind": "duration", "value": <number>, "unit": "day"|"week"|"month"|"year"}',
  promise: '{"kind": "date", "iso": "YYYY-MM-DD", "precision": "day" or "month"}  OR  {"kind": "none"} if they clearly said no date was fixed',
  payment: '{"mode": "cash" | "upi" | "bank" | "cheque"}',
  text: '{"text": "<the answer exactly as said, in the same script, short>", "en": "<the same in plain English, faithful, no legal words>"}',
  note: '{"kind": "text", "text": "<what was promised or the rule, exactly as said>", "en": "<the same in plain English, faithful>"}  OR  {"kind": "none"} if they clearly said there was none',
};
const oneOf = (keys) => keys.map((k) => `"${k}"`).join(' | ');
// Shapes that depend on the field: payment modes, document types, relations.
const shapeFor = (field) => {
  if (field.type === 'payment' && field.modes) return `{"mode": ${oneOf(field.modes)}}`;
  if (field.type === 'document') return `{"doc": ${oneOf(Object.keys(field.options))}}  (the TYPE of document only, never its number)`;
  if (field.type === 'relative') return `{"relation": ${oneOf(Object.keys(field.options))}, "text": "<the name exactly as said, same script>"}`;
  if (field.type === 'age') return '{"years": <integer>}';
  if (field.type === 'language') return '{"code": "en" | "hi" | "mr" | "te"}  (only if they said which language the document should be in)';
  return SHAPES[field.type];
};
const DAYS = { day: 1, week: 7, month: 30, year: 365 };

export function parseJsonReply(text) {
  const cleaned = String(text).replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function shiftBack(today, value, unit) {
  const d = new Date(`${today}T00:00:00Z`);
  if (unit === 'month') d.setUTCMonth(d.getUTCMonth() - Math.round(value));
  else if (unit === 'year') d.setUTCFullYear(d.getUTCFullYear() - Math.round(value));
  else d.setUTCDate(d.getUTCDate() - Math.round(value * DAYS[unit]));
  return d.toISOString().slice(0, 10);
}

// The model's JSON for one field → a checked value, or null. Same rules for one
// answer (/extract) and for a whole story (/story).
function normalizeValue(field, v, today) {
  // {"value": null} is the model saying "not in the answer". (A duration also has a
  // `value` key, so only that exact "unsure" shape is refused here.)
  if (!v || typeof v !== 'object' || ('value' in v && !v.kind)) return null;
  if (field.type === 'pending' && v.kind === 'duration' && DAYS[v.unit]) {
    const n = Number(v.value);
    v = { kind: 'duration', value: n, unit: v.unit, days: Math.round(n * DAYS[v.unit]), sinceIso: shiftBack(today, n, v.unit) };
  }
  if (field.type === 'amount') v = { amount: Math.round(Number(v.amount)) };
  if ((field.type === 'name' || field.type === 'address') && typeof v.text === 'string') v = { text: v.text.trim().slice(0, 300) };
  if (field.type === 'relative' && typeof v.text === 'string') v = { relation: v.relation, text: v.text.trim().slice(0, 120) };
  if (field.type === 'age') v = { years: Math.round(Number(v.years)) };
  if ((field.type === 'text' || (field.type === 'note' && v.kind === 'text')) && typeof v.text === 'string') {
    const en = typeof v.en === 'string' && v.en.trim() && !isLegalClaim(v.en) ? v.en.trim().slice(0, 400) : undefined;
    v = { ...(field.type === 'note' ? { kind: 'text' } : {}), text: v.text.trim().slice(0, 300), ...(en ? { en } : {}) };
  }
  if (v.iso && v.iso > today) return null;
  return isValidFieldValue(field, v) ? v : null;
}

aiRouter.post('/extract', async (req, res) => {
  try {
    const { userId, lang, field: fieldId, text, aiConsent } = req.body ?? {};
    guard(req, { userId, lang, aiConsent });
    const field = getField(fieldId);
    if (!field || !text) throw new ProviderError('bad_request', 'bad field or text');
    const today = new Date().toISOString().slice(0, 10);

    const reply = await chat([
      {
        role: 'system',
        content:
          'You read one answer spoken by an Indian tenant (Hindi, Marathi, Telugu, English or a mix) and extract one fact. ' +
          `Today is ${today}. Dates are in the past. Indian numbering: hazaar/వేలు = thousand, lakh = 100,000. ` +
          `Reply with JSON only, in this shape: ${shapeFor(field)}. If the answer does not clearly contain the fact, reply {"value": null}. Never guess.`,
      },
      { role: 'user', content: `Question: ${field.question.en}\nAnswer: ${String(text).slice(0, 600)}` },
    ]);
    res.json({ value: normalizeValue(field, parseJsonReply(reply), today) });
  } catch (err) {
    fail(res, err);
  }
});

aiRouter.post('/intent', async (req, res) => {
  try {
    const { userId, lang, text, aiConsent } = req.body ?? {};
    guard(req, { userId, lang, aiConsent });
    const reply = await chat(
      [
        {
          role: 'system',
          content:
            'Classify what an Indian citizen said (any Indian language or mix). Reply JSON only, one of:\n' +
            '{"intent": "deposit"} — a landlord, PG or hostel owner is not returning a security deposit or advance;\n' +
            '{"intent": "loan"} — they lent money to a person (friend, relative, colleague…) who has not returned it;\n' +
            '{"intent": "nameAffidavit"} — their name is written differently on their documents (spelling, missing middle name or surname), or they ask for a notary or an affidavit in general;\n' +
            '{"intent": "ewsAffidavit"} — anything about EWS (economically weaker section): an EWS certificate, EWS affidavit or income-and-assets declaration for EWS;\n' +
            '{"intent": "other", "category": "certificate"} — they want an income, caste, domicile or similar certificate (NOT EWS), or an affidavit or notary FOR such a certificate;\n' +
            '{"intent": "owed"} — any other money a person or organisation owes them and has not paid: a fee refund from a college or coaching, unpaid salary or wages, a freelance or work payment, an advance or booking refund (NOT land or property, NOT family matters);\n' +
            '{"intent": "emergency"} — violence, threats to safety, or any emergency;\n' +
            '{"intent": "cyber"} — online or phone fraud, OTP/UPI scams, hacking;\n' +
            '{"intent": "other", "category": "property" | "family" | "employment" | "cheque" | "consumer" | "certificate" | "other"} — anything else ' +
            '(land or property disputes; marriage, divorce, maintenance; a job problem that is not unpaid money; a bounced cheque; a faulty product or service).',
        },
        { role: 'user', content: String(text ?? '').slice(0, 800) },
      ],
      { maxTokens: 40 },
    );
    const data = parseJsonReply(reply) ?? {};
    const intent = ['deposit', 'loan', ...FAMILIES.map((f) => f.id), 'emergency', 'cyber', 'other'].includes(data.intent) ? data.intent : null;
    const category = intent === 'other' && CONSULT_CATEGORIES.includes(data.category) ? data.category : intent === 'other' ? 'other' : undefined;
    res.json({ intent, category });
  } catch (err) {
    fail(res, err);
  }
});

// AI mode, after the citizen told the whole story: every one of the 7 details
// that is CLEARLY in it, plus up to 4 extra facts worth putting in the notice
// (the landlord's excuse, deductions, damage claims, promises made…).
// Facts come back twice: in English for the notice, and in the citizen's language
// for the read-back. Nothing is guessed; the citizen confirms everything, and the
// advocate checks the notice.
const LANG_NAME = { hi: 'Hindi', mr: 'Marathi', en: 'English', te: 'Telugu' };
// "same", "unknown", "N/A"… are not a name or an address: ask the question instead.
const PLACEHOLDER = new Set(['unknown', 'not known', 'n/a', 'na', 'none', 'nil', '-', ...SAME_ADDRESS_WORDS.map((w) => w.toLowerCase())]);
const isPlaceholder = (v) => typeof v.text === 'string' && PLACEHOLDER.has(v.text.trim().toLowerCase().replace(/[.।]+$/u, ''));
// What the story is about, per notice kind.
const STORY = {
  deposit: {
    who: 'an Indian tenant whose landlord or PG owner has not returned the security deposit',
    about: 'the deposit',
    facts: "the landlord's reason or excuse for not paying, deductions claimed, damage alleged, promises to pay, when the person asked for the money",
  },
  loan: {
    who: 'an Indian who lent money to someone (a friend, relative, colleague…) who has not returned it',
    about: 'the money lent',
    facts: "why the money was lent, the borrower's excuses, part payments made, promises to repay, when and how the person asked for it back, any written proof or messages",
  },
};
// The model sometimes repeats the basics as an "extra fact" ("I vacated on 15 Sept
// and the deposit has not been returned"): the notice already says that. Keep a fact
// only if it adds something (an excuse, a deduction, a promise, a call, a reason…).
const RESTATES = /not (yet )?(been )?(returned|refunded|repaid|paid back|given back)|has(n't| not) (returned|repaid|paid)|still not|till date|so far/i;
const ADDS = /deduct|cut|paint|damage|clean|repair|promis|said|says|told|excuse|call|phone|asked|message|whatsapp|part|partial|reason|because|refus|threat|written|receipt|proof|witness/i;
export const isRestatement = (en) => RESTATES.test(en) && !ADDS.test(en);
// The notice's legal wording is a fixed template: an AI sentence must not add law.
// Any fact or translation that cites a law or makes a legal claim is dropped.
const LEGAL = /\b(section|sec\.|act|ipc|bns|bnss|crpc|cpc|article|rule \d|court|tribunal|forum|judgment|liable|liability|breach|damages|compensation|interest|penalt|criminal|cheat|fraud|illegal|unlawful|negligen|harass|consumer protection|deficiency|legal action|sue)\b/i;
export const isLegalClaim = (en) => LEGAL.test(en);

const factText = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 240);

aiRouter.post('/story', async (req, res) => {
  try {
    const { userId, lang, text, aiConsent, kind = 'deposit' } = req.body ?? {};
    guard(req, { userId, lang, aiConsent });
    if (!text || typeof text !== 'string') throw new ProviderError('bad_request', 'no text');
    if (!KIND_IDS.includes(kind)) throw new ProviderError('bad_request', 'bad kind');
    const today = new Date().toISOString().slice(0, 10);
    const story = STORY[kind] ?? familyFor(kind).story;
    const shapes = fieldsFor(kind).map((f) => `"${f.id}": ${shapeFor(f)}  // ${f.question.en}`).join('\n');

    const reply = await chat(
      [
        {
          role: 'system',
          content:
            `You read the story of ${story.who} ` +
            '(Hindi, Marathi, Telugu, English or a mix). ' +
            `Today is ${today}. Dates are in the past. Indian numbering: hazaar/వేలు = thousand, lakh = 100,000.\n` +
            'Reply with JSON only: {"fields": {...}, "facts": [...]}.\n' +
            `"fields": include ONLY the details the person clearly said, with these shapes:\n${shapes}\n` +
            'Names and addresses exactly as said, in the same script. Leave out anything not clearly said. Never guess. ' +
            'Never use placeholders such as "same", "unknown" or "N/A": leave the detail out instead.\n' +
            (story.rules ? `${story.rules}\n` : '') +
            `"facts": up to 4 other facts from the story that matter for a legal notice about ${story.about} ` +
            `(${story.facts}). Do NOT repeat the details above (amount, dates, payment, the promise or rule). ` +
            'Keep the order in which things happened, exactly as told; one event per fact; never join two events into one sentence ' +
            'and never change what came first. Give an event a date only if the person said that date for that same event ' +
            '(never move a date from one event to another). Each fact: ' +
            `{"en": "<one short sentence in English, first person (I/my), neutral, only what the person said: no laws, sections, legal claims or legal words>", "local": "<the same in ${LANG_NAME[lang] ?? 'English'}>"}. ` +
            'If there are no such facts, "facts": [].',
        },
        { role: 'user', content: text.slice(0, 4000) },
      ],
      { maxTokens: 900 },
    );
    const data = parseJsonReply(reply) ?? {};
    const fields = {};
    for (const f of fieldsFor(kind)) {
      const v = normalizeValue(f, data.fields?.[f.id], today);
      if (v && !isPlaceholder(v)) fields[f.id] = v;
    }
    const facts = (Array.isArray(data.facts) ? data.facts : [])
      .map((x) => ({ en: factText(x?.en), local: factText(x?.local) }))
      .filter((x) => x.en.length >= 8 && x.local.length >= 4 && !isRestatement(x.en) && !isLegalClaim(x.en))
      .slice(0, 4);
    res.json({ fields, facts });
  } catch (err) {
    fail(res, err);
  }
});
