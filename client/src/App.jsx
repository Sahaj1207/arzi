// App shell: header, routes, first-visit onboarding (walkthrough → consent sheet)
// and the footer ("not legal advice", document-tool line, How it works, Privacy & AI).
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { ALL_LANGUAGES, getLanguage, t, textDir } from '@arzi/shared';
import { api } from './lib/api.js';
import { getUserId, getSavedLanguage, saveLanguage, suggestLanguage } from './lib/userId.js';
import LanguagePicker from './components/LanguagePicker.jsx';
import { firstPanel, needsConsentSheet } from './lib/onboarding.js';
import ModeBadges from './components/ModeBadges.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { Walkthrough, ConsentSheet, BeforeYouStart } from './components/Onboarding.jsx';
import { setRuntimeConfig } from './lib/ai.js';
import { hasSpeechRecognition } from './voice/support.js';
import { getAiChoice, setAiConsent, walkthroughSeen, markWalkthroughSeen } from './lib/prefs.js';
import Home from './pages/Home.jsx';
import { LegalAidSheet } from './components/LegalAidCard.jsx';
import ErrorBoundary, { lazyWithReload } from './components/ErrorBoundary.jsx';
// Other screens load only when opened, so the home screen starts faster.
const DocumentStatus = lazy(lazyWithReload(() => import('./pages/DocumentStatus.jsx')));
const Advocate = lazy(lazyWithReload(() => import('./pages/Advocate.jsx')));
const History = lazy(lazyWithReload(() => import('./pages/History.jsx')));
const Restore = lazy(lazyWithReload(() => import('./pages/Restore.jsx')));
const SendReview = lazy(lazyWithReload(() => import('./pages/SendReview.jsx')));
const LabOnDevice = lazy(lazyWithReload(() => import('./pages/LabOnDevice.jsx')));
const NotFound = lazy(lazyWithReload(() => import('./pages/NotFound.jsx')));

export default function App() {
  const [config, setConfig] = useState(null);
  const [lang, setLangState] = useState(() => {
    const saved = getSavedLanguage();
    return saved && ALL_LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });
  // Shown on the language screen as a suggestion only.
  const [suggested] = useState(() => suggestLanguage(ALL_LANGUAGES.map((l) => l.code)));
  // null | 'lang' | 'walk' | 'consent' — which onboarding panel is open
  const [panel, setPanel] = useState(null);
  const [consentRequired, setConsentRequired] = useState(false);

  const aiProviders = config?.aiProviders ?? [];
  const { pathname } = useLocation();
  const wide = pathname.startsWith('/advocate') || pathname.startsWith('/lab/'); // advocate desk, lab: laptop layout, no onboarding
  const inner = !wide && pathname !== '/';

  useEffect(() => {
    getUserId(); // make sure this device has an anonymous ID
    api('/config').then((r) => {
      if (!r.ok) return;
      setRuntimeConfig(r.data); // voice code reads which paid services exist
      setConfig(r.data);
    });
  }, []);

  // Arzi's own speech service running (docker compose --profile local)? Then speech is
  // private by default and "Privacy & AI" is the "Better accuracy" switch. Without it
  // (e.g. the live link) the first visit asks once, in the "Before you start" sheet.
  const localSpeech = (config?.localSpeech?.languages?.length ?? 0) > 0;
  const outsideServices = (cfg) => [...(cfg?.aiProviders ?? []), ...(hasSpeechRecognition() ? [t(lang, 'googleSpeech')] : [])];
  const askConsent = (cfg) =>
    Boolean(cfg) && needsConsentSheet({ localLanguages: cfg.localSpeech?.languages ?? [], services: outsideServices(cfg), choice: getAiChoice() });

  // First visit: language choice, then the walkthrough, then (no Arzi speech service)
  // the consent choice — each in the chosen language.
  const showFirst = useCallback(
    (cfg) => {
      const next = firstPanel({
        hasLanguage: Boolean(getSavedLanguage()),
        walkSeen: walkthroughSeen(),
        needsConsent: askConsent(cfg),
      });
      if (next === 'consent') setConsentRequired(true);
      setPanel(next);
    },
    [],
  );
  useEffect(() => {
    if (wide) return;
    if (!getSavedLanguage()) setPanel('lang'); // before anything else, even before /config answers
    else if (config) showFirst(config);
  }, [config, wide, showFirst]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = textDir(lang);
  }, [lang]);

  const setLang = useCallback((code) => {
    saveLanguage(code);
    setLangState(code);
  }, []);

  // First visit: continue to the walkthrough; from the header: just close.
  const chooseLanguage = (code) => {
    const first = !getSavedLanguage();
    setLang(code);
    if (first) showFirst(config);
    else setPanel(null);
  };

  const walkDone = () => {
    markWalkthroughSeen();
    if (askConsent(config)) {
      setConsentRequired(true);
      setPanel('consent');
    } else setPanel(null);
  };
  const choose = (yes) => {
    setAiConsent(yes);
    setConsentRequired(false);
    setPanel(null);
  };

  return (
    <ToastProvider>
    <div className={`app ${wide ? 'app-wide' : ''}`}>
      <header className="topbar">
        {inner ? (
          <BackButton lang={lang} />
        ) : (
          /* translate="no": browser page-translation must not turn the logo into words */
          <Link to="/" className="brand" aria-label="Arzi home" translate="no">
            <span className="brand-mark notranslate" aria-hidden="true">अ</span>
            <span className="brand-name notranslate">arzi</span>
          </Link>
        )}
        <div className="topbar-right">
          {!wide && (
            <button type="button" className="lang-button" onClick={() => setPanel('lang')} aria-label={t(lang, 'changeLanguage')} title={t(lang, 'changeLanguage')} translate="no">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.9 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26Zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.08 16Zm2.95-8H5.08a8 8 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.03 8ZM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96ZM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38Z"/></svg>
              <span className="notranslate hdr-text" lang={lang} dir={textDir(lang)}>{getLanguage(lang).label}</span>
            </button>
          )}
          {!wide && pathname !== '/history' && (
            <Link to="/history" className="nav-link" aria-label={t(lang, 'history')}>
              <svg className="hdr-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm4 18H6V4h7v5h5v11ZM8 13h8v2H8v-2Zm0 4h8v2H8v-2Z"/></svg>
              <span className="hdr-text">{t(lang, 'history')}</span>
            </Link>
          )}
        </div>
      </header>

      <Suspense fallback={<p className="muted page-loading">…</p>}>
        <Routes>
          <Route path="/" element={<ErrorBoundary key={pathname} lang={lang}><Home lang={lang} setLang={setLang} config={config} /></ErrorBoundary>} />
          <Route path="/documents/:id" element={<ErrorBoundary key={pathname} lang={lang}><DocumentStatus lang={lang} config={config} /></ErrorBoundary>} />
          <Route path="/history" element={<ErrorBoundary key={pathname} lang={lang}><History lang={lang} /></ErrorBoundary>} />
          {/* Keep in step with CLIENT_ROUTES in server/src/app.js (anything else is a 404). */}
          <Route path="/advocate" element={<ErrorBoundary key={pathname} lang={lang}><Advocate view="queue" /></ErrorBoundary>} />
          <Route path="/advocate/login" element={<ErrorBoundary key={pathname} lang={lang}><Advocate view="login" /></ErrorBoundary>} />
          <Route path="/advocate/case/:id" element={<ErrorBoundary key={pathname} lang={lang}><Advocate view="case" /></ErrorBoundary>} />
          <Route path="/advocate/:id" element={<ErrorBoundary key={pathname} lang={lang}><Advocate view="legacy" /></ErrorBoundary>} />
          <Route path="/me/:token" element={<ErrorBoundary key={pathname} lang={lang}><Restore lang={lang} /></ErrorBoundary>} />
          <Route path="/draft/:id" element={<ErrorBoundary key={pathname} lang={lang}><SendReview lang={lang} /></ErrorBoundary>} />
          <Route path="/lab/ondevice" element={<ErrorBoundary key={pathname} lang={lang}><LabOnDevice /></ErrorBoundary>} />
          <Route path="*" element={<ErrorBoundary key={pathname} lang={lang}><NotFound lang={lang} /></ErrorBoundary>} />
        </Routes>
      </Suspense>

      <footer className="footer">
        {!wide && (
          <nav className="footer-links" aria-label="Arzi">
            <button type="button" className="footer-link" onClick={() => setPanel('walk')}>
              {t(lang, 'howItWorksLink')}
            </button>
            <button type="button" className="footer-link" onClick={() => setPanel('consent')}>
              {t(lang, 'privacyLink')}
            </button>
            <button type="button" className="footer-link" data-aid-link onClick={() => setPanel('aid')}>
              {t(lang, 'aidLink')}
            </button>
            <Link className="footer-link" to="/advocate">
              {t(lang, 'advocateDeskLink')}
            </Link>
          </nav>
        )}
        <p>{t(wide ? 'en' : lang, 'footerTool')}</p>
        <p>{t(wide ? 'en' : lang, 'notLegalAdvice')}</p>
        <ModeBadges config={config} lang={wide ? 'en' : lang} />
      </footer>

      {panel === 'lang' && (
        <LanguagePicker
          current={getSavedLanguage() ? lang : null}
          suggested={suggested}
          onChoose={chooseLanguage}
          onClose={getSavedLanguage() ? () => setPanel(null) : undefined}
        />
      )}
      {panel === 'walk' && <Walkthrough lang={lang} onDone={walkDone} />}
      {panel === 'aid' && <LegalAidSheet lang={lang} onClose={() => setPanel(null)} />}
      {panel === 'consent' &&
        (localSpeech ? (
          <ConsentSheet lang={lang} providers={outsideServices(config)} current={getAiChoice()} onChoose={choose} onClose={() => setPanel(null)} />
        ) : (
          <BeforeYouStart
            lang={lang}
            providers={outsideServices(config)}
            current={getAiChoice()}
            required={consentRequired}
            onChoose={choose}
            onClose={() => setPanel(null)}
          />
        ))}
    </div>
    </ToastProvider>
  );
}

// Inner pages: "‹ Back" in place of the logo. Goes back in the app's own history when
// there is one (a page opened from a share link or a bookmark has none), else up a level.
function BackButton({ lang }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const up = pathname.startsWith('/documents/') ? '/history' : '/';
  return (
    <button
      type="button"
      className="back-btn"
      aria-label={t(lang, 'back')}
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(up))}
    >
      <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true">
        <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="hdr-text">{t(lang, 'back')}</span>
    </button>
  );
}
