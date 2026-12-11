// Notice families defined as data files. Each file describes one kind of notice:
// its fields and questions (en/hi/mr/te), routing words, the fixed legal skeleton
// and the plain-language summary. See money-owed.js for the format, and the
// README ("Adding a notice family"). The deposit and loan notices predate this and
// keep their own code (shared/src/fields.js, server/src/drafting/notice.js, loanNotice.js).
import moneyOwed from './money-owed.js';
import nameAffidavit from './name-affidavit.js';
import ewsAffidavit from './ews-affidavit.js';

// Order matters for routing only within a type; affidavits are checked first.
export const FAMILIES = [moneyOwed, nameAffidavit, ewsAffidavit];
for (const f of FAMILIES) {
  f.type ??= 'notice';
  // Families that must never hold ID numbers mark every field (parsers strip them, the server refuses them).
  if (f.noIdNumbers) for (const field of f.fields) field.noIdNumbers = true;
}
export const isAffidavit = (kind) => familyFor(kind)?.type === 'affidavit';
export const familyFor = (kind) => FAMILIES.find((f) => f.id === kind) ?? null;
