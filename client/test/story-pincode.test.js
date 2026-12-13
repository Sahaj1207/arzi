// The pincode check and "Which is right?" inside the real interview.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runInterview, runCorrection } from '../src/conversation/interview.js';
import { groupNumbersForSpeech } from '../src/voice/speechText.js';
import { KIND_IDS, LANGUAGES, fieldsFor, t } from '@arzi/shared';

const today = new Date(2026, 10, 27);
function fakeIo(answers, lang = 'en') {
  const queue = [...answers];
  const io = {
    lang, asked: [], updates: [], left: queue,
    getLang: () => io.lang, setLang: (l) => (io.lang = l), say: async () => {}, update: (p) => io.updates.push(p),
    ask: async ({ prompt, parse, buttons }) => {
      io.asked.push({ prompt, buttons });
      for (;;) {
        if (!queue.length) return { status: 'aborted' };
        const text = queue.shift();
        const value = await parse(text);
        if (value !== null) return { status: 'answer', text, value };
      }
    },
  };
  return io;
}
const interview = (o = {}) => [
  o.story ?? 'My landlord has not returned my security deposit', 'yes',
  o.name ?? 'Ramesh Kumar', 'yes',
  ...(o.address ?? ['12 MG Road, Kothrud, Pune']),
  'Suresh Sharma', 'yes', 'same', '25000', 'yes', '15 March 2026', 'yes', 'three months', 'yes',
  'yes', ...(o.after ?? []),
];
const run = async (o, lang) => {
  const io = fakeIo(interview(o), lang);
  const r = await runInterview(io, { today });
  assert.equal(io.left.length, 0, 'every answer was used');
  return { io, r, prompts: io.asked.map((a) => a.prompt) };
};

test('a 7-digit pincode: only the pincode is asked again, read back and put in the address', async () => {
  const { r, prompts } = await run({ address: ['12 MG Road, Pune 411-0380', '41103', '411 038', 'yes'] });
  assert.equal(r.outcome, 'ready');
  assert.ok(prompts.includes('The pincode should have 6 digits. I heard 411-0380. Please say the pincode again.'));
  assert.ok(prompts.includes('The pincode should have 6 digits. I heard 41103. Please say the pincode again.'));
  assert.ok(prompts.includes('I heard: 411038. Is that right? Say yes or no.'));
  assert.equal(r.fields.tenantAddress.text, '12 MG Road, Pune 411038');
  assert.equal(r.fields.landlordAddress.text, '12 MG Road, Pune 411038'); // "same"
  assert.match(groupNumbersForSpeech('I heard: 411038.'), /4 1 1, 0 3 8/); // digit by digit aloud
  assert.match(groupNumbersForSpeech('I heard 411-0380.'), /4 1 1, 0 3 8 0/);
});

test('"no" to the pincode read-back asks again; a pincode starting with 0 says why', async () => {
  const { r, prompts } = await run({ address: ['MG Road, Pune 011038', '411039', 'no', '411038', 'yes'] });
  assert.ok(prompts.some((p) => p.startsWith('A pincode cannot start with 0.')));
  assert.ok(prompts.includes('Please say the 6-digit pincode again.'));
  assert.equal(r.fields.tenantAddress.text, 'MG Road, Pune 411038');
});

test('no pincode: not asked; "skip" drops a wrong one and goes on', async () => {
  const plain = await run({});
  assert.ok(!plain.prompts.some((p) => /pincode/i.test(p)));
  const skipped = await run({ address: ['MG Road, Pune 41103', 'no'] });
  assert.equal(skipped.r.fields.tenantAddress.text, 'MG Road, Pune');
});

test('every address in every family and language asks again for a wrong pincode', async () => {
  let n = 0;
  for (const kind of KIND_IDS)
    for (const f of fieldsFor(kind).filter((x) => x.type === 'address'))
      for (const { code } of LANGUAGES) {
        for (const wrong of ['411-0380', '41103800']) {
          const io = fakeIo([`MG Road, Pune ${wrong}`, '411038'], code);
          await runCorrection(io, { fields: {}, kind, startWith: f.id, today });
          assert.equal(io.asked[1].prompt, t(code, 'pincodeAgain', { value: wrong }), `${kind}.${f.id} ${code} ${wrong}`);
          n += 1;
        }
      }
  assert.ok(n >= 80, String(n));
});

test('AI mode: a wrong pincode taken from the story is asked again too', async () => {
  const io = fakeIo(['My landlord has not returned my security deposit', 'yes', '411038', 'yes']);
  await runInterview(io, { today, aiStory: async () => ({ fields: { tenantAddress: { text: 'MG Road, Pune 411-0380' } }, facts: [] }) });
  assert.match(io.asked[2].prompt, /I heard 411-0380/);
  assert.equal(io.updates.filter((u) => u.fields).at(-1).fields.tenantAddress.text, 'MG Road, Pune 411038');
});

test('the story has another amount: asked once, after the summary, with both values as buttons', async () => {
  const story = 'My landlord has not returned my deposit of twenty thousand rupees';
  const { io, r, prompts } = await run({ story, after: ['₹20,000'] });
  assert.equal(prompts.at(-1), 'Your story says ₹20,000, but you said ₹25,000. Which is right?');
  assert.match(prompts.at(-2), /everything correct/i);
  assert.deepEqual(io.asked.at(-1).buttons.map((b) => b.label), ['₹20,000', '₹25,000']);
  assert.deepEqual(r.fields.depositAmount, { amount: 20000 });
  const kept = await run({ story, after: ['25 thousand'] });
  assert.deepEqual(kept.r.fields.depositAmount, { amount: 25000 });
});

test('the story has another name: the same question; both can differ', async () => {
  const { r, prompts } = await run({ story: 'My name is Rakesh Patil. My landlord has not returned my deposit of 20,000', after: ['₹25,000', 'Rakesh Patil'] });
  assert.equal(prompts.at(-1), 'Your story says Rakesh Patil, but you said Ramesh Kumar. Which is right?');
  assert.equal(r.fields.tenantName.text, 'Rakesh Patil');
  assert.deepEqual(r.fields.depositAmount, { amount: 25000 });
});

test('story and details agree: nothing extra is asked', async () => {
  const { prompts } = await run({ story: 'My name is Ramesh Kumar, my landlord has not returned my deposit of 25,000' });
  assert.ok(!prompts.some((p) => /Which is right/.test(p)));
});

test('an address that is not one is asked again; a doubtful one is read back; a good one is not', async () => {
  const good = await run({});
  assert.ok(!good.prompts.some((p) => p.startsWith('I heard: 12 MG Road')));
  const junk = await run({ address: ["I don't know", 'I lent money to my friend', '12 MG Road, Pune'] });
  assert.equal(junk.r.fields.tenantAddress.text, '12 MG Road, Pune');
  const village = await run({ address: ['Rampur Khurd', 'yes'] });
  assert.ok(village.prompts.includes('I heard: Rampur Khurd. Is that right? Say yes or no.'));
  assert.equal(village.r.fields.tenantAddress.text, 'Rampur Khurd');
  const wrong = await run({ address: ['blue sky green trees', 'no', '12 MG Road, Pune'] });
  assert.equal(wrong.r.fields.tenantAddress.text, '12 MG Road, Pune');
});

test('the document question has tap buttons; a misheard Aadhaar is read back, a clear one is not', async () => {
  for (const [lang, label] of [['en', 'Aadhaar card'], ['hi', 'आधार कार्ड']]) {
    const io = fakeIo([label, 'yes'], lang);
    const r = await runCorrection(io, { fields: {}, kind: 'nameAffidavit', startWith: 'correctDocument', today });
    assert.deepEqual(io.asked[0].buttons.map((b) => b.key), ['aadhaar', 'pan', 'passport', 'marksheet']);
    assert.equal(io.asked[0].buttons[0].label, label);
    assert.deepEqual(r.fields.correctDocument, { doc: 'aadhaar' });
  }
  const io = fakeIo(['odd hard card', 'no', 'other card', 'yes', 'yes']);
  const r = await runCorrection(io, { fields: {}, kind: 'nameAffidavit', startWith: 'correctDocument', today });
  assert.equal(io.asked[1].prompt, 'I heard: Aadhaar card. Is that right? Say yes or no.');
  assert.deepEqual(r.fields.correctDocument, { doc: 'aadhaar' }); // the guess mark is not stored
});
