// Home: tagline (at most 3 lines in every script), language picker, one big mic button,
// "How it works", trust cues, and the sample case for visitors without a mic.
// After the tap, the whole interview runs here (InterviewView), then the
// result is saved and the citizen is taken to the document's status page.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FitHeadline from '../components/FitHeadline.jsx';
import { LANGUAGES, t, familyFor, FAMILIES, isBeta, getLanguage, interviewLanguage } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId } from '../lib/userId.js';
import MicButton from '../components/MicButton.jsx';
import InterviewView from '../components/InterviewView.jsx';
import EmergencyPanel from '../components/EmergencyPanel.jsx';
import ConsultationView from '../components/ConsultationView.jsx';
import { MicNote } from '../components/Onboarding.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import TrustCues from '../components/TrustCues.jsx';
import { useInterview } from '../conversation/useInterview.js';
import { runInterview } from '../conversation/interview.js';
import { createScriptedProvider } from '../demo/scriptedProvider.js';
import { createSampleSpeak, SAMPLE_PACE } from '../demo/sampleSpeak.js';
import { SAMPLE_SCRIPT, LOAN_SCRIPT } from '../demo/sampleScript.js';
import { getAiConsent, micNoteSeen, markMicNoteSeen, getSpeechChoice, setSpeechChoice, setAiConsent } from '../lib/prefs.js';
import { prepareSpeech } from '../voice/speechProvider.js';
import { saveDraft, newDraftId } from '../lib/localStore.js';
import SpeechChoice from '../components/SpeechChoice.jsx';
import PrivacyChip from '../components/PrivacyChip.jsx';
import { aiExtract, aiIntent, aiStory } from '../lib/ai.js';
import { hasSpeechRecognition, isSecureForMic } from '../voice/support.js';

const sampleSpeak = createSampleSpeak();

// Is the microphone already allowed? (Then the "Arzi needs your microphone" note is skipped.)
async function micAlreadyAllowed() {
  try {
    const p = await navigator.permissions?.query({ name: 'microphone' });
    return p?.state === 'granted';
  } catch {
    return false; // Firefox / Safari: no microphone permission query
  }
}

export default function Home({ lang, setLang, config }) {
  // Beta languages: the interview runs in English until their own interview exists (Gate 5).
  const { view, start, respond, reset, interrupt, finishListening, tapAnswer } = useInterview({ lang: interviewLanguage(lang), setLang });
  const segment = isBeta(lang) ? [...LANGUAGES, getLanguage(lang)] : LANGUAGES;
  const aiNames = config?.aiProviders ?? [];
  const started = view.running || view.outcome;
  const navigate = useNavigate();
  const [save, setSave] = useState(null); // null | 'saving' | 'failed'
  const [sample, setSample] = useState(false); // running "Try a sample case"
  const [skip, setSkip] = useState(null); // null | 'busy' | 'failed'
  const [micNote, setMicNote] = useState(false);
  // Lane 2 result: { status: 'saving' | 'saved' | 'notsaved' | 'failed', summary? }
  const [consult, setConsult] = useState(null);

  // Real interview. The AI helpers check the consent choice themselves: without
  // it they do nothing and the session stays on browser speech and demo drafting.
  // choice: 'notice' | 'affidavit:name' | 'affidavit:ews' | null (picked on the home screen; null = guess from the words).
  const [choice, setChoice] = useState(null);
  // "Draft an affidavit" opens two options: name correction or EWS income declaration.
  const [affOpen, setAffOpen] = useState(false);
  const startInterview = (picked = choice) => {
    setSample(false);
    setConsult(null);
    start((io) => runInterview(io, { aiExtract, aiIntent, aiStory, choice: picked }));
  };

  // First tap: pick the speech engine for this language (private first, see
  // voice/speechProvider.js). No private speech and no choice yet → ask once:
  // "Private: type" or "Voice with Sarvam AI". Then a short note before the browser's
  // own microphone prompt.
  const [speechAsk, setSpeechAsk] = useState(false);
  const voiceService = aiNames.includes('Sarvam AI') ? 'Sarvam AI' : aiNames[0] ?? (hasSpeechRecognition() ? t(lang, 'googleSpeech') : null);
  const afterEngine = async (engine, picked) => {
    if (engine === 'keyboard') return startInterview(picked); // typing needs no microphone
    if (micNoteSeen() || (await micAlreadyAllowed())) return startInterview(picked);
    setMicNote(true);
  };
  const onMicTap = async (picked = null) => {
    setChoice(picked);
    const engine = await prepareSpeech(interviewLanguage(lang));
    // Only with Arzi's speech service running (a language it lacks); without it the
    // "Before you start" sheet already asked, and "Use without AI" means typing.
    const localSpeech = (config?.localSpeech?.languages?.length ?? 0) > 0;
    if (engine === 'keyboard' && localSpeech && getSpeechChoice() === null) return setSpeechAsk(true);
    return afterEngine(engine, picked);
  };
  const choosePrivate = () => {
    setSpeechChoice('private');
    setSpeechAsk(false);
    startInterview(choice);
  };
  const chooseVoice = async () => {
    setSpeechChoice('voice');
    setAiConsent(true); // "Better accuracy" on, as the button said
    setSpeechAsk(false);
    afterEngine(await prepareSpeech(interviewLanguage(lang)), choice);
  };

  // "Try a sample case": the real interview, answered by a script (no mic, no keys).
  const startSample = (kind = 'deposit') => {
    setSample(kind);
    setConsult(null);
    // Families (data files) carry their own sample script.
    const script = familyFor(kind)?.script ?? (kind === 'loan' ? LOAN_SCRIPT : SAMPLE_SCRIPT);
    start(runInterview, {
      provider: createScriptedProvider(script[lang] ?? script.en, SAMPLE_PACE),
      speakWith: sampleSpeak,
    });
  };

  // "Skip to an approved document" / "Skip to end": a ready, approved sample → read-back.
  const skipToApproved = async () => {
    if (skip === 'busy') return;
    setSkip('busy');
    try {
      reset();
      const r = await api('/demo/sample', { method: 'POST', body: { userId: getUserId(), lang, kind: sample && sample !== true ? sample : 'deposit' } });
      if (!r.ok) throw new Error(r.error);
      setSkip(null);
      navigate(`/documents/${r.data.id}`, { state: { autoReadBack: true } });
    } catch (err) {
      console.warn('[sample] skip failed:', err);
      setSkip('failed');
    }
  };

  // When the interview finishes, save it: a notice goes to the advocate (lane 1);
  // a problem that needs a lawyer becomes a consultation request if the citizen
  // agreed (lane 2).
  const submit = useCallback(async () => {
    const o = view.outcome;
    if (!o) return;
    const base = { userId: getUserId(), lang: o.lang, problem: o.problem, transcript: o.transcript };
    const consent = aiNames.length ? getAiConsent() === 'yes' : null;
    if (o.outcome === 'consult') {
      if (!o.send) return setConsult({ status: 'notsaved' });
      setConsult({ status: 'saving' });
      const r = await api('/consultations', { method: 'POST', body: { ...base, category: o.category, aiConsent: consent === true } });
      return setConsult(r.ok ? { status: 'saved', summary: r.data.summary } : { status: 'failed' });
    }
    setSave('saving');
    if (!sample) {
      // The citizen's own case stays on this phone until they tap "Send for review" on
      // "What the advocate will see".
      const id = newDraftId();
      try {
        await saveDraft({ ...base, id, createdAt: new Date().toISOString(), kind: o.kind, fields: o.fields, facts: consent === true ? (o.facts ?? []) : [], aiConsent: consent });
      } catch {
        return setSave('failed');
      }
      setSave(null);
      return navigate(`/draft/${id}`);
    }
    const r = await api('/documents', {
      method: 'POST',
      body: { ...base, kind: o.kind, fields: o.fields, facts: o.facts ?? [], sample: true, aiConsent: consent },
    });
    if (!r.ok) return setSave('failed');
    setSave(null);
    // A sample case goes on to the demo advocate's approval and then the read-back.
    navigate(`/documents/${r.data.id}`, { state: { sample: true } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.outcome, navigate, sample]);

  useEffect(() => {
    if (view.outcome?.outcome === 'ready' || view.outcome?.outcome === 'consult') submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.outcome]);

  // "Back" and "Start again": stop the voice and the mic, return to the home options.
  const leaveInterview = () => {
    setSave(null);
    setSkip(null);
    setSample(false);
    setConsult(null);
    reset();
    window.scrollTo(0, 0);
  };

  if (view.emergency) return <EmergencyPanel lang={lang} kind={view.emergency === 'cyber' ? 'cyber' : 'emergency'} onClose={reset} />;

  if (!started) {
    return (
      <main className="home">
        <section className="hero">
          <div className="hero-copy">
            <FitHeadline text={t(lang, 'tagline')} lang={lang} dir={getLanguage(lang).dir} />
            {/* Language names stay in their own script, even under browser page-translation. */}
            <div
              className={`lang-switch count-${segment.length}`}
              role="radiogroup"
              aria-label={t(lang, 'chooseLanguage')}
              translate="no"
            >
              {segment.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  role="radio"
                  aria-checked={lang === l.code}
                  className={`lang ${lang === l.code ? 'lang-on' : ''} notranslate`}
                  onClick={() => setLang(l.code)}
                  lang={l.code}
                >
                  {l.label}
                  {isBeta(l.code) && <span className="lang-beta-tag" lang="en">{t('en', 'langPickBeta')}</span>}
                </button>
              ))}
            </div>
            {isBeta(lang) && interviewLanguage(lang) === 'en' && (
              <p className="home-beta-note">
                <span lang={lang} dir={getLanguage(lang).dir}>{t(lang, 'betaQuestionsEnglish')}</span>
              </p>
            )}
          </div>

          {/* What to make, before speaking: the choice sets the document type. */}
          <div className="doc-choice" role="group" aria-label={t(lang, 'choiceLabel')}>
            {[
              ['notice', 'choiceNotice', 'choiceNoticeSub'],
              ['affidavit', 'choiceAffidavit', 'choiceAffidavitSub'],
            ].map(([id, title, sub]) => (
              <div key={id} className="doc-choice-item">
                <button
                  type="button"
                  className="doc-choice-row"
                  data-choice={id}
                  aria-expanded={id === 'affidavit' ? affOpen : undefined}
                  onClick={() => (id === 'affidavit' ? setAffOpen((o) => !o) : onMicTap(id))}
                >
                  <span className="doc-choice-text">
                    <span className="doc-choice-title">{t(lang, title)}</span>
                    <span className="doc-choice-sub">{t(lang, sub)}</span>
                  </span>
                  <span className={`doc-choice-chevron${id === 'affidavit' && affOpen ? ' open' : ''}`} aria-hidden="true">›</span>
                </button>
                {id === 'affidavit' && affOpen && (
                  <div className="doc-choice-sub-options" role="group" aria-label={t(lang, 'choiceAffWhich')}>
                    {[
                      ['affidavit:name', 'choiceAffName', 'choiceAffNameSub'],
                      ['affidavit:ews', 'choiceAffEws', 'choiceAffEwsSub'],
                    ].map(([sid, st, ss]) => (
                      <button key={sid} type="button" className="doc-choice-row doc-choice-option" data-choice={sid} onClick={() => onMicTap(sid)}>
                        <span className="doc-choice-text">
                          <span className="doc-choice-title">{t(lang, st)}</span>
                          <span className="doc-choice-sub">{t(lang, ss)}</span>
                        </span>
                        <span className="doc-choice-chevron" aria-hidden="true">›</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button type="button" className="doc-choice-row doc-choice-unsure" onClick={() => onMicTap(null)}>
              <span className="doc-choice-title">{t(lang, 'choiceUnsure')}</span>
              <span className="doc-choice-chevron" aria-hidden="true">›</span>
            </button>
          </div>

          <div className="hero-action">
            <div className="mic-rings">
              <MicButton label={t(lang, 'tapToSpeak')} onClick={() => onMicTap(null)} />
            </div>
            {!(hasSpeechRecognition() && isSecureForMic()) && (
              <p className="warning" role="alert">
                {t(lang, 'unsupportedBrowser')}
              </p>
            )}
          </div>
        </section>

        {speechAsk && (
          <SpeechChoice lang={lang} provider={voiceService} onPrivate={choosePrivate} onVoice={chooseVoice} onClose={() => setSpeechAsk(false)} />
        )}

        {micNote && (
          <MicNote
            lang={lang}
            onClose={() => setMicNote(false)}
            onOk={() => {
              markMicNoteSeen();
              setMicNote(false);
              startInterview(choice); // this tap is the gesture the browser's prompt needs
            }}
          />
        )}

        <HowItWorks lang={lang} />
        <TrustCues lang={lang} />

        <section className="sample-box">
          <p>{t(lang, 'trySampleHelp')}</p>
          <div className="sample-actions">
            <button type="button" className="btn btn-primary btn-big" onClick={() => startSample('deposit')}>
              {t(lang, 'trySample')}
            </button>
            <button type="button" className="btn btn-big" onClick={() => startSample('loan')}>
              {t(lang, 'trySampleLoan')}
            </button>
            {FAMILIES.map((f) => (
              <button key={f.id} type="button" className="btn btn-big" onClick={() => startSample(f.id)}>
                {t(lang, `trySample_${f.id}`)}
              </button>
            ))}
            <button type="button" className="btn btn-big" onClick={skipToApproved} disabled={skip === 'busy'} aria-busy={skip === 'busy'}>
              {skip === 'busy' ? t(lang, 'opening') : t(lang, 'skipToApproved')}
            </button>
          </div>
          {skip === 'failed' && (
            <p className="keyboard-error" role="alert">
              {t(lang, 'skipFailed')}
            </p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="home is-talking">
      <button type="button" className="back-btn" data-interview-back onClick={leaveInterview}>
        <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true">
          <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {t(lang, 'back')}
      </button>
      {sample && view.running && (
        <div className="sample-banner" role="status">
          <span>{t(lang, 'sampleBanner')}</span>
          <button type="button" className="btn" onClick={skipToApproved} disabled={skip === 'busy'}>
            {skip === 'busy' ? t(lang, 'opening') : t(lang, 'skipToEnd')}
          </button>
        </div>
      )}

      {!sample && view.running && <PrivacyChip lang={lang} />}
      <InterviewView
        lang={lang}
        view={view}
        respond={respond}
        interrupt={interrupt}
        finishListening={finishListening}
        tapAnswer={tapAnswer}
        sample={sample}
      />

      {view.outcome?.outcome === 'ready' && <h2 className="outcome-title">{t(lang, 'readyTitle')}</h2>}
      {save === 'saving' && (
        <p className="muted" role="status">
          {t(lang, 'saving')}
        </p>
      )}
      {(save === 'failed' || skip === 'failed') && (
        <div className="save-failed" role="alert">
          <p className="warning">{t(lang, save === 'failed' ? 'saveFailed' : 'skipFailed')}</p>
          {save === 'failed' && (
            <button type="button" className="btn btn-primary btn-big" onClick={submit}>
              {t(lang, 'retry')}
            </button>
          )}
        </div>
      )}
      {view.outcome?.outcome === 'consult' && consult && (
        <ConsultationView lang={lang} category={view.outcome.category} status={consult.status} summary={consult.summary} onRetry={submit} />
      )}

      <button
        type="button"
        className="btn btn-link"
        onClick={leaveInterview}
      >
        {t(lang, 'startOver')}
      </button>
    </main>
  );
}
