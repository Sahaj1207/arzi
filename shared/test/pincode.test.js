import test from 'node:test';
import assert from 'node:assert/strict';
import { findPincode, withPincode, parsePincodeAnswer } from '../src/index.js';

const seen = (s) => {
  const p = findPincode(s);
  return p && [p.ok, p.digits];
};

test('a good pincode is found however it is written, in every language', () => {
  for (const s of [
    'Room 12, Shanti PG, Kothrud, Pune 411038',
    'Kothrud, Pune 411 038',
    'Kothrud, Pune - 411-038',
    'Kothrud Pune.411038',
    'Pune 411,038',
    'Flat 12 411038',
    'Pune 4 1 1 0 3 8',
    'Kothrud Pune pincode is 411038 Maharashtra',
    'कोथरूड पुणे ४११०३८',
    'पुणे पिनकोड 411 038',
    'ಜಯನಗರ ಬೆಂಗಳೂರು ೪೧೧೦೩೮',
    'కోత్రుడ్ పూణే ౪౧౧౦౩౮',
    'Pune four one one zero three eight',
    'Pune four double one zero thirty eight',
    'पुणे चार एक एक शून्य तीन आठ',
    'ಪುಣೆ ನಾಲ್ಕು ಒಂದು ಒಂದು ಸೊನ್ನೆ ಮೂರು ಎಂಟು',
    'పూణే నాలుగు ఒకటి ఒకటి సున్నా మూడు ఎనిమిది',
  ])
    assert.deepEqual(seen(s), [true, '411038'], s);
});

test('a wrong pincode is found: too long, too short, or starting with 0', () => {
  const bad = { 'Pune 411-0380': '411-0380', 'Pune 41103': '41103', 'Pune 4110': '4110', 'Pune pincode 411': '411', 'Pune 011038': '011038', 'Flat 12 4110380': '4110380', 'Pune 4 1 1 0 3 8 0': '4 1 1 0 3 8 0', 'ಬೆಂಗಳೂರು ೫೬೦೦೪': '೫೬೦೦೪' };
  for (const [s, raw] of Object.entries(bad)) {
    const p = findPincode(s);
    assert.equal(p?.ok, false, s);
    assert.equal(p.raw, raw, s);
  }
});

test('an address without a pincode is left alone', () => {
  for (const s of ['12 MG Road, Kothrud, Pune', 'Flat 1204', 'Plot No. 12045, Wakad, Pune', 'House 45/2, Sector 62, Noida', 'Survey no 1234/5, Baner', 'Near Das Nagar, 2nd floor', 'Baner, call 9876543210', 'Sector four, Noida', 'ಮನೆ 1204'])
    assert.equal(findPincode(s), null, s);
  assert.deepEqual(seen('Plot 12045, Pune 411038'), [true, '411038']);
});

test('the pincode is put back as six digits, added, or removed', () => {
  const put = (s, pin) => withPincode(s, findPincode(s), pin);
  assert.equal(put('Kothrud, Pune 411-0380', '411038'), 'Kothrud, Pune 411038');
  assert.equal(put('Kothrud, Pune 411 038, Maharashtra', '411038'), 'Kothrud, Pune 411038, Maharashtra');
  assert.equal(put('Kothrud, Pune 411-0380', ''), 'Kothrud, Pune');
  assert.equal(put('Kothrud, Pune pincode 411', ''), 'Kothrud, Pune');
  assert.equal(withPincode('Kothrud, Pune', null, '411038'), 'Kothrud, Pune, 411038');
});

test('the answer to "say the pincode again"', () => {
  for (const s of ['411038', '411 038', 'it is 4 1 1 0 3 8', 'Flat 12, Pune 411038', 'four one one zero three eight', 'four lakh eleven thousand thirty eight', 'चार एक एक शून्य तीन आठ', 'నాలుగు ఒకటి ఒకటి సున్నా మూడు ఎనిమిది', 'ನಾಲ್ಕು ಒಂದು ಒಂದು ಸೊನ್ನೆ ಮೂರು ಎಂಟು'])
    assert.deepEqual(parsePincodeAnswer(s), { pin: '411038' }, s);
  assert.deepEqual(parsePincodeAnswer('41103'), { bad: '41103' });
  assert.deepEqual(parsePincodeAnswer('011038'), { bad: '011038' });
  for (const s of ['no', "I don't know", 'पता नहीं', 'माहीत नाही', 'తెలియదు', 'ಗೊತ್ತಿಲ್ಲ']) assert.deepEqual(parsePincodeAnswer(s), { none: true }, s);
  assert.equal(parsePincodeAnswer('Pune'), null);
});
