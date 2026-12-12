// Template drafting (no AI, no network): the same code runs on the phone, to show
// "What the advocate will see" before anything is sent, and on the server, which stores
// exactly that package. The legal wording is the reviewed template; it is never rewritten.
import { familyFor } from '../index.js';
import { buildFamilyNotice, buildAffidavit } from './family.js';
import { buildNotice } from './notice.js';
import { buildLoanNotice } from './loanNotice.js';
import { buildSummary } from './summary.js';

export { buildFamilyNotice, buildAffidavit, documentLanguage } from './family.js';
export { buildNotice, withReviewLine, withSampleLine, SAMPLE_LINE, DAYS_TO_PAY } from './notice.js';
export { buildLoanNotice } from './loanNotice.js';
export { buildSummary } from './summary.js';
export { approvedSummary, CHECK_LINE } from './checked.js';

// fields: the confirmed details (names and free answers may already be in English letters
// when "Better accuracy" prepared them); facts: [{ en, local }] from the story (opt-in only).
export function draftFromTemplates({ fields, lang, kind = 'deposit', today = new Date(), facts = [], summaryFields = fields }) {
  const family = familyFor(kind);
  const notice =
    family?.type === 'affidavit'
      ? buildAffidavit(family, fields)
      : family
        ? buildFamilyNotice(family, fields, { today, facts })
        : kind === 'loan'
          ? buildLoanNotice(fields, { today, facts })
          : buildNotice(fields, { today, facts });
  return { notice, summary: buildSummary(summaryFields, lang, facts, kind) };
}
