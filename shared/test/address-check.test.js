// "It is taking anything spoken in address" (live test, 2026-12-13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addressCheck, parseFieldAnswer, fieldsFor, KIND_IDS, FAMILIES } from '../src/index.js';
import * as shared from '../src/index.js';

const field = fieldsFor('deposit').find((f) => f.type === 'address');
const parsed = (s) => parseFieldAnswer(field, s);

test('clearly not an address: asked again, in every full language', () => {
  for (const s of [
    "I don't know", 'hello hello', 'I lent money to my friend', 'what should I say', 'fifty thousand rupees', 'thank you very much', 'can you repeat that',
    'mujhe pata nahi', 'मुझे पता नहीं', 'मेरे पैसे वापस चाहिए', 'मला माहीत नाही', 'నాకు తెలియదు', 'నా డబ్బులు ఇవ్వలేదు', 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ', 'ನನ್ನ ಹಣ ಕೊಟ್ಟಿಲ್ಲ',
  ]) {
    assert.equal(addressCheck(s), 'no', s);
    assert.equal(parsed(s), null, s);
  }
});

test('normal addresses go straight through', () => {
  for (const s of [
    '12 MG Road, Pune', 'Flat 7 Green Park Society Baner Pune 411045', 'Room 12, Shanti PG, Kothrud, Pune 411 038', '22 mg road camp Pune 411001',
    '8pod road, Kothru Pune 411, 038', 'House number 4 Shivajinagar Latur', 'Plot 12 Rampur taluka Haveli district Pune', 'near bus stand, Rampura village',
    'फ्लैट 7, ग्रीन पार्क सोसाइटी, बानेर पुणे', 'गांव रामपुर, तहसील सदर, जिला आगरा', 'घर 4, शिवाजी नगर, लातूर', 'రూమ్ 12, శాంతి పీజీ, హైదరాబాద్', 'ಮನೆ 4, ಶಿವಾಜಿ ನಗರ, ಬೀದರ್ 585401',
    'ನಂಬರ್ 5, 2ನೇ ಕ್ರಾಸ್, ಜಯನಗರ, ಬೆಂಗಳೂರು',
  ])
    assert.equal(addressCheck(parsed(s)?.text), 'ok', s);
});

test('doubtful answers are kept, but must be read back', () => {
  for (const s of ['Ramesh Kumar Sharma', '15 March 2026', 'blue sky and green trees', 'Rampur Khurd', 'my house is very big', 'he took my money near MG Road Pune', 'I live in Kothrud'])
    assert.equal(addressCheck(parsed(s)?.text), 'unsure', s);
});

test('every sample address in every family and language needs no extra question', () => {
  let n = 0;
  const samples = [shared.DEPOSIT_SAMPLE, shared.LOAN_SAMPLE, ...FAMILIES.map((f) => f.sample)].filter(Boolean);
  const ids = new Set(KIND_IDS.flatMap((k) => fieldsFor(k).filter((f) => f.type === 'address').map((f) => f.id)));
  for (const sample of samples)
    for (const { fields } of Object.values(sample).filter((x) => x?.fields))
      for (const [id, v] of Object.entries(fields))
        if (ids.has(id)) {
          assert.equal(addressCheck(v.text), 'ok', v.text);
          n += 1;
        }
  assert.ok(n >= 15, `checked ${n}`);
});
