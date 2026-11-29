// Notice families defined as data files. Each file describes one kind of notice:
// its fields and questions (en/hi/mr/te), routing words, the fixed legal skeleton
// and the plain-language summary. See money-owed.js for the format, and the
// README ("Adding a notice family"). The deposit and loan notices predate this and
// keep their own code (shared/src/fields.js, server/src/drafting/notice.js, loanNotice.js).
import moneyOwed from './money-owed.js';

export const FAMILIES = [moneyOwed];
export const familyFor = (kind) => FAMILIES.find((f) => f.id === kind) ?? null;
