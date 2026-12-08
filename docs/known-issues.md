# Known issues (finale part 2)

Things that are broken, unsure, or need a decision. Updated as the gates go (newest at the
top of each section). For Thursday morning, before the 12:00 freeze.

## Needs your input

- **Sarvam credits are used up** (2026-12-08, `402 insufficient_quota_error`). Sarvam-Translate is
  needed for `npm run translate:beta` (Gate 5). Until credits are topped up, new strings
  in Beta languages fall back to English. Fallback plan if not topped up: AI4Bharat
  IndicTrans2 (MIT) run locally at build time; same files, same `reviewed: false` mark.
- **19 Beta languages, not 18**: the 22 scheduled Indian languages + English = 23 in all.
  Say if one should be dropped.
- **Sindhi is shown in Devanagari**: Sarvam-Translate wrote Sindhi in Devanagari, so it is
  not right-to-left. Only Urdu and Kashmiri are right-to-left.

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
- Still flagged: Kannada `consentSheetBody` (to be re-translated with the Gate 3 wording).
- Every Beta language needs a native speaker's check. Kannada: `docs/kannada-review.md`.

## Gate 1 / local speech

- `indic-asr` memory stays around 2.6 GB with 2 models loaded; unloading a model does not
  bring it lower (tried `malloc_trim` and `MALLOC_ARENA_MAX=2`).
- Accuracy numbers come from synthetic voices (Sarvam text-to-speech), so they are
  optimistic. Needs real voices.
- `/lab/ondevice` phone results not received yet.
