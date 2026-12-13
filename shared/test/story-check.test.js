import test from 'node:test';
import assert from 'node:assert/strict';
import { storyConflicts, storyAmounts, pickStoryValue, getField } from '../src/index.js';

const deposit = (amount, name = 'Priya Sharma') => ({ tenantName: { text: name }, depositAmount: { amount } });
const differ = (story, fields, kind = 'deposit') => storyConflicts(kind, fields, story).map((c) => [c.field, c.story.amount ?? c.story.text]);

test('amounts in the story: words and digits in every language', () => {
  const cases = {
    'he took ₹20,000 from me': [20000],
    'deposit of 20000 not returned': [20000],
    'twenty thousand rupees': [20000],
    'bees hazaar ka deposit tha 3 mahine pehle': [20000],
    'मैंने बीस हज़ार रुपये दिए थे': [20000],
    'मी वीस हजार रुपये दिले होते': [20000],
    'నేను ఇరవై వేల రూపాయలు కట్టాను': [20000],
    'ನಾನು ಇಪ್ಪತ್ತೈದು ಸಾವಿರ ರೂಪಾಯಿ ಕೊಟ್ಟೆ': [25000],
    'ನಾನು ೨೫೦೦೦ ರೂಪಾಯಿ ಕೊಟ್ಟೆ': [25000],
    '500 rupees': [500],
    'rent 8,000 and deposit 25,000': [8000, 25000],
  };
  for (const [s, want] of Object.entries(cases)) assert.deepEqual(storyAmounts(s), want, s);
});

test('years, pincodes, flat numbers, phone numbers and durations are not amounts', () => {
  for (const s of ['I left in March 2026', 'on 15/03/2026', 'Flat 1204 in Pune 411038', 'call 9876543210', '3 months ago', '500 days', 'two of us in room 1204'])
    assert.deepEqual(storyAmounts(s), [], s);
});

test('a different amount is found; the same one, in any wording, is not', () => {
  assert.deepEqual(differ('my landlord kept my deposit of 20,000', deposit(25000)), [['depositAmount', 20000]]);
  assert.deepEqual(differ('बीस हज़ार डिपॉज़िट नहीं दिया', deposit(25000, 'प्रिया शर्मा')), [['depositAmount', 20000]]);
  assert.deepEqual(differ('twenty five thousand deposit not returned', deposit(25000)), []);
  assert.deepEqual(differ('rent was 8,000 and the deposit 25,000', deposit(25000)), []);
  assert.deepEqual(differ('rent was 8,000 and the deposit 20,000', deposit(25000)), [['depositAmount', 20000]]);
  assert.deepEqual(differ('my landlord has not returned my deposit', deposit(25000)), []);
  assert.deepEqual(differ('I lent him 40,000', { lenderName: { text: 'Amit' }, loanAmount: { amount: 50000 } }, 'loan'), [['loanAmount', 40000]]);
  assert.deepEqual(differ('salary of 30 thousand is pending', { claimantName: { text: 'Amit' }, owedAmount: { amount: 35000 } }, 'owed'), [['owedAmount', 30000]]);
});

test('a different name is found after "my name is" in five languages', () => {
  const cases = [
    ['my name is Priya Sharma I left my PG', 'Riya Varma', 'Priya Sharma'],
    ['mera naam Priya Sharma hai aur deposit nahi mila', 'Riya Varma', 'Priya Sharma'],
    ['maza naav Priya Sharma aahe', 'Riya Varma', 'Priya Sharma'],
    ['naa peru Priya Sharma, deposit ivvaledu', 'Riya Varma', 'Priya Sharma'],
    ['मेरा नाम प्रिया शर्मा है', 'रिया वर्मा', 'प्रिया शर्मा'],
    ['माझे नाव प्रिया शर्मा आहे', 'रिया वर्मा', 'प्रिया शर्मा'],
    ['నా పేరు ప్రియా శర్మ నేను ఖాళీ చేశాను', 'రియా వర్మ', 'ప్రియా శర్మ'],
    ['ನನ್ನ ಹೆಸರು ರವಿ ಕುಮಾರ್ ನಾನು ಮನೆ ಖಾಲಿ ಮಾಡಿದೆ', 'ಸುರೇಶ್ ಗೌಡ', 'ರವಿ ಕುಮಾರ್'],
  ];
  for (const [story, said, want] of cases) {
    assert.deepEqual(differ(story, deposit(25000, said)), [['tenantName', want]], story);
    assert.deepEqual(differ(story, deposit(25000, want)), [], story);
  }
});

test('names that do not really differ, or cannot be compared, are not questioned', () => {
  assert.deepEqual(differ('my name is Priya and I left', deposit(1000)), []); // first name only
  assert.deepEqual(differ('my name is Mr. priya sharma.', deposit(1000)), []);
  assert.deepEqual(differ('my name is Priya Sharma', deposit(1000, 'प्रिया शर्मा')), []); // two scripts
  assert.deepEqual(differ('my name is wrongly written on my Aadhaar', deposit(1000)), []);
  assert.deepEqual(differ('मेरा नाम अलग-अलग है', deposit(1000, 'प्रिया शर्मा')), []);
  assert.deepEqual(differ('माझे नाव वेगवेगळे आहे', deposit(1000, 'प्रिया शर्मा')), []);
  assert.deepEqual(differ('నా పేరు వేర్వేరుగా ఉంది', deposit(1000, 'ప్రియా శర్మ')), []);
  assert.deepEqual(differ('my name is on the agreement', deposit(1000)), []);
  assert.deepEqual(differ('the owner name is Rajesh', deposit(1000)), []);
});

test('choosing one of the two values', () => {
  const amount = { story: { amount: 20000 }, said: { amount: 25000 } };
  const f = getField('depositAmount');
  assert.equal(pickStoryValue(f, '₹20,000', amount), amount.story);
  assert.equal(pickStoryValue(f, 'pachchis hazaar', amount), amount.said);
  assert.equal(pickStoryValue(f, '30000', amount), null);
  const name = { story: { text: 'Priya Sharma' }, said: { text: 'Riya Sharma' } };
  const n = getField('tenantName');
  assert.equal(pickStoryValue(n, 'Priya Sharma', name), name.story);
  assert.equal(pickStoryValue(n, 'Riya', name), name.said);
  assert.equal(pickStoryValue(n, 'Sharma', name), null);
});
