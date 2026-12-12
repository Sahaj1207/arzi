// The English strings translated for the Beta languages (scripts/translate-beta.mjs).
// Gate 2: the language screen, the Beta note, the walkthrough, the Privacy & AI sheet and
// the microphone note. Gate 5 adds the interview strings.
export const BETA_KEYS = [
  'langPickTitle', 'langPickFull', 'langPickBeta', 'langPickSearch', 'langPickSuggested', 'langPickNone',
  'changeLanguage', 'betaNote', 'betaQuestionsEnglish', 'back',
  'walk1Title', 'walk1Body', 'walk2Title', 'walk2Body', 'walk3Title', 'walk3Body', 'walkNext', 'walkSkip', 'walkDone',
  'consentSheetTitle', 'consentSheetBody', 'consentSheetNo', 'consentSheetDpdp', 'consentAccept', 'consentDecline', 'and',
  'micNoteTitle', 'micNoteBody', 'micNoteOk',
  // Gate 3–5 screens (translated by Claude while Sarvam had no credits; reviewed: false)
  'previewTitle', 'previewIntro', 'previewDetails', 'previewStory', 'previewNotice', 'previewSummary', 'sendForReview', 'keepOnPhone', 'draftNotSent', 'draftKept', 'sendFailed', 'preparing', 'draftGone', 'betterTitle', 'betterBody', 'betterOff', 'betterOn', 'betterTurnOff', 'betterIsOn', 'betterIsOff', 'googleSpeech', 'speechChoiceTitle', 'speechChoiceBody', 'speechChoicePrivate', 'speechChoicePrivateSub', 'speechChoiceVoice', 'speechChoiceVoiceSub', 'privateTypingHelp',
  // 2026-12-12 (Claude, unchecked): change a detail, footer voice line
  'changeDetail', 'footVoice', 'footTyping', 'footOnDevice', 'footArzi',
  // the "Better accuracy" box (Claude, unchecked)
  'betterBodySpeech', 'betterKeepOff',
];

// English wording used only as the translation SOURCE, so that translations stay
// gender-neutral: Arzi is never the grammatical subject (translators turned it into
// "she"). The English screens keep their own wording.
export const SOURCE = {
  walk1Body: 'Tell us what happened, in your own words and language. No typing.',
  walk2Body: 'A draft notice is made for you, and an advocate reviews it before it is final.',
  walk3Body: 'The notice is read back to you in simple words. You agree by voice, then download or share it.',
  micNoteTitle: 'Please allow the microphone so that you can be heard',
};

// Hand corrections that a translation run must keep (checked by a person or clearly wrong).
export const MANUAL = {
  ur: { betaNote: 'بیٹا: ترجمے ابھی کسی اہلِ زبان نے نہیں جانچے۔ ہر تفصیل آپ سے پکی کی جاتی ہے۔' },
};

// Words that mean "she/her" (a translation that genders the app); the script warns.
export const FEMININE = { kn: /ಅವಳು|ಅವಳ/, ta: /அவள்/, ml: /അവൾ/, ur: /خاتون/, mni: /ꯅꯨꯄꯤ/ };
