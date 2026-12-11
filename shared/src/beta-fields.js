// Beta languages: each field's label and question come from the language's Beta file
// (keys "l.<fieldId>" and "q.<fieldId>"), else English, so field.label[lang] and
// field.question[lang] always exist. Runs once when @arzi/shared is loaded.
import { BETA_LANGUAGES } from './languages.js';
import { BETA_STRINGS } from './i18n-beta/index.js';
import { KIND_IDS, fieldsFor } from './fields.js';

const seen = new Set();
for (const kind of KIND_IDS) {
  for (const f of fieldsFor(kind)) {
    if (seen.has(f)) continue;
    seen.add(f);
    for (const { code } of [...BETA_LANGUAGES, { code: 'kn' }]) { // Kannada: fully supported since 2026-12-12, strings still in kn.js
      const s = BETA_STRINGS[code] ?? {};
      if (f.label) f.label[code] ??= s[`l.${f.id}`] ?? f.label.en;
      if (f.question) f.question[code] ??= s[`q.${f.id}`] ?? f.question.en;
    }
  }
}
