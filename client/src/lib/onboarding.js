// First-visit order: language choice → walkthrough → Privacy & AI sheet (only when the
// server has AI services and the person has not chosen yet). Pure, so it is unit-tested.
export function firstPanel({ hasLanguage, walkSeen, needsConsent }) {
  if (!hasLanguage) return 'lang';
  if (!walkSeen) return 'walk';
  if (needsConsent) return 'consent';
  return null;
}

// The "Before you start" consent sheet: only when Arzi's own speech service is not
// running (e.g. the live link), there is an outside service to name, and the person has
// not chosen yet. With the speech service (docker compose --profile local) speech is
// private by default and "Privacy & AI" is the "Better accuracy" switch instead.
export function needsConsentSheet({ localLanguages = [], services = [], choice = null }) {
  return localLanguages.length === 0 && services.length > 0 && choice === null;
}
