// The last line of a notice's plain-language summary says who checks it. Before approval
// it is a promise ("An advocate checks this notice before it is final."); after approval it
// must say what happened. The templates write the first; this swaps it when the document is
// shown (screen, read-back, PDF). Hand-edited lines are left as the advocate wrote them.
import { t } from '../index.js';

export const CHECK_LINE = {
  en: ['An advocate checks this notice before it is final.', 'An advocate has checked this notice.'],
  hi: ['यह नोटिस पक्का होने से पहले एक वकील इसे जाँचते हैं।', 'एक वकील ने यह नोटिस जाँच लिया है।'],
  mr: ['ही नोटीस अंतिम होण्यापूर्वी एक वकील ती तपासतात.', 'एका वकिलांनी ही नोटीस तपासली आहे.'],
  te: ['ఈ నోటీసు ఖరారు కావడానికి ముందు ఒక లాయర్ దీన్ని పరిశీలిస్తారు.', 'ఒక లాయర్ ఈ నోటీసును పరిశీలించారు.'],
  // The second Kannada line: AI-written 2026-12-12, not checked yet.
  kn: ['ಈ ನೋಟಿಸ್ ಅಂತಿಮವಾಗುವ ಮೊದಲು ಒಬ್ಬ ವಕೀಲರು ಇದನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.', 'ಒಬ್ಬ ವಕೀಲರು ಈ ನೋಟಿಸ್ ಅನ್ನು ಪರಿಶೀಲಿಸಿದ್ದಾರೆ.'],
};

// sample: approved automatically for the demo, so it must not claim an advocate checked it.
export function approvedSummary(text, { sample = false } = {}) {
  let out = String(text ?? '');
  for (const [lang, [before, after]] of Object.entries(CHECK_LINE)) {
    out = out.replaceAll(before, sample ? t(lang, 'sampleAutoApproved') : after);
  }
  return out;
}
