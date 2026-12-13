// The citizen interview (core flow steps 2–3), as one readable async script.
//
//   1. Listen to the whole problem (until a ~3 s pause or the "done" tap, up to
//      2 minutes), then sort it into a lane:
//        lane 1 — a notice Arzi drafts: deposit or money lent → "Is that right?"
//        lane 2 — needs a lawyer (property, family, job, cheque bounce, consumer,
//                 other): no draft; a consultation summary for an advocate
//        lane 3 — violence, threats, cyber fraud: stop and show the helplines
//   1b. AI mode only (opts.aiStory): read every detail already in the story, plus
//      extra facts (the landlord's excuse, deductions…), confirm them in ONE summary,
//      and ask only for what is missing. Demo mode asks every field.
//   2. Ask the notice's fields (7 deposit / 8 loan) one by one. Every answer is read back ("I heard: …
//      Is that right?"); after 2 "no"s for one field, ask the user to type it.
//   3. Read a summary → "Is everything correct?" → fix any single field by
//      voice ("change the amount") → repeat until yes.
//
//   4. The story and the confirmed details disagree on the amount or the name? Ask once
//      which is right (buttons for both).
//
//   An address with a wrong pincode (not 6 digits, or starting with 0): the pincode alone is asked again.
//   On EVERY answer: violence/threat words stop everything and show the helplines;
//   "Speak in Marathi" switches language and repeats the question.
//
// It talks to the screen only through `io`, so tests can drive it with a fake:
//   io.ask({ prompt, parse, keyboard }) → { status: 'answer', text, value, via } | { status: 'aborted' }
//                                          (the UI handles retries, silence and typing)
//                                          (`preface`: said once before the prompt, e.g. the summary;
//                                          a tapped button answers at any moment, also while it is spoken)
//   io.say(text)        speak without listening
//   io.isTyping?.()     true when answers are typed (no speech): "type it again", not "say it again"
//   io.update(patch)    update what the screen shows
//   io.getLang() / io.setLang(code)
import {
  fieldsFor,
  isAffidavit,
  addressCheck,
  t,
  detectIntent,
  isNoStory,
  isEmergency,
  detectLanguageSwitch,
  detectFieldToChange,
  parseYesNo,
  parseFieldAnswer,
  displayFieldValue,
  speakFieldValue,
  isValidFieldValue,
  laneOf,
  formatINR,
  amountInWords,
  LARGE_AMOUNT,
  isBeta,
  parseOwnWork,
  dateProblem,
  findPincode,
  withPincode,
  parsePincodeAnswer,
  storyConflicts,
  pickStoryValue,
} from '@arzi/shared';

// Beta languages have no spoken-number or month parser yet: amounts get a number
// keypad and dates a date picker (names and addresses are taken as spoken).
const PICKER_TYPES = new Set(['amount', 'date', 'pending', 'promise']);

// Answers confirmed the moment they are given; everything else waits for the summary.
const CONFIRM_NOW = new Set(['name', 'amount', 'date', 'pending']);
// Tap answers: { key (label: btn_<key>), say (what the tap counts as) }. "Change" = "no",
// which in a summary leads to "Which detail do you want to change?".
const YES_NO = [{ key: 'yes', say: 'yes' }, { key: 'no', say: 'no' }];
const YES_NO_CHANGE = [...YES_NO, { key: 'change', say: 'no' }];
const OPTIONAL = new Set(['note', 'promise']);
const SKIP_NO = [{ key: 'no', say: 'no' }, { key: 'skip', say: 'no' }];

// The usual answers as buttons (Aadhaar card, PAN card…), in the user's language.
const quickButtons = (field) => (lang) =>
  field.quick.map((key) => {
    const label = field.options[key].label[lang] ?? field.options[key].label.en;
    return { key, label, say: label };
  });

class Stop extends Error {
  constructor(result) {
    super(result.outcome);
    this.result = result;
  }
}

const MAX_DESCRIBE_TRIES = 2;
const REJECTIONS_BEFORE_TYPING = 2;

// Consent for outside AI services is a checkbox on the home screen (not asked here);
// the AI helpers are only passed in when it is ticked.
export async function runInterview(io, opts = {}) {
  const s = createSession(io, opts);
  return s.guard(async () => {
    await s.askProblem();
    if (s.ctx.outcome) return s.ctx.outcome; // lane 2 (consultation) — lane 3 stops with an emergency
    // Fields with an `auto` value are not asked (shown and changeable in the summary).
    for (const f of fieldsFor(s.ctx.kind)) if (f.auto && !s.ctx.fields[f.id]) s.ctx.fields[f.id] = f.auto;
    const fromStory = await s.fromStory();
    const missing = fieldsFor(s.ctx.kind).filter((f) => !s.ctx.fields[f.id]);
    if (fromStory && missing.length) await s.io.say(t(s.L(), 'storyRest'));
    for (const field of missing) {
      if (s.skipField(field)) continue; // already clear from another answer (unpaid salary: "for my work")
      await s.askField(field);
    }
    // Everything came from the story → its summary was the full check already.
    if (!fromStory || missing.length) await s.confirmAll();
    await s.checkStory();
    s.io.update({ current: 'done' });
    await s.io.say(t(s.L(), 'allSet'));
    return s.result('ready');
  });
}

// After the advocate asks for changes: read the advocate's note, then the
// same "Is everything correct? / change the amount" loop as the summary.
// "Change a detail" on the preview page uses the same loop: `startWith` is the field to
// ask first, or 'which' to ask which one.
export async function runCorrection(io, { fields, kind = 'deposit', note = '', startWith = null, ...opts }) {
  const s = createSession(io, opts);
  s.ctx.kind = kind;
  s.ctx.fields = { ...fields };
  io.update({ kind, fields: { ...fields } }); // kind: the screen counts this document's own fields
  return s.guard(async () => {
    const clean = note.trim().replace(/[.।!?\s]+$/u, ''); // the sentence template adds its own full stop
    if (clean) await s.io.say(t(s.L(), 'fixIntro', { note: clean }));
    if (startWith) await s.changeField(startWith === 'which' ? null : startWith);
    await s.confirmAll();
    s.io.update({ current: 'done' });
    return s.result('ready');
  });
}

// aiExtract(field, text, lang) / aiIntent(text, lang) / aiStory(text, lang): optional
// AI helpers, only passed in when the citizen agreed to AI. They may return null.
//   aiStory → { fields: { <fieldId>: value }, facts: [{ en, local }] }
// choice: what the citizen picked on the home screen before speaking —
// 'notice' (a legal notice: deposit, loan, fees/refund, other money owed),
// 'affidavit' (the name affidavit), or nothing ("Not sure? Just speak": guess from the words).
function createSession(io, { today = new Date(), aiExtract = null, aiIntent = null, aiStory = null, choice = null } = {}) {
  // kind: which notice ('deposit' | 'loan'); category: lane-2 problem type.
  const ctx = { problem: '', kind: 'deposit', category: null, fields: {}, facts: [], transcript: [], outcome: null };
  const L = () => io.getLang();
  // The field of THIS document: several kinds use the same id (paymentMode, purpose…).
  const fieldOf = (id) => fieldsFor(ctx.kind).find((f) => f.id === id);
  const keptDates = new Set(); // unusual date orders the citizen confirmed (asked once)
  let autoMode = false; // the payment mode was filled in by skipField, not said
  const result = (outcome, extra = {}) => ({
    outcome,
    lang: L(),
    kind: ctx.kind,
    category: ctx.category,
    problem: ctx.problem,
    facts: [...ctx.facts],
    fields: { ...ctx.fields },
    transcript: [...ctx.transcript],
    ...extra,
  });

  // Ask one question. Every answer is first checked for an emergency and for
  // a language switch, then given to `parse` (null = not understood).
  // switchLanguage false: a language name is an answer, not a request to switch
  // (the affidavit's language question).
  // buttons: tap answers shown next to the mic. Every yes/no question gets Yes / No;
  // the summaries also get Change. Tapping answers exactly as saying the word would.
  async function q(promptFor, parse, { keyboard = false, long = false, switchLanguage = true, buttons, input = null, prefaceFor = null } = {}) {
    if (!buttons && parse === parseYesNo) buttons = YES_NO;
    const buttonsFor = typeof buttons === 'function' ? buttons : () => buttons; // labels follow the language
    for (;;) {
      const prompt = promptFor(L());
      const r = await io.ask({
        prompt,
        preface: prefaceFor ? prefaceFor(L()) : '',
        keyboard,
        long,
        buttons: buttonsFor(L()),
        input,
        parse: async (text) => {
          if (isEmergency(text)) return { emergency: true };
          const lang = switchLanguage ? detectLanguageSwitch(text) : null;
          if (lang && lang !== L()) return { switchTo: lang };
          const v = await parse(text);
          return v === null || v === undefined ? null : { value: v };
        },
      });
      if (r.status !== 'answer') throw new Stop(result('aborted'));
      ctx.transcript.push({ q: prompt, a: r.text, via: r.via ?? 'voice' });

      if (r.value.emergency) {
        io.update({ emergency: 'emergency' });
        await io.say(t(L(), 'emergency'));
        throw new Stop(result('emergency'));
      }
      if (r.value.switchTo) {
        io.setLang(r.value.switchTo);
        await io.say(t(L(), 'languageChanged'));
        continue; // ask the same question again, now in the new language
      }
      return { value: r.value.value, text: r.text };
    }
  }

  async function askField(field) {
    io.update({ current: field.id });
    let rejections = 0;
    for (;;) {
      // Kannada keeps its keypad and date picker after becoming fully supported (2026-12-12).
      const picker = !io.scripted && (isBeta(L()) || L() === 'kn') && PICKER_TYPES.has(field.type) ? field.type : null;
      const typing = rejections >= REJECTIONS_BEFORE_TYPING || Boolean(picker);
      const lead = (lang) => (rejections === 0 ? '' : `${t(lang, typing && !picker ? 'pleaseType' : io.isTyping?.() ? 'typeAgain' : 'sayAgain')} `);
      const { value: heard, text: raw } = await q(
        (lang) => lead(lang) + field.question[lang],
        // Built-in parser first; if it cannot read the answer and AI is allowed,
        // ask the AI. Either way the value is read back and must be confirmed.
        async (text) =>
          parseFieldAnswer(field, text, { today, fields: ctx.fields }) ??
          (aiExtract ? await aiExtract(field, text, L()) : null),
        // Optional questions (a promise, a rule, other spellings): "No" and "Skip" buttons.
        { keyboard: typing, input: picker, switchLanguage: field.type !== 'language', buttons: OPTIONAL.has(field.type) && !picker ? SKIP_NO : field.quick ? quickButtons(field) : undefined },
      );

      // A guess from a misheard word ("odd hard card") is read back; the mark is not stored.
      const guess = Boolean(heard.guess);
      if (guess) delete heard.guess;
      const value = await checkPincode(field, heard, raw);
      // Names, amounts and dates are checked right away (easy to mishear); the other
      // answers are checked together in the final summary. An address that may not be one
      // (no road, area, city or pincode in it, or a whole sentence) is read back at once too.
      const doubtful = guess || (field.type === 'address' && !value.same && addressCheck(value.text) !== 'ok');
      if (!CONFIRM_NOW.has(field.type) && !doubtful) return keepAnswer(field, value);
      // Show it big on screen and read it back (numbers and dates digit by digit).
      io.update({ pending: { fieldId: field.id, value } });
      const { value: yes } = await q(
        (lang) => t(lang, 'confirmHeard', { value: speakFieldValue(field, value, lang).replace(/[.।\s]+$/u, '') }),
        parseYesNo,
      );
      // An unusually large amount: one more check, in words ("a lakh" misheard as "a crore").
      let sure = yes;
      if (yes === 'yes' && field.type === 'amount' && value.amount >= LARGE_AMOUNT) {
        ({ value: sure } = await q(
          (lang) => t(lang, 'amountLarge', { value: `${formatINR(value.amount)}, ${amountInWords(value.amount, lang)}` }),
          parseYesNo,
        ));
      }
      io.update({ pending: null });
      if (sure === 'yes') return keepAnswer(field, value);
      rejections += 1;
    }
  }

  // A pincode must have 6 digits and not start with 0. A wrong one is asked again on its own,
  // then read back digit by digit. "No" / "Skip" leaves the address without a pincode; an
  // address that never had one is not questioned.
  async function checkPincode(field, value, raw = '') {
    if (field.type !== 'address' || value.same) return value;
    const inText = findPincode(value.text);
    const found = inText ?? findPincode(raw); // e.g. 8 digits, already taken out as an ID number
    if (!found) return value;
    if (found.ok) return { ...value, text: withPincode(value.text, inText, found.digits) };
    const done = (pin) => ({ ...value, text: withPincode(value.text, inText, pin) });
    const wrongPin = (lang, bad) => t(lang, /^\D*0/.test(bad) ? 'pincodeZero' : 'pincodeAgain', { value: bad });
    let bad = found.raw;
    for (let tries = 0; ; tries++) {
      const { value: a } = await q((lang) => (bad ? wrongPin(lang, bad) : t(lang, 'pincodeAsk')), parsePincodeAnswer, {
        keyboard: tries >= REJECTIONS_BEFORE_TYPING,
        buttons: [{ key: 'skip', say: 'no' }],
      });
      if (a.none) return done('');
      bad = a.bad ?? null;
      if (bad) continue;
      io.update({ pending: { fieldId: field.id, value: { text: a.pin } } });
      const { value: yes } = await q((lang) => t(lang, 'confirmHeard', { value: a.pin }), parseYesNo);
      io.update({ pending: null });
      if (yes === 'yes') return done(a.pin);
    }
  }

  // After the final summary: the story said another amount or name than the confirmed one.
  // Asked once for each; the two values are the buttons.
  async function checkStory() {
    for (const c of storyConflicts(ctx.kind, ctx.fields, ctx.problem)) {
      const field = fieldOf(c.field);
      const shown = [c.story, c.said].map((v) => displayFieldValue(field, v, L()));
      io.update({ current: 'summary' });
      const { value: right } = await q(
        (lang) => t(lang, 'storyDiffers', { story: shown[0], said: shown[1] }),
        (text) => pickStoryValue(field, text, c),
        { buttons: shown.map((label, i) => ({ key: `value${i + 1}`, label, say: label })), switchLanguage: false },
      );
      ctx.fields[c.field] = right;
      io.update({ fields: { ...ctx.fields } });
    }
  }

  async function keepAnswer(field, value) {
    const before = ctx.fields[field.id];
    ctx.fields[field.id] = value;
    if (field.type === 'payment') autoMode = false; // now said by the citizen
    io.update({ fields: { ...ctx.fields } });
    // The reason was changed and is no longer "my work": the filled-in mode must be asked.
    if (autoMode && before) {
      const mode = fieldsFor(ctx.kind).find((f) => f.workIf === field.id);
      if (mode && !parseOwnWork(value.text)) {
        delete ctx.fields[mode.id];
        await askField(mode);
      }
    }
    await checkDates();
  }

  // Money owed for salary or work: nobody "paid them", so the payment question is skipped
  // and "for my work" filled in (shown, and changeable, in the summary).
  function skipField(field) {
    if (!field.workIf || !parseOwnWork(ctx.fields[field.workIf]?.text)) return false;
    ctx.fields[field.id] = { mode: 'work' };
    autoMode = true;
    io.update({ fields: { ...ctx.fields } });
    return true;
  }

  // A due date before the move-out date (deposit), or a promised date before the money was
  // given (loan), is possible but unusual: ask once. "No" asks for that date again.
  async function checkDates() {
    const p = dateProblem(ctx.kind, ctx.fields);
    if (!p || keptDates.has(p.key)) return;
    const field = fieldOf(p.field);
    io.update({ pending: { fieldId: field.id, value: ctx.fields[field.id] } });
    const { value: ok } = await q((lang) => t(lang, p.ask), parseYesNo);
    io.update({ pending: null });
    if (ok === 'yes') keptDates.add(p.key);
    else await askField(field); // checks the new date too
  }

  // Lane 2: a problem that needs a lawyer. Nothing is drafted; the story becomes a
  // consultation summary (made on the server) if the citizen agrees to send it.
  async function consultation(category = 'other', { intro = true } = {}) {
    ctx.category = category;
    io.update({ current: 'consult', category });
    if (intro) await io.say(t(L(), 'consultIntro'));
    const { value } = await q((lang) => t(lang, 'consultAsk'), parseYesNo);
    const send = value === 'yes';
    await io.say(t(L(), send ? 'consultSaved' : 'consultNotSaved'));
    return result('consult', { category, send });
  }

  // ---- 1. The problem ----
  async function askProblem() {
    // "Draft an affidavit" → name correction or EWS (picked on the home screen): no
    // guessing, straight to that affidavit's questions. Plain 'affidavit' = name.
    if (choice === 'affidavit' || choice === 'affidavit:name' || choice === 'affidavit:ews') {
      const ews = choice === 'affidavit:ews';
      ctx.kind = ews ? 'ewsAffidavit' : 'nameAffidavit';
      io.update({ kind: ctx.kind });
      await io.say(t(L(), ews ? 'chosenAffidavitEws' : 'chosenAffidavit'));
      return;
    }
    io.update({ current: 'describe' });
    let tries = 0;
    for (;;) {
      const { text } = await q(
        (lang) => t(lang, tries === 0 ? (choice === 'notice' ? 'greetingNotice' : 'greeting') : 'describeAgain'),
        // No problem in the words (noise, "so what should I do now?"): ask again, then the text box.
        (s) => (s.trim() && !isNoStory(s) ? s.trim() : null),
        { long: true }, // the whole story: until a ~3 s pause or the "done" tap
      );
      ctx.problem = ctx.problem ? `${ctx.problem} ${text}` : text;
      io.update({ problem: ctx.problem });

      let { intent, category } = detectIntent(text);
      // Keywords did not find a notice? With AI allowed, ask the AI to sort it.
      if (intent === 'other' && category !== 'certificate' && aiIntent) {
        const ai = await aiIntent(text, L());
        if (ai?.intent) ({ intent, category = category } = ai);
      }
      // "Draft a legal notice" was chosen: it is one of the notices. Deposit and loan
      // words pick those; anything else is money owed (the catch-all notice). Lane 3
      // and property / family disputes still go their own way.
      const keepsOwnWay =
        ['emergency', 'cyber', 'deposit', 'loan', 'owed'].includes(intent) || isAffidavit(intent) || ['property', 'family', 'certificate'].includes(category);
      if (choice === 'notice' && !keepsOwnWay) {
        intent = 'owed';
        category = undefined;
      }
      // Lane 3: stop and show the helplines (112, 1930 for cyber fraud, 15100).
      if (intent === 'emergency' || intent === 'cyber') {
        io.update({ emergency: intent });
        await io.say(t(L(), intent === 'cyber' ? 'cyberStop' : 'emergency'));
        throw new Stop(result(intent));
      }
      // A certificate (income, caste…; EWS has its own affidavit): explain, offer the name affidavit, else lane 2.
      if (category === 'certificate') {
        await io.say(t(L(), 'certificateInfo'));
        const { value: nameDiffers } = await q((lang) => t(lang, 'certificateNameAsk'), parseYesNo);
        if (nameDiffers !== 'yes') {
          ctx.outcome = await consultation('certificate', { intro: false });
          return;
        }
        intent = 'nameAffidavit';
      }
      // Lane 2: needs a lawyer.
      if (laneOf(intent) !== 1) {
        ctx.outcome = await consultation(category);
        return;
      }
      // Lane 1: a notice Arzi drafts.
      ctx.kind = intent;
      io.update({ kind: intent });
      const confirmKey = intent === 'loan' ? 'confirmLoan' : intent === 'deposit' ? 'confirmDeposit' : `confirm_${intent}`;
      const { value } = await q((lang) => t(lang, confirmKey), parseYesNo);
      if (value === 'yes') return;
      tries += 1;
      if (tries >= MAX_DESCRIBE_TRIES) {
        ctx.outcome = await consultation('other');
        return;
      }
    }
  }

  // ---- 1b. AI mode: details and extra facts already in the story ----
  // Returns true when at least one field was found (and confirmed).
  async function fromStory() {
    if (!aiStory || !ctx.problem) return false;
    io.update({ current: 'story', phase: 'thinking' });
    const story = await aiStory(ctx.problem, L(), ctx.kind);
    const found = fieldsFor(ctx.kind).filter((f) => story?.fields?.[f.id] && isValidFieldValue(f, story.fields[f.id]));
    ctx.facts = (story?.facts ?? []).filter((x) => x?.en && x?.local).slice(0, 4);
    if (!found.length) return false;
    for (const f of found) ctx.fields[f.id] = await checkPincode(f, story.fields[f.id]);
    io.update({ fields: { ...ctx.fields } });

    for (;;) {
      io.update({ current: 'story' });
      const facts = (lang) => (ctx.facts.length ? ` ${t(lang, 'storyFacts', { facts: ctx.facts.map((x) => x.local.replace(/[.।\s]+$/u, '')).join('; ') })}.` : '');
      const { value: answer } = await q((lang) => t(lang, 'storyAsk'), summaryAnswer, {
        buttons: YES_NO_CHANGE,
        prefaceFor: (lang) => `${t(lang, 'storyNoted')} ${readDetails(lang)}${facts(lang)}`,
      });
      if (answer.done) {
        await checkDates();
        return true;
      }
      await changeField(answer.field);
    }
  }

  // "Your full name: Priya Sharma. Your address: …" for the details known so far.
  const readDetails = (lang) =>
    `${fieldsFor(ctx.kind).filter((f) => ctx.fields[f.id]).map((f) => `${f.label[lang]}: ${displayFieldValue(f, ctx.fields[f.id], lang)}`).join('. ')}.`;

  // Ask one field again; null → first ask which one.
  async function changeField(fieldId) {
    const id = fieldId ?? (await q((lang) => t(lang, 'whichField'), (x) => detectFieldToChange(x, ctx.kind))).value;
    await askField(fieldOf(id));
  }

  // "Yes" → done; "change the amount" → that field; plain "no" → ask which one.
  function summaryAnswer(s) {
    const yn = parseYesNo(s);
    const field = detectFieldToChange(s, ctx.kind);
    if (yn === 'yes' && !field) return { done: true };
    if (field) return { field };
    if (yn === 'yes') return { done: true };
    if (yn === 'no') return { field: null };
    return null;
  }

  // ---- 3. Summary and corrections, until the user says everything is correct ----
  async function confirmAll() {
    for (;;) {
      io.update({ current: 'summary' });
      // One question: the details are its preface, so Yes / No / Change are on screen while
      // they are read and one tap answers and skips the rest.
      const { value: answer } = await q((lang) => t(lang, 'summaryAsk'), summaryAnswer, {
        buttons: YES_NO_CHANGE,
        prefaceFor: (lang) => `${t(lang, 'summaryIntro')} ${readDetails(lang)}`,
      });
      if (answer.done) break;
      await changeField(answer.field);
    }
  }

  // Runs a flow; an emergency or cancel anywhere ends it with that outcome.
  async function guard(flow) {
    try {
      return await flow();
    } catch (err) {
      if (err instanceof Stop) return err.result;
      throw err;
    }
  }

  return { io, ctx, L, q, askField, skipField, changeField, askProblem, fromStory, confirmAll, checkStory, result, guard };
}
