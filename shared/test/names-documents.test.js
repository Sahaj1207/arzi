// "It's not taking Aadhaar card when spoken, and see the STT when we say our name" (live test, 2026-12-13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractName, parseFieldAnswer, isValidFieldValue, fieldsFor, isEmergency } from '../src/index.js';

const doc = fieldsFor('nameAffidavit').find((f) => f.id === 'correctDocument');
const parse = (s) => parseFieldAnswer(doc, s);

test('Aadhaar card in the spellings speech engines write, in every full language', () => {
  for (const s of [
    'Aadhaar card', 'Aadhar', 'Adhar card', 'Adhaar card', 'Adar card', 'a dhar card', 'Aadhaarcard', 'on my Aadhaar card.', 'Aadhaar card number 1234 5678 9012',
    'आधार कार्ड', 'आधारकार्ड', 'अधार कार्ड', 'आद्हार कार्ड', 'आधार कार्डवर', 'ఆధార్ కార్డు', 'ఆధార్‌కార్డ్', 'ಆಧಾರ್ ಕಾರ್ಡ್', 'ಆಧಾರ್‌ಕಾರ್ಡ್‌ನಲ್ಲಿ',
  ])
    assert.deepEqual(parse(s), { doc: 'aadhaar' }, s);
  for (const s of ['PAN card', 'pancard', 'पान कार्ड', 'पैन कार्ड', 'ಪ್ಯಾನ್ ಕಾರ್ಡ್']) assert.deepEqual(parse(s), { doc: 'pan' }, s);
  assert.deepEqual(parse('ಪಾಸ್‌ಪೋರ್ಟ್'), { doc: 'passport' });
  assert.deepEqual(parse('ಅಂಕಪಟ್ಟಿ'), { doc: 'marksheet' });
  assert.deepEqual(parse('ration card'), { doc: 'ration' });
});

test('a likely mishearing is only a guess; numbers and unclear answers are still refused', () => {
  for (const s of ['Odd Hard Card', 'All at heart card', 'My odd to hard card', 'other card']) assert.deepEqual(parse(s), { doc: 'aadhaar', guess: true }, s);
  assert.deepEqual(parse('pen card'), { doc: 'pan', guess: true });
  for (const s of ['1234 5678 9012', 'Aadhaar card and PAN card', 'card', 'banana']) assert.equal(parse(s), null, s);
});

test('every quick button is understood and is not an emergency word', () => {
  for (const key of doc.quick)
    for (const label of Object.values(doc.options[key].label)) {
      assert.deepEqual(parse(label), { doc: key }, label);
      assert.equal(isEmergency(label), false, label);
      assert.ok(isValidFieldValue(doc, parse(label)));
    }
});

test('names: greetings, introductions and extra details are dropped', () => {
  for (const [said, name] of [
    ['Hello, my name is Suresh Patil.', 'Suresh Patil'], ['Hi my name is Suresh Patil', 'Suresh Patil'], ['Yes my name is Priya', 'Priya'], ['So my name is Priya', 'Priya'],
    ['Myself Priya Sharma', 'Priya Sharma'], ['my good name is Priya', 'Priya'], ['my name Karthik Reddy', 'Karthik Reddy'], ['Hello, Suresh Patil', 'Suresh Patil'],
    ['My name is Priya and surname is Sharma', 'Priya Sharma'], ['My name is Priya, my father name is Ravi', 'Priya'], ['My name is Priya Sharma and I live in Pune', 'Priya Sharma'],
    ['My name is Priya P R I Y A', 'Priya'], ['P-R-I-Y-A', 'Priya'], ['नमस्ते मेरा नाम प्रिया शर्मा है', 'प्रिया शर्मा'], ['मैं प्रिया शर्मा हूँ', 'प्रिया शर्मा'],
    ['ನನ್ನ ಹೆಸರು ಪ್ರಿಯಾ', 'ಪ್ರಿಯಾ'], ['ನಮಸ್ಕಾರ ನನ್ನ ಪೂರ್ತಿ ಹೆಸರು ಪ್ರಿಯಾ ಶರ್ಮಾ', 'ಪ್ರಿಯಾ ಶರ್ಮಾ'], ['నా పేరు ప్రియ', 'ప్రియ'],
  ])
    assert.equal(extractName(said), name, said);
});

test('names: real names and businesses are left alone', () => {
  for (const s of [
    'Hi Tech Engineering', 'N. P. Cheranthi', 'A P J Abdul Kalam', 'N P Sharma', 'I V Subba Rao', 'Mr. Iyer', 'Sunrise College of Engineering', 'Money Care Services', 'Jitendra Joshi',
    'Okafor', 'Maya Nair', 'Hira Lal', 'Sohan Singh', 'Wellington D Souza', 'Naveen Kumar',
  ])
    assert.equal(extractName(s), s, s);
});

test('names: an answer that is clearly not a name is asked again', () => {
  for (const s of [
    'I lent money to my friend', 'what is this', 'thank you', 'Thank you for watching', 'you', 'hello', 'can you repeat', "I don't know", 'my landlord has not paid',
    'मुझे पता नहीं', 'मैंने पैसे दिए', 'मला माहीत नाही', 'నాకు తెలియదు', 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ',
  ])
    assert.equal(extractName(s), null, s);
});

test('names: "I am Sunita Patil" in Marathi, Telugu and Kannada; sentences are still asked again', () => {
  for (const [said, name] of [
    ['मी सुनीता पाटील', 'सुनीता पाटील'], ['मी प्रिया शर्मा आहे', 'प्रिया शर्मा'], ['నేను రవి కుమార్', 'రవి కుమార్'], ['ನಾನು ರಾಜು ಗೌಡ', 'ರಾಜು ಗೌಡ'], ['ನಮಸ್ಕಾರ, ನಾನು ರಾಜು ಗೌಡ', 'ರಾಜು ಗೌಡ'],
  ])
    assert.equal(extractName(said), name, said);
  for (const s of ['मी पैसे दिले', 'मी मित्राला पैसे दिले', 'నేను డబ్బు ఇచ్చాను', 'ನಾನು ಹಣ ಕೊಟ್ಟೆ', 'ನಾನು ಸ್ನೇಹಿತನಿಗೆ ಹಣ ಕೊಟ್ಟಿದ್ದೇನೆ']) assert.equal(extractName(s), null, s);
});
