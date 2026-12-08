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
