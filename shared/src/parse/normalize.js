// Text cleanup shared by every parser.
// Speech engines spell the same word in many ways (ज़ vs ज, पाँच vs पांच,
// ३ vs 3), so we squash those differences before matching anything.

const DEVANAGARI_DIGIT_ZERO = 0x0966;

export function normalize(text) {
  return (
    String(text ?? '')
      .normalize('NFC') // also splits precomposed nukta letters (क़ → क + ़)
      .replace(/़/g, '') // drop nukta: ज़ → ज, ड़ → ड
      .replace(/ँ/g, 'ं') // chandrabindu → anusvara: पाँच → पांच
      .replace(/[​-‍﻿]/g, '') // zero-width joiners
      .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_DIGIT_ZERO)) // ३ → 3
      .replace(/[౦-౯]/g, (d) => String(d.charCodeAt(0) - 0x0c66)) // Telugu ౩ → 3
      .replace(/[\u0ce6-\u0cef]/g, (d) => String(d.charCodeAt(0) - 0x0ce6)) // Kannada ೩ → 3
      .replace(/[।॥]/g, ' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()
  );
}

// Splits normalized text into word tokens.
// Keeps "15/03/2026" and "1,50,000" together, splits "20000rs" → "20000", "rs"
// and "20k" → "20", "k", and strips English ordinals ("15th" → "15").
export function tokenize(text) {
  const clean = normalize(text)
    .replace(/₹/g, ' ')
    .replace(/\/-/g, ' ') // "20,000/-"
    .replace(/[^\p{L}\p{M}\p{N}.,/:-]+/gu, ' ');

  const tokens = [];
  for (let raw of clean.split(' ')) {
    raw = raw.replace(/^[.,/:-]+|[.,/:-]+$/g, '');
    if (!raw) continue;
    raw = raw.replace(/^(\d+)(st|nd|rd|th)$/, '$1');
    for (const part of raw.split(/(?<=\d)(?=\p{L})|(?<=\p{L})(?=\d)/u)) {
      if (part) tokens.push(part);
    }
  }
  return tokens;
}

// The local speech models sometimes write a vowel-killer (virama) straight after an
// anusvara or visarga: ಬೆಂ್ಗಳೂರು. No Indic script spells that; it shows as a dotted circle.
// Drops it in every script block (U+0900 to U+0D7F), so the notice prints ಬೆಂಗಳೂರು.
export function cleanIndicText(text) {
  return String(text ?? '').replace(/[\u0900-\u0d7f]/g, (c, i, all) => {
    const code = c.charCodeAt(0);
    const before = i > 0 ? all.charCodeAt(i - 1) : 0;
    const sameBlock = before >> 7 === code >> 7;
    return (code & 0x7f) === 0x4d && sameBlock && [1, 2, 3].includes(before & 0x7f) ? '' : c;
  });
}

// Does any token equal one of the words, or the text contain one of the phrases?
// Single words match whole tokens only, so "maar" never matches inside "maarch".
// A word ending in * matches any token that starts with it (Kannada endings: ಸಂಬಳ* → ಸಂಬಳವನ್ನು).
export function hasAny(tokens, normText, words) {
  for (const w of words) {
    const n = normalize(w);
    if (n.endsWith('*')) {
      const stem = n.slice(0, -1);
      if (tokens.some((t) => t.startsWith(stem))) return true;
      continue;
    }
    if (n.includes(' ') ? normText.includes(n) : tokens.includes(n)) return true;
  }
  return false;
}

// Like hasAny, but a token may also START with the word (for Devanagari stems
// that take suffixes, e.g. महिन्यांपासून starts with महिन्या).
export function hasAnyStem(tokens, normText, stems) {
  for (const s of stems) {
    const n = normalize(s);
    if (n.includes(' ') ? normText.includes(n) : tokens.some((t) => t.startsWith(n))) return true;
  }
  return false;
}
