// Text preparation for reading aloud (browser voices and Sarvam alike).
//
// 1. Numbers people read in groups, not as one big number:
//      pincode 411038      → "4 1 1, 0 3 8"      (not "four lakh eleven thousand…")
//      phone   9876543210  → "9 8 7 6 5, 4 3 2 1 0"
//    Amounts keep their commas (₹25,000) and are read as amounts.
// 2. Short chunks. Chrome stops (or stalls) one utterance after ~15 s, and some
//    voices take far longer than the text length suggests. Speaking a point as a
//    queue of sentence-sized chunks keeps every utterance well under that.

const digits = (s) => s.split('').join(' ');
// Exactly n digits on their own: not part of ₹25,000 / 1.5 / a longer number.
// A full stop or comma right after is fine (end of a sentence) unless a digit follows.
const STANDALONE = (n) => new RegExp(String.raw`(?<![\d₹]|\d[,.])(\d{${n}})(?![\d]|[,.]\d)`, 'g');

export function groupNumbersForSpeech(text) {
  return String(text)
    .replace(/(?<![\d₹-])(\d{3})-(\d{3,4})(?![\d-])/g, (_, a, b) => `${digits(a)}, ${digits(b)}`) // a pincode as heard: 411-0380
    .replace(STANDALONE(6), (_, n) => `${digits(n.slice(0, 3))}, ${digits(n.slice(3))}`)
    .replace(STANDALONE(10), (_, n) => `${digits(n.slice(0, 5))}, ${digits(n.slice(5))}`);
}

const MAX_CHUNK = 140;

// Split into chunks of at most ~140 characters: first at sentence ends, then at
// commas, then at spaces. A grouped number ("4 1 1, 0 3 8") is never split.
export function chunkForSpeech(text, max = MAX_CHUNK) {
  const out = [];
  const push = (s) => {
    const v = s.trim();
    if (v) out.push(v);
  };
  const sentences = String(text).match(/[^.!?।]+[.!?।]*/gu) ?? [String(text)];
  for (const sentence of sentences) {
    if (sentence.length <= max) {
      push(sentence);
      continue;
    }
    // Commas inside a grouped number ("4 1 1, 0 3 8") are not split points.
    const parts = sentence.split(/(?<!\d), |, (?!\d)/);
    let cur = '';
    for (const part of parts) {
      const next = cur ? `${cur}, ${part}` : part;
      if (next.length <= max) {
        cur = next;
        continue;
      }
      push(cur);
      if (part.length <= max) {
        cur = part;
        continue;
      }
      // A very long piece without commas: cut at spaces.
      cur = '';
      for (const word of part.split(' ')) {
        const w = cur ? `${cur} ${word}` : word;
        if (w.length > max && cur) {
          push(cur);
          cur = word;
        } else cur = w;
      }
    }
    push(cur);
  }
  return out.length ? out : [String(text)];
}

export const prepareForSpeech = (text) => chunkForSpeech(groupNumbersForSpeech(text));
