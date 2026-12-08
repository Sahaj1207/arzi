// Drafting entry point. Demo mode (templates) always works with no key.
//   kind 'deposit' → notice.js (security deposit)      kind 'loan' → loanNotice.js (money lent)
//   any family in shared/src/families/ (e.g. 'owed') → family.js (fills its data-file skeleton)
//
// AI mode (SARVAM_API_KEY set AND the citizen agreed to AI):
// names and addresses spoken in Devanagari or Telugu script are transliterated
// into English letters for the ENGLISH notice ("प्रिया शर्मा" → "Priya Sharma");
// the plain-language summary keeps the original script. The legal wording itself
// stays the reviewed template: an LLM never rewrites the notice.
// Any AI failure falls back silently to the original script.
import { fieldsFor, familyFor } from '@arzi/shared';
import { documentLanguage, draftFromTemplates } from '@arzi/shared/drafting/index';
import { sarvamConfigured, transliterate, chat } from '../providers/sarvam.js';
import { takeQuota } from '../usage.js';

const DEVANAGARI = /[ऀ-ॿ]/;
const TELUGU = /[ఀ-౿]/;

// Small words stay lower case inside a name ("Sunrise College of Engineering").
const SMALL = new Set(['of', 'and', 'the', 'for', 'in', 'at']);
const titleCase = (s) =>
  s.replace(/(^|[\s,(/-])([a-z][a-z']*)/g, (m, p, w, i) => (i > 0 && p === ' ' && SMALL.has(w) ? m : p + w[0].toUpperCase() + w.slice(1)));

function sourceLang(text, lang) {
  if (TELUGU.test(text)) return 'te-IN';
  if (DEVANAGARI.test(text)) return lang === 'mr' ? 'mr-IN' : 'hi-IN';
  return null;
}

// Returns fields with Indic-script text replaced by English letters, or null if nothing changed.
async function latinFields(fields, lang, ai, kind) {
  const scriptFields = fieldsFor(kind).filter((f) => f.type === 'name' || f.type === 'address').map((f) => f.id);
  const todo = scriptFields.filter((id) => fields[id]?.text && sourceLang(fields[id].text, lang));
  if (todo.length === 0) return null;
  takeQuota(ai); // one count per document, not per field
  const out = { ...fields };
  for (const id of todo) {
    const latin = await transliterate(fields[id].text, sourceLang(fields[id].text, lang));
    if (latin && !DEVANAGARI.test(latin) && !TELUGU.test(latin)) out[id] = { ...fields[id], text: titleCase(latin) };
  }
  return out;
}

// Free answers (a reason, a promise) spoken in Indic script, in English for the
// notice: a faithful translation only, kept as `en` beside the original words.
async function englishTexts(fields, kind, ai) {
  const ids = fieldsFor(kind)
    .filter((f) => (f.type === 'text' || f.type === 'note') && fields[f.id]?.text && !fields[f.id].en)
    .map((f) => f.id)
    .filter((id) => DEVANAGARI.test(fields[id].text) || TELUGU.test(fields[id].text));
  if (ids.length === 0) return null;
  takeQuota(ai);
  const out = { ...fields };
  for (const id of ids) {
    const reply = await chat(
      [
        {
          role: 'system',
          content:
            'Translate the user text into plain English, faithfully, as a short phrase. Keep names, numbers and dates. ' +
            'Do not add anything: no legal terms, no claims, no explanation. Reply with the translation only.',
        },
        { role: 'user', content: fields[id].text },
      ],
      { maxTokens: 120 },
    );
    const en = String(reply ?? '').replace(/\s+/g, ' ').trim().replace(/^"|"$/g, '');
    if (en && !DEVANAGARI.test(en) && !TELUGU.test(en) && en.length <= 400) out[id] = { ...fields[id], en };
  }
  return out;
}

// ai: { userId, ip } when AI may be used for this document, otherwise null.
// facts: extra facts from the story (AI mode), [{ en, local }]; [] in demo mode.
export async function draftDocument({ fields, lang, kind = 'deposit', today = new Date(), ai = null, facts = [] }) {
  let noticeFields = fields;
  let mode = 'demo';
  const family = familyFor(kind);
  // A document in English needs names and free answers in English letters and words;
  // an affidavit in Hindi, Marathi or Telugu keeps them as the citizen said them.
  const englishDocument = family?.type !== 'affidavit' || documentLanguage(fields) === 'en';
  if (ai && sarvamConfigured() && englishDocument) {
    try {
      const latin = await latinFields(fields, lang, ai, kind);
      if (latin) {
        noticeFields = latin;
        mode = 'ai';
      }
    } catch (err) {
      console.warn('[drafting] transliteration skipped:', err.kind ?? '', err.message);
    }
    if (familyFor(kind)) {
      try {
        const english = await englishTexts(noticeFields, kind, ai);
        if (english) {
          noticeFields = english;
          mode = 'ai';
        }
      } catch (err) {
        console.warn('[drafting] translation skipped:', err.kind ?? '', err.message);
      }
    }
  }
  const { notice, summary } = draftFromTemplates({ fields: noticeFields, summaryFields: fields, lang, kind, today, facts });
  return { notice, summary, mode };
}

// "Better accuracy" only (the citizen switched it on): names and addresses in English
// letters and free answers in English, done BEFORE the preview, so that the citizen sees
// and sends exactly what the advocate gets. Returns { fields, mode }.
export async function prepareFields({ fields, lang, kind, ai }) {
  let out = fields;
  let mode = 'demo';
  const family = familyFor(kind);
  const englishDocument = family?.type !== 'affidavit' || documentLanguage(fields) === 'en';
  if (!ai || !sarvamConfigured() || !englishDocument) return { fields: out, mode };
  try {
    const latin = await latinFields(out, lang, ai, kind);
    if (latin) [out, mode] = [latin, 'ai'];
  } catch (err) {
    console.warn('[drafting] transliteration skipped:', err.kind ?? '', err.message);
  }
  if (family) {
    try {
      const english = await englishTexts(out, kind, ai);
      if (english) [out, mode] = [english, 'ai'];
    } catch (err) {
      console.warn('[drafting] translation skipped:', err.kind ?? '', err.message);
    }
  }
  return { fields: out, mode };
}
