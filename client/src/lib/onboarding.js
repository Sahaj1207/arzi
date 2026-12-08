// First-visit order: language choice → walkthrough → Privacy & AI sheet (only when the
// server has AI services and the person has not chosen yet). Pure, so it is unit-tested.
export function firstPanel({ hasLanguage, walkSeen, needsConsent }) {
  if (!hasLanguage) return 'lang';
  if (!walkSeen) return 'walk';
  if (needsConsent) return 'consent';
  return null;
}
