import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectIntent, isEmergency, detectLanguageSwitch, detectFieldToChange, parseYesNo, parseConsent } from '../src/index.js';

const intent = (text) => detectIntent(text).intent;

test('deposit problems in English, Hinglish, Hindi and Marathi', () => {
  assert.equal(intent('My landlord has not returned my security deposit'), 'deposit');
  assert.equal(intent('PG owner ne mera deposit wapas nahi kiya'), 'deposit');
  assert.equal(intent('मकान मालिक ने मेरा डिपॉज़िट वापस नहीं किया'), 'deposit');
  assert.equal(intent('मकान मालिक मेरे पैसे वापस नहीं दे रहा'), 'deposit');
  assert.equal(intent('घरमालकाने माझी अनामत रक्कम परत दिली नाही'), 'deposit');
  assert.equal(intent('advance paisa nahi mila'), 'deposit');
});

test('other problems are recognised as not deposit', () => {
  assert.equal(intent('My employer fired me without notice'), 'other');
  assert.equal(intent('मेरा तलाक का केस है'), 'other');
  assert.equal(intent(''), 'empty');
});

test('violence or emergency always wins, even mid-deposit story', () => {
  assert.equal(intent('Landlord hit me when I asked for my deposit'), 'emergency');
  assert.equal(intent('मालिक ने मुझे मारा'), 'emergency');
  assert.equal(intent('jaan se maarne ki dhamki di'), 'emergency');
  assert.equal(intent('घरमालकाने मारहाण केली'), 'emergency');
  assert.equal(intent('bachao'), 'emergency');
  assert.equal(intent('mere pita ne deposit diya tha'), 'deposit'); // "pita" = father, not "beaten"
});

test('"help me" or an emergency as the reason for a loan does not stop the notice', () => {
  for (const s of [
    'I lent money to my friend',
    'I lent money to my friend please help me',
    'I lent money to my friend for a medical emergency and he has not returned it',
    'I lent money to my friend for his heart attack treatment',
  ])
    assert.equal(intent(s), 'loan', s);
  assert.equal(intent('please help me my college is not refunding my fees'), 'owed');
  assert.equal(intent('help me get my deposit back from my landlord'), 'deposit');
  assert.equal(isEmergency('it was for a medical emergency'), false);
});

test('"lent" misheard as learnt, land or rent still goes to the loan notice', () => {
  for (const s of [
    'on 10th June 2026 I learnt 50,000 rupees to my friend Suresh Patil through UPI. He lives at Green Park. But he has not returned it.',
    'My name is Amit and I live at Flat 7. I learnt 50,000 rupees to my friend and he has not returned it',
    'I learnt money to my friend',
    'I land money to my friend',
    'I rent money to my friend',
    'I have learned Rs. 50,000 to Suresh and he is not returning it',
    'I land fifty thousand rupees to my cousin',
    'I learnt my friend 20000 rupees',
    'I learnt money to my friend please help me',
  ])
    assert.equal(intent(s), 'loan', s);
});

test('real land, rent and learning stories are not turned into loans', () => {
  for (const [s, want, category] of [
    ['My brother took my land and will not give it back', 'other', 'property'],
    ['I sold land worth 50,000 rupees to my friend', 'other', 'property'],
    ['I rent a flat and the owner has not returned my deposit', 'deposit'],
    ['I rented a room for 5000 rupees and paid a deposit to my landlord', 'deposit'],
    ['I rent 5000 rupees to my landlord and he did not return my deposit', 'deposit'],
    ['I learnt that my college will not refund my fees', 'owed'],
    ['I learnt money to my friend and he hit me', 'emergency'],
  ]) {
    const r = detectIntent(s);
    assert.equal(r.intent, want, s);
    if (category) assert.equal(r.category, category, s);
  }
  assert.notEqual(intent('I rent 5000 rupees to the landlord every month'), 'loan');
  assert.notEqual(intent('I learned driving from my friend'), 'loan');
});

test('real emergencies still stop everything, also inside a money story', () => {
  for (const s of [
    'help me', 'please help me', 'this is an emergency', 'medical emergency', 'my father is having a heart attack',
    'I lent money to my friend and he hit me', 'I lent money to my friend and he threatened to kill me, help me',
    'this is an emergency, my landlord has my deposit', 'help me my landlord slapped me and kept my deposit', 'I am in danger',
    'he attacked me for the loan',
  ]) {
    assert.ok(isEmergency(s), s);
    assert.equal(intent(s), 'emergency', s);
  }
});

test('yes / no', () => {
  for (const y of ['yes', 'Yes, that is right', 'haan', 'हाँ', 'हां जी', 'ji haan sahi hai', 'होय', 'हो बरोबर', 'ठीक है']) {
    assert.equal(parseYesNo(y), 'yes', y);
  }
  for (const n of ['no', 'nahi', 'नहीं', 'नाही', 'नको', 'not correct', 'sahi nahi hai', 'बरोबर नाही', 'galat hai']) {
    assert.equal(parseYesNo(n), 'no', n);
  }
  assert.equal(parseYesNo('umm'), null);
  assert.equal(parseYesNo(''), null);
});

test('switching language by voice', () => {
  assert.equal(detectLanguageSwitch('Speak in Marathi'), 'mr');
  assert.equal(detectLanguageSwitch('marathi mein bolo'), 'mr');
  assert.equal(detectLanguageSwitch('मराठीत बोला'), 'mr');
  assert.equal(detectLanguageSwitch('हिंदी में बोलिए'), 'hi');
  assert.equal(detectLanguageSwitch('English please'), 'en');
  assert.equal(detectLanguageSwitch('मराठी'), 'mr');
  assert.equal(detectLanguageSwitch('my landlord is from a Marathi family who lives nearby'), null);
  assert.equal(detectLanguageSwitch('Hindi or English'), null);
});

test('consent answers', () => {
  for (const a of ['yes, I understood and I agree', 'I agree', 'हाँ, मुझे समझ आ गया और मैं सहमत हूँ', 'haan samajh gaya', 'हो, मला समजले आणि मी सहमत आहे']) {
    assert.equal(parseConsent(a), 'agree', a);
  }
  for (const a of ['no', 'I do not agree', 'समझ नहीं आया', 'मला समजले नाही', 'nahi']) {
    assert.equal(parseConsent(a), 'no', a);
  }
  assert.equal(parseConsent('English please'), 'english');
  assert.equal(parseConsent('अंग्रेज़ी में सुनाओ'), 'english');
  assert.equal(parseConsent('इंग्रजीत वाचा'), 'english');
  assert.equal(parseConsent('phir se padho'), 'repeat');
  assert.equal(parseConsent('पुन्हा वाचा'), 'repeat');
  assert.equal(parseConsent('hmm'), null);
});

test('which field to correct', () => {
  assert.equal(detectFieldToChange('Change the amount'), 'depositAmount');
  assert.equal(detectFieldToChange('amount galat hai'), 'depositAmount');
  assert.equal(detectFieldToChange('रक्कम बदला'), 'depositAmount');
  assert.equal(detectFieldToChange('my name is wrong'), 'tenantName');
  assert.equal(detectFieldToChange('मालिक का नाम बदलो'), 'landlordName');
  assert.equal(detectFieldToChange('landlord address is wrong'), 'landlordAddress');
  assert.equal(detectFieldToChange('mera pata galat hai'), 'tenantAddress');
  assert.equal(detectFieldToChange('the date I moved out'), 'movedOutDate');
  assert.equal(detectFieldToChange('change the date'), null); // ambiguous: ask which date
});

test('money owed (other) goes to the money-owed family; deposits, loans and disputes do not', () => {
  for (const text of [
    'My college is not refunding my fees of one lakh after I withdrew',
    'My employer has not paid my salary',
    'Client has not paid my freelance invoice',
    'I booked a hotel and paid advance, they refused refund',
    'मेरी कॉलेज फीस वापस नहीं मिली',
    'कंपनी ने तीन महीने की सैलरी नहीं दी',
    'मी कोचिंगची फी भरली पण परत दिली नाही',
    'నా జీతం ఇవ్వలేదు',
  ]) {
    assert.equal(intent(text), 'owed', text);
  }
  assert.equal(intent('advance paisa nahi mila'), 'deposit'); // "advance" alone: still a deposit
  assert.equal(intent('My landlord did not return my deposit'), 'deposit');
  assert.equal(intent('I lent my friend 20000 and he has not returned it'), 'loan');
  // Property and family disputes stay with a lawyer, even with money in the story.
  assert.deepEqual(detectIntent('builder took booking advance and not refunded'), { intent: 'other', category: 'property' });
  assert.deepEqual(detectIntent('my husband has not paid maintenance'), { intent: 'other', category: 'family' });
});

test('Kannada stories are routed like the other full languages', () => {
  const cases = [
    ['ನನ್ನ ಗಂಡ ನನ್ನನ್ನು ಹೊಡೆಯುತ್ತಿದ್ದಾನೆ', 'emergency'],
    ['ಮಾಲೀಕರು ನನ್ನನ್ನು ಕೊಲ್ಲುತ್ತೇನೆ ಎಂದು ಬೆದರಿಸುತ್ತಿದ್ದಾರೆ', 'emergency'],
    ['ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಮೋಸ ಮಾಡಿ ನನ್ನ ಹಣ ತೆಗೆದುಕೊಂಡರು', 'cyber'],
    ['ಮನೆ ಮಾಲೀಕರು ನನ್ನ ಡೆಪಾಸಿಟ್ ವಾಪಸ್ ಕೊಟ್ಟಿಲ್ಲ', 'deposit'],
    ['ನನ್ನ ಡೆಪಾಸಿಟ್ಟನ್ನು ಓನರ್ ಕೊಡ್ತಿಲ್ಲ', 'deposit'],
    ['ನನ್ನ ಸ್ನೇಹಿತನಿಗೆ ಹಣ ಕೊಟ್ಟೆ, ಅವನು ವಾಪಸ್ ಕೊಟ್ಟಿಲ್ಲ', 'loan'],
    ['ನನ್ನ ಕಂಪನಿ ಎರಡು ತಿಂಗಳ ಸಂಬಳ ಕೊಟ್ಟಿಲ್ಲ', 'owed'],
    ['ಕಾಲೇಜು ನನ್ನ ಫೀಸ್ ಹಿಂದಿರುಗಿಸಿಲ್ಲ', 'owed'],
    ['ನನಗೆ ನೋಟರಿ ಅಫಿಡವಿಟ್ ಬೇಕು', 'nameAffidavit'],
    ['ಆಧಾರ್ ಕಾರ್ಡ್‌ನಲ್ಲಿ ನನ್ನ ಹೆಸರು ತಪ್ಪಾಗಿದೆ', 'nameAffidavit'],
  ];
  for (const [said, want] of cases) assert.equal(detectIntent(said).intent, want, said);
  const category = (s) => detectIntent(s).category;
  assert.equal(category('ನನ್ನ ಅಣ್ಣ ಅಪ್ಪನ ಜಮೀನಿನಲ್ಲಿ ನನ್ನ ಪಾಲು ಕೊಡುತ್ತಿಲ್ಲ'), 'property');
  assert.equal(category('ನನ್ನ ಹೆಂಡತಿ ವಿಚ್ಛೇದನ ಕೇಳುತ್ತಿದ್ದಾಳೆ'), 'family');
  assert.equal(category('ನನಗೆ ಜಾತಿ ಪ್ರಮಾಣ ಪತ್ರ ಬೇಕು'), 'certificate');
});

test('"is beating me" stops the interview in every full language; places and paint do not', () => {
  for (const s of ['My husband is beating me', 'he beats me', 'मेरा पति मुझे मारता है', 'नवरा मला मारतो', 'నా భర్త నన్ను కొడతాడు', 'ಅವನು ನನಗೆ ಹೊಡೀತಾನೆ'])
    assert.ok(isEmergency(s), s);
  for (const s of ['ಕೊಲ್ಲಾಪುರ ರಸ್ತೆ, ಬೆಳಗಾವಿ', 'ಕೊಲ್ಲೂರು', 'ಮನೆಗೆ ಬಣ್ಣ ಹೊಡೆಸಿದ್ದಾರೆ', 'ದಾಳಿಂಬೆ ತೋಟ']) assert.ok(!isEmergency(s), s);
  assert.equal(detectIntent('Someone cheated me online and took my money').intent, 'cyber');
});
