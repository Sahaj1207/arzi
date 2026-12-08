# Known issues (finale part 2)

Things that are broken, unsure, or need a decision. Updated as the gates go (newest at the
top of each section). For Thursday morning, before the 12:00 freeze.

## Needs your input

- **All Beta translations of the Gate 3–5 screens (28 strings × 18 languages) and "Questions are in English for now" were written by AI (Claude)**, since Sarvam had no credits. Low-resource ones (Bodo, Santali, Manipuri, Dogri, Kashmiri, Sindhi, Konkani, Maithili, Sanskrit) are the least certain. "Better accuracy" now works on Groq alone while Sarvam has no credits.
- **Sarvam credits are used up** (2026-12-08, `402 insufficient_quota_error`). Sarvam-Translate is
  needed for `npm run translate:beta`. Until credits are topped up, the 18 newest strings
  (Gates 3–5) show in English in the 18 Beta languages other than Kannada. It also means the
  final "one run with Sarvam on" check could not be done (Sarvam answers 402, the app falls
  back to private speech / typing as designed).
- **IndicTrans2 (the no-credits fallback) was not built**: setting it up (clone + pip install
  + ~1 GB model download into `tools/indictrans2`) was blocked by Claude Code's permission
  check, and I did not work around it. Your choice: (a) top up Sarvam and run
  `npm run translate:beta`, or (b) allow the IndicTrans2 tool, or (c) leave the 18 strings in
  English for the finale.
- **Kannada was written by AI (Claude), not by Sarvam** (no credits): every string, the 27
  field questions and labels, number words, months, yes/no and intent words, the deposit
  summary. Please get it checked: `docs/kannada-review.md` (part 1 first, 52 rows).
- **19 Beta languages, not 18**: the 22 scheduled Indian languages + English = 23 in all.
  Say if one should be dropped.
- **Sindhi is shown in Devanagari**: Sarvam-Translate wrote Sindhi in Devanagari, so it is
  not right-to-left. Only Urdu and Kashmiri are right-to-left.

## Gate 5 (Beta languages: Kannada end to end)

- Only **Kannada** runs its own interview (`INTERVIEW_READY_BETA` in shared/src/languages.js).
  The other 18 Beta languages still ask the questions in English, with the note
  "Questions are in English for now". Adding one = its strings, `l.*`/`q.*` field text and
  yes/no words, then add it to the set.
- In Beta languages **amounts use a number keypad and dates a date picker** (spoken
  Kannada numbers and dates are not parsed yet). Spoken yes/no, names and addresses work.
  Read-back of numbers is digit by digit in Kannada.
- Kannada **summaries for money lent, money owed and the affidavit are in English**; only the
  deposit summary has a Kannada template. The affidavit's own answers (document type,
  father/husband) are only understood in en/hi/mr/te words.
- Names stay in Kannada script in the English notice when "Better accuracy" is off (same as
  Hindi/Marathi/Telugu); the advocate can edit them, or Sarvam transliterates them when on.
- Demo advocate **DEMO/0002/2026 now also reads Kannada** (demo data), so Kannada notices
  reach someone in the queue; other Beta languages get the honest "no reviewer for your
  language yet" message.
- The Kannada PDF was checked by eye on Windows (Chromium picked Noto Sans Kannada / a system
  font); in Docker the bundled Noto fonts cover every script.

## Gate 4 (speech without outside companies)

- **Hindi and Marathi wording changed so Arzi is not female** (it said "मैं … बनाऊँगी",
  "सुन रही हूँ", "मी … करते"). First-person lines now use neutral forms ("… बनाया जाएगा",
  "माइक चालू है…", "… केली जाईल"). Please check they read naturally. Lines where the
  word अर्ज़ी is the subject ("अर्ज़ी … कर सकती है") keep the feminine verb: that is the
  grammar of the noun, not a persona. Telugu needs no change (verbs are not gendered).
- **Read-back on a laptop may be silent in default mode**: Chrome's "Google …" voices on
  desktop send the text to Google, so they are used only with "Better accuracy" on.
  Without an on-device voice for the language, the points are highlighted on screen.
  Android phones' voices run on the phone and are used.
- Chrome on-device speech (`processLocally`) is the first choice, but it is checked only on
  the hidden `/lab/ondevice` page so far; phone results not received.
- Arzi's own speech is checked end to end with a fake microphone
  (`node scripts/local-voice-e2e.mjs`, needs `docker compose --profile local up -d indic-asr`):
  English and Hindi stories go only to `/api/speech/local`, no other host. The live link
  has no indic-asr (Render free tier: 512 MB), so there it is on-device speech or typing.

## Gate 3 (device-first)

- **"Fix my details" (after the advocate asks for changes) has no preview step yet**: the
  corrected draft goes straight back to the advocate, as before. With "Better accuracy" on,
  that redraft may still use Sarvam (transliteration).
- Drafts kept on the phone are lost if the person clears the browser's site data (by
  design: they were never sent). In some private modes they last only for the visit.
- The privacy test (`server/test/privacy-e2e.test.js`) types the answers; it cannot cover
  a real microphone. Chrome's own (Google) speech is only used with "Better accuracy" on,
  but that is enforced in our code, not checked by the test (the browser sends that audio
  itself, outside the page's network requests).
- Typed answers: "yes" is refused as a name, but a slip like "Yesyes" is accepted (it is
  read back for confirmation, so the person can say no).

## Translation quality (Beta languages, machine translated, not checked)

- Translations made the app female in places (Kannada "ಅವಳು", Urdu "خاتون", Manipuri
  "ꯅꯨꯄꯤ"). Fixed by translating from a neutral English wording where Arzi is never the
  subject (`SOURCE` in `scripts/beta-keys.mjs`); the script now warns when a "she" word
  appears. The Urdu Beta note was corrected by hand (`MANUAL`).
- Kannada `consentSheetBody` was rewritten with the rest of Kannada (Gate 5).
- Every Beta language needs a native speaker's check. Kannada: `docs/kannada-review.md`.

## Gate 1 / local speech

- `indic-asr` memory stays around 2.6 GB with 2 models loaded; unloading a model does not
  bring it lower (tried `malloc_trim` and `MALLOC_ARENA_MAX=2`).
- Accuracy numbers come from synthetic voices (Sarvam text-to-speech), so they are
  optimistic. Needs real voices.
- `/lab/ondevice` phone results not received yet.
