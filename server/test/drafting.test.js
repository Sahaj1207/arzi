import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNotice, withReviewLine } from '@arzi/shared/drafting/notice';
import { buildSummary } from '@arzi/shared/drafting/summary';
import { amountInWordsEn } from '@arzi/shared';
import { FIELDS_OK } from './fixtures.js';

const today = new Date('2026-11-27T10:00:00Z');

test('amount in words, Indian system', () => {
  assert.equal(amountInWordsEn(20000), 'Twenty Thousand');
  assert.equal(amountInWordsEn(150000), 'One Lakh Fifty Thousand');
  assert.equal(amountInWordsEn(2500), 'Two Thousand Five Hundred');
  assert.equal(amountInWordsEn(12345678), 'One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight');
});

test('notice follows the content rules', () => {
  const n = buildNotice(FIELDS_OK, { today });
  assert.match(n, /^LEGAL NOTICE/);
  assert.match(n, /From:\nRamesh Kumar/); // sent by the tenant in their own name
  assert.match(n, /To:\nSuresh Sharma/);
  assert.match(n, /₹1,50,000 \(Rupees One Lakh Fifty Thousand only\)/);
  assert.match(n, /within 15 \(fifteen\) days from the date of receipt/);
  assert.match(n, /reserve my right to claim interest and the costs of legal proceedings/);
  assert.match(n, /vacated the premises on 15 March 2026/);
  assert.match(n, /unpaid for about 3 months, that is, since about 27 August 2026/);
  assert.match(n, /Date: 27 November 2026/);
  // Deposit only: no interest or damages demanded now.
  assert.doesNotMatch(n, /pay me .* interest/i);
  // An unchecked draft never claims to be reviewed.
  assert.doesNotMatch(n, /Reviewed by Advocate/);
});

test('review line is added once, only on approval', () => {
  const n = withReviewLine(buildNotice(FIELDS_OK, { today }), 'R. Mehta (demo)');
  assert.match(n, /Reviewed by Advocate R\. Mehta \(demo\)$/);
  assert.equal(withReviewLine(n, 'R. Mehta (demo)'), n);
});

test('month-only and date-type due values read naturally', () => {
  const f = {
    ...FIELDS_OK,
    movedOutDate: { iso: '2026-03-01', precision: 'month' },
    dueDate: { kind: 'date', iso: '2026-04-15', precision: 'day' },
  };
  const n = buildNotice(f, { today });
  assert.match(n, /vacated the premises in March 2026/);
  assert.match(n, /was due to be refunded to me on 15 April 2026/);
});

test('summary: 5 points in the user’s language', () => {
  for (const lang of ['en', 'hi', 'mr', 'te']) {
    const lines = buildSummary(FIELDS_OK, lang).split('\n');
    assert.equal(lines.length, 5, lang);
    assert.ok(lines[0].includes('Suresh Sharma'), lang);
    assert.ok(lines[2].includes('₹1,50,000'), lang);
    assert.ok(lines[3].includes('15'), lang);
  }
  assert.match(buildSummary(FIELDS_OK, 'hi'), /15 मार्च 2026 को घर छोड़ा/);
  assert.match(buildSummary(FIELDS_OK, 'mr'), /15 मार्च 2026 रोजी घर सोडले/);
});

test('story facts (AI mode): own numbered paragraph in the notice, own point in the summary', () => {
  const facts = [
    { en: 'You said you would deduct ₹5,000 for painting', local: 'मालिक ने कहा कि पेंटिंग के लिए ₹5,000 काटेंगे' },
    { en: 'I asked for the deposit on 1 October 2026.', local: 'मैंने 1 अक्टूबर 2026 को डिपॉज़िट माँगा।' },
  ];
  const n = buildNotice(FIELDS_OK, { today, facts });
  assert.match(n, /\n4\. I further state that: You said you would deduct ₹5,000 for painting\. I asked for the deposit on 1 October 2026\.\n/);
  assert.match(n, /\n5\. If you claim that any amount may be deducted/);
  assert.doesNotMatch(n, /no lawful reason/);
  assert.match(n, /\n7\. Please take notice/);
  assert.doesNotMatch(buildNotice(FIELDS_OK, { today }), /further state/); // demo mode: unchanged, 6 paragraphs
  assert.match(buildNotice(FIELDS_OK, { today }), /\n6\. Please take notice/);

  const hi = buildSummary(FIELDS_OK, 'hi', facts).split('\n');
  assert.equal(hi.length, 6);
  assert.equal(hi[2], 'इसमें आपकी बताई ये बातें भी लिखी हैं: मालिक ने कहा कि पेंटिंग के लिए ₹5,000 काटेंगे; मैंने 1 अक्टूबर 2026 को डिपॉज़िट माँगा।');
  assert.equal(buildSummary(FIELDS_OK, 'hi').split('\n').length, 5);
});
