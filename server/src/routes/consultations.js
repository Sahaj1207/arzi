// Lane 2: problems that need a lawyer (property, family, job, cheque bounce,
// consumer, other). Arzi drafts NOTHING here. It writes a structured case summary
// in the citizen's language and in English, so an advocate can read it before a
// consultation, and saves it as a "consultation request" for the advocate desk.
//
//   POST /api/consultations   { userId, lang, category, problem, transcript, aiConsent }
//        → { id, category, summary: { local, en, mode } }
//
// Summary shape (each list may be empty):
//   { facts: [..], dates: [..], amounts: [..], people: [..], documents: [..] }
// Demo mode (no key, or no consent): the citizen's own words as the facts, dates
// and amounts found by the built-in parsers, and a fixed list of documents to
// bring for that kind of problem. AI mode: the LLM writes the facts, dates,
// amounts and people in both languages; the documents list stays the fixed one.
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { LANGUAGES, INTERVIEW_READY_BETA, CONSULT_CATEGORIES, DOCS_TO_BRING, parseAmount, parseDate, formatINR, formatDate } from '@arzi/shared';
import { db } from '../db.js';
import { chat, sarvamConfigured } from '../providers/sarvam.js';
import { takeQuota } from '../usage.js';
import { parseJsonReply } from './ai.js';
import { holder } from '../queue.js';

export const consultRouter = Router();
const USER_ID = /^[A-Za-z0-9-]{8,64}$/;
const LANG_CODES = new Set([...LANGUAGES.map((l) => l.code), ...INTERVIEW_READY_BETA]);
const LANG_NAME = { hi: 'Hindi', mr: 'Marathi', en: 'English', te: 'Telugu' };

const ensureUser = db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)');
const insertDoc = db.prepare(`
  INSERT INTO documents (id, user_id, kind, language, status, transcript, fields_json, is_sample)
  VALUES (@id, @userId, 'consultation', @lang, 'requested', @transcript, @summary, @isSample)`);

// One list item as plain text. The model sometimes returns small objects
// ({ "date": "March 2025", "event": "started work" }) instead of sentences:
// join their values ("March 2025 — started work"), never "[object Object]".
const itemText = (x) => {
  if (x === null || x === undefined) return '';
  if (typeof x === 'object') return Object.values(x).map(itemText).filter(Boolean).join(' — ');
  return String(x);
};
export const list = (x, max = 8) =>
  (Array.isArray(x) ? x : [])
    .map((s) => itemText(s).replace(/\s+/g, ' ').trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, max);

// ---------- demo summary (always works) ----------
function demoSummary({ lang, category, problem }) {
  const pieces = String(problem).split(/[.?!।\n]+|,\s+/u).map((s) => s.trim()).filter(Boolean);
  // Only phrases that talk about money: "March 2025" or "room 12" are not amounts.
  const MONEY = /₹|\brs\.?\s|rupee|rupay|rupaye|हज़ार|हजार|रुपय|रुपए|रुपये|लाख|thousand|lakh|hazaar|hazar|రూపాయ|వేల|లక్ష/iu;
  // A number right next to ₹ / rupees first ("36000 rupees since March 2026"), else
  // the parser for amounts in words ("pachaas hazaar").
  const NEXT_TO_MONEY = /(?:₹|rs\.?)\s*([\d,]+)|([\d,]+)\s*(?:rupees?|rupaye|rs\b|रुपये|रुपए|रुपया|रुपये|రూపాయ)/giu;
  const amountsIn = (p) => {
    const direct = [...p.matchAll(NEXT_TO_MONEY)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, '')));
    return direct.length ? direct : [parseAmount(p)?.value];
  };
  const amounts = [...new Set(pieces.filter((p) => MONEY.test(p)).flatMap(amountsIn).filter((v) => v >= 100))];
  const dates = [];
  for (const p of pieces) {
    const d = parseDate(p);
    if (d && !dates.some((x) => x.iso === d.iso)) dates.push(d);
  }
  const words = String(problem).trim().slice(0, 1500);
  return {
    local: {
      facts: [words],
      dates: dates.map((d) => formatDate(d.iso, lang, d.precision)),
      amounts: amounts.map((a) => formatINR(a)),
      people: [],
      documents: DOCS_TO_BRING[category][lang] ?? DOCS_TO_BRING[category].en,
    },
    en: {
      facts: [lang === 'en' ? words : `In the citizen’s words (${LANG_NAME[lang]}, not translated): ${words}`],
      dates: dates.map((d) => formatDate(d.iso, 'en', d.precision)),
      amounts: amounts.map((a) => formatINR(a)),
      people: [],
      documents: DOCS_TO_BRING[category].en,
    },
    mode: 'demo',
  };
}

// ---------- AI summary (with consent and a key) ----------
async function aiSummary({ lang, category, problem }) {
  const reply = await chat(
    [
      {
        role: 'system',
        content:
          'You prepare a short, neutral case summary for an advocate, from what an Indian citizen said (any Indian language or a mix). ' +
          'Do not give legal advice, do not judge the case, do not invent anything. Reply with JSON only:\n' +
          '{"en": {"facts": [...], "dates": [...], "amounts": [...], "people": [...]}, "local": {same keys}}\n' +
          `"en" is in English, about the citizen in the third person ("The citizen worked…"); "local" is the same content in ${LANG_NAME[lang]}, ` +
          'speaking to the citizen politely in the second person ("you", e.g. आप / तुम्ही / మీరు), never "the speaker". ' +
          'Every list item is ONE plain sentence or phrase (a string), never an object. ' +
          'facts: 2 to 6 short sentences about what happened, in order. dates: each date or time mentioned, with what happened then ("March 2025 — started work"). ' +
          'amounts: each sum of money with what it is for. people: each person or organisation involved and their role (no phone numbers). ' +
          'Use empty lists when nothing was said.',
      },
      { role: 'user', content: String(problem).slice(0, 4000) },
    ],
    { maxTokens: 1200 },
  );
  const data = parseJsonReply(reply);
  if (!data?.en || !data?.local) throw new Error('no JSON summary');
  const side = (x, docs) => ({
    facts: list(x.facts, 6),
    dates: list(x.dates),
    amounts: list(x.amounts),
    people: list(x.people),
    documents: docs,
  });
  const out = {
    local: side(data.local, DOCS_TO_BRING[category][lang] ?? DOCS_TO_BRING[category].en),
    en: side(data.en, DOCS_TO_BRING[category].en),
    mode: 'ai',
  };
  if (!out.en.facts.length || !out.local.facts.length) throw new Error('empty summary');
  return out;
}

export async function buildConsultSummary({ lang, category, problem, ai = null }) {
  if (ai && sarvamConfigured()) {
    try {
      takeQuota(ai);
      return await aiSummary({ lang, category, problem });
    } catch (err) {
      console.warn('[consult] AI summary skipped:', err.kind ?? '', err.message);
    }
  }
  return demoSummary({ lang, category, problem });
}

export function saveConsultation({ id = randomUUID(), userId, lang, category, problem, transcript = [], summary, isSample = false }) {
  db.transaction(() => {
    ensureUser.run(userId);
    insertDoc.run({
      id,
      userId,
      lang,
      transcript: JSON.stringify({ problem: String(problem).slice(0, 4000), entries: transcript.slice(0, 200), category }),
      summary: JSON.stringify({ category, ...summary }),
      isSample: isSample ? 1 : 0,
    });
  })();
  return id;
}

consultRouter.post('/', async (req, res, next) => {
  try {
    const { userId, lang, category = 'other', problem = '', transcript = [], aiConsent = false } = req.body ?? {};
    if (!USER_ID.test(userId ?? '')) return res.status(400).json({ error: 'invalid_user' });
    if (!LANG_CODES.has(lang)) return res.status(400).json({ error: 'invalid_language' });
    if (!String(problem).trim()) return res.status(400).json({ error: 'missing_problem' });
    const cat = CONSULT_CATEGORIES.includes(category) ? category : 'other';
    const entries = (Array.isArray(transcript) ? transcript : []).map((e) => ({
      q: String(e?.q ?? '').slice(0, 1000),
      a: String(e?.a ?? '').slice(0, 2000),
      via: e?.via === 'keyboard' ? 'keyboard' : 'voice',
    }));
    const summary = await buildConsultSummary({ lang, category: cat, problem, ai: aiConsent === true ? { userId, ip: req.ip } : null });
    const id = saveConsultation({ userId, lang, category: cat, problem, transcript: entries, summary });
    res.status(201).json({ id, category: cat, summary });
  } catch (err) {
    next(err);
  }
});

// The citizen's own consultation requests and where each one stands:
// waiting (in the queue), picked_up (an advocate holds it) or handled.
const consultsForUser = db.prepare(
  "SELECT * FROM documents WHERE user_id = ? AND kind = 'consultation' ORDER BY created_at DESC, rowid DESC LIMIT 50",
);
consultRouter.get('/', (req, res) => {
  const { userId } = req.query;
  if (!USER_ID.test(userId ?? '')) return res.status(400).json({ error: 'invalid_user' });
  res.json(
    consultsForUser.all(userId).map((row) => {
      const s = JSON.parse(row.fields_json || '{}');
      const state = row.status === 'handled' ? 'handled' : holder(row) != null ? 'picked_up' : 'waiting';
      return { id: row.id, category: s.category ?? 'other', language: row.language, state, createdAt: row.created_at };
    }),
  );
});
