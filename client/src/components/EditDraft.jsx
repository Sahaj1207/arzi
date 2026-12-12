// "Change a detail" on the preview page, before anything is sent: asks the tapped field
// again (or which one), then "Is everything correct?", and hands the corrected details
// back to the preview. Same conversation as "Fix my details"; nothing leaves the phone here.
import { useEffect } from 'react';
import { t } from '@arzi/shared';
import { useInterview } from '../conversation/useInterview.js';
import { runCorrection } from '../conversation/interview.js';
import { prepareSpeech } from '../voice/speechProvider.js';
import { aiExtract } from '../lib/ai.js';
import InterviewView from './InterviewView.jsx';
import PrivacyChip from './PrivacyChip.jsx';
import EmergencyPanel from './EmergencyPanel.jsx';

// startWith: a field id, or 'which' (ask which detail).
export default function EditDraft({ draft, startWith, lang, setLang, onDone, onCancel }) {
  const { view, start, respond, reset, interrupt, finishListening, tapAnswer } = useInterview({ lang, setLang });

  useEffect(() => {
    let live = true;
    // After a reload the speech engine is not chosen yet.
    prepareSpeech(lang).then(() => {
      if (live) start((io) => runCorrection(io, { fields: draft.fields, kind: draft.kind, startWith, aiExtract }));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view.outcome?.outcome === 'ready') onDone(view.outcome);
    if (view.outcome?.outcome === 'aborted') onCancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.outcome]);

  if (view.emergency) return <EmergencyPanel lang={lang} onClose={onCancel} />;

  return (
    <section className="fix edit-draft" lang={lang}>
      <h1 className="doc-title">{t(lang, 'changeDetail')}</h1>
      {view.running && <PrivacyChip lang={lang} />}
      <InterviewView lang={lang} view={view} respond={respond} interrupt={interrupt} finishListening={finishListening} tapAnswer={tapAnswer} />
      <button
        type="button"
        className="btn btn-link"
        onClick={() => {
          reset();
          onCancel();
        }}
      >
        {t(lang, 'back')}
      </button>
    </section>
  );
}
