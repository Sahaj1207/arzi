// Silence, noise and "so, what should I do now?" are not a case (reported on finale day).
import test from 'node:test';
import assert from 'node:assert/strict';
import { isNoStory, detectIntent, isEmergency } from '../src/index.js';

const NOT_A_STORY = [
  '', '.', 'you', 'Thank you.', 'Thanks for watching!', 'Bye.', 'Hello', 'Okay', 'So, what should I do now?', 'What should I do now?', 'So what do I do next',
  'So what should I do now please help me', 'Can you hear me?', 'hello hello mic testing', 'How does this work?',
  'प्यार', 'प्रस्तुति प्रस्तुति', 'झाल', 'धन्यवाद', 'अब मैं क्या करूँ?', 'अब मुझे क्या करना चाहिए', 'ab main kya karu', 'देखने के लिए धन्यवाद',
  'आता मी काय करू?', 'मी आता काय करावे', 'ఇప్పుడు నేను ఏమి చేయాలి?', 'ఇప్పుడు నేను ఏం చేయాలి', 'ಈಗ ನಾನು ಏನು ಮಾಡಬೇಕು?',
];
const STORIES = [
  'My landlord has not returned my deposit', 'My college is not refunding my fees', 'refund', 'my money', 'He owes me money', 'My friend cheated me',
  'My boss fired me', 'My neighbour plays loud music', 'What should I do, my neighbour plays loud music', 'divorce', 'The shop sold me a bad phone', 'police took my bike',
  'मेरा मकान मालिक डिपॉजिट वापस नहीं कर रहा', 'मेरे पैसे नहीं मिले', 'पड़ोसी बहुत परेशान करता है', 'घरमालक माझे पैसे देत नाही', 'शेजारी खूप त्रास देतो',
  'నా డబ్బు ఇవ్వలేదు', 'పక్కింటి వాళ్ళు గొడవ చేస్తున్నారు', 'ನನ್ನ ಹಣ ಕೊಟ್ಟಿಲ್ಲ', 'ಪಕ್ಕದ ಮನೆಯವರು ಗಲಾಟೆ ಮಾಡುತ್ತಾರೆ', 'I need a notary affidavit',
];
for (const s of NOT_A_STORY) test(`not a story: "${s}"`, () => { assert.equal(isNoStory(s), true); assert.notEqual(detectIntent(s).intent, 'emergency'); });
for (const s of STORIES) test(`a story: "${s}"`, () => assert.equal(isNoStory(s), false));

test('real danger still stops everything', () => {
  for (const s of ['help me', 'Please help me!', 'help me he is hitting me', 'What should I do now, he is beating me', 'What should I do, he threatened to kill me, help me',
    'what should I do this is an emergency', 'what should I do my father is having a heart attack', 'help me get out he locked me', 'बचाओ', 'पति मारता है अब मैं क्या करूँ'])
    assert.equal(isEmergency(s), true, s);
  for (const s of ['so what should I do now please help me', 'please help me with a notice', 'help me write a legal notice']) assert.equal(isEmergency(s), false, s);
});
