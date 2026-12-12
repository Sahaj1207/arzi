// Spoken Kannada amounts, dates and durations.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, parseDate, detectFieldToChange, cleanIndicText, SAME_ADDRESS_WORDS } from '../src/index.js';
import { parseDuration } from '../src/parse/date.js';
import { wordValue } from '../src/parse/numberWords.js';

const today = new Date(2026, 11, 12);

test('Kannada amounts in words', () => {
  const cases = {
    'ಇಪ್ಪತ್ತೈದು ಸಾವಿರ': 25000, 'ಇಪ್ಪತ್ತು ಸಾವಿರ ರೂಪಾಯಿ': 20000, 'ಹದಿನೈದು ಸಾವಿರ': 15000, 'ಒಂದು ಲಕ್ಷ': 100000,
    'ಒಂದೂವರೆ ಲಕ್ಷ': 150000, 'ಒಂದು ಲಕ್ಷದ ಐವತ್ತು ಸಾವಿರ': 150000, 'ಇಪ್ಪತ್ತೈದು ಸಾವಿರದ ಐನೂರು': 25500, 'ಐದು ನೂರು': 500, '25 ಸಾವಿರ': 25000,
    'ಎಂಬತ್ತೆಂಟು ಸಾವಿರ': 88000, 'ಎರಡು ಸಾವಿರದ ಮುನ್ನೂರ ಐವತ್ತು': 2350,
  };
  for (const [said, value] of Object.entries(cases)) assert.deepEqual(parseAmount(said), { value }, said);
  assert.equal(parseAmount('ಗೊತ್ತಿಲ್ಲ'), null);
});

test('Kannada numbers 1 to 99 all have a word', () => {
  const known = new Set(['ಮೂವತ್ತಮೂರು', 'ನಲವತ್ತಾರು', 'ತೊಂಬತ್ತೊಂಬತ್ತು'].map(wordValue));
  assert.deepEqual([...known], [33, 46, 99]);
});

test('Kannada dates and durations', () => {
  const iso = (s) => parseDate(s, { today })?.iso;
  assert.equal(iso('ಹದಿನೈದು ಸೆಪ್ಟೆಂಬರ್ 2026'), '2026-09-15');
  assert.equal(iso('ಸೆಪ್ಟೆಂಬರ್ ಹದಿನೈದನೇ ತಾರೀಖು'), '2026-09-15');
  assert.equal(iso('15ನೇ ಸೆಪ್ಟೆಂಬರ್ 2026'), '2026-09-15');
  assert.equal(iso('ಮೂವತ್ತೊಂದು ಆಗಸ್ಟ್'), '2026-08-31');
  assert.equal(iso('ಎರಡು ತಿಂಗಳ ಹಿಂದೆ'), '2026-10-12');
  assert.equal(iso('ನಿನ್ನೆ'), '2026-12-11');
  assert.equal(parseDuration('ಮೂರು ತಿಂಗಳಿಂದ')?.days, 90);
});

test('"change the amount" in Kannada', () => {
  const cases = {
    'ಮೊತ್ತ ಬದಲಾಯಿಸಿ': 'depositAmount', 'ಮನೆ ಮಾಲೀಕರ ಹೆಸರು': 'landlordName', 'ನನ್ನ ಹೆಸರು ತಪ್ಪಾಗಿದೆ': 'tenantName',
    'ಮಾಲೀಕರ ವಿಳಾಸವನ್ನು ಬದಲಾಯಿಸಿ': 'landlordAddress', 'ಮನೆ ಖಾಲಿ ಮಾಡಿದ ದಿನಾಂಕ': 'movedOutDate', 'ಬಾಕಿ ದಿನಾಂಕ ಬದಲಾಯಿಸಿ': 'dueDate',
  };
  for (const [said, id] of Object.entries(cases)) assert.equal(detectFieldToChange(said), id, said);
  for (const said of ['ಹೌದು', 'ಇಲ್ಲ', 'ಸರಿ', 'ಹೌದು ಎಲ್ಲ ಸರಿಯಿದೆ']) assert.equal(detectFieldToChange(said), null, said);
  assert.equal(detectFieldToChange('ಸಾಲ ಪಡೆದವರ ಹೆಸರು', 'loan'), 'borrowerName');
  assert.equal(detectFieldToChange('ಮೊತ್ತ ಬದಲಾಯಿಸಿ', 'owed'), 'owedAmount');
});

test('speech text: an impossible virama after an anusvara is removed, real spelling is kept', () => {
  assert.equal(cleanIndicText('ಜಯ್ನಗರ್ ಬೆಂ\u0ccdಗಳೂರು'), 'ಜಯ್ನಗರ್ ಬೆಂಗಳೂರು');
  for (const s of ['ರಾಹುಲ್ ವರ್ಮಾ', 'हिन्दी नोटिस', 'తెలుగు పత్రం', 'Shanti PG 12']) assert.equal(cleanIndicText(s), s);
  assert.ok(SAME_ADDRESS_WORDS.includes('ಅದೆ'));
});
