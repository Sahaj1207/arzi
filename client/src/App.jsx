// App shell: header, routes, first-visit onboarding (walkthrough → consent sheet)
// and the footer ("not legal advice", document-tool line, How it works, Privacy & AI).
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { LANGUAGES, t } from '@arzi/shared';
import { api } from './lib/api.js';
import { getUserId, getSavedLanguage, saveLanguage, detectLanguage } from './lib/userId.js';
import ModeBadges from './components/ModeBadges.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { Walkthrough, ConsentSheet } from './components/Onboarding.jsx';
import { setRuntimeConfig } from './lib/ai.js';
import { getAiChoice, setAiConsent, walkthroughSeen, markWalkthroughSeen } from './lib/prefs.js';
import Home from './pages/Home.jsx';
import ErrorBoundary, { lazyWithReload } from './components/ErrorBoundary.jsx';
// Other screens load only when opened, so the home screen starts faster.
const DocumentStatus = lazy(lazyWithReload(() => import('./pages/DocumentStatus.jsx')));
const Advocate = lazy(lazyWithReload(() => import('./pages/Advocate.jsx')));
const History = lazy(lazyWithReload(() => import('./pages/History.jsx')));
const Restore = lazy(lazyWithReload(() => import('./pages/Restore.jsx')));
const LabOnDevice = lazy(lazyWithReload(() => import('./pages/LabOnDevice.jsx')));
const NotFound = lazy(lazyWithReload(() => import('./pages/NotFound.jsx')));

export default function App() {
  const [config, setConfig] = useState(null);
  const [lang, setLangState] = useState(() => {
    const visible = (code) => LANGUAGES.some((l) => l.code === code);
    const saved = getSavedLanguage();
    if (saved && visible(saved)) return saved;
    const detected = detectLanguage();
    return visible(detected) ? detected : 'en';
  });
  // null | 'walk' | 'consent' — which onboarding panel is open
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

  // First visit: walkthrough, then (only with AI keys) the consent choice.
  useEffect(() => {
    if (!config || wide) return;
    if (!walkthroughSeen()) setPanel('walk');
    else if (config.aiProviders?.length && getAiChoice() === null) {
      setConsentRequired(true);
      setPanel('consent');
    }
  }, [config, wide]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code) => {
    saveLanguage(code);
    setLangState(code);
  }, []);

  const walkDone = () => {
    markWalkthroughSeen();
    if (aiProviders.length && getAiChoice() === null) {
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
        {!wide && pathname !== '/history' && (
          <Link to="/history" className="nav-link">
            {t(lang, 'history')}
          </Link>
        )}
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
            {aiProviders.length > 0 && (
              <button type="button" className="footer-link" onClick={() => setPanel('consent')}>
                {t(lang, 'privacyLink')}
              </button>
            )}
            <Link className="footer-link" to="/advocate">
              {t(lang, 'advocateDeskLink')}
            </Link>
          </nav>
        )}
        <p>{t(wide ? 'en' : lang, 'footerTool')}</p>
        <p>{t(wide ? 'en' : lang, 'notLegalAdvice')}</p>
        <ModeBadges config={config} />
      </footer>

      {panel === 'walk' && <Walkthrough lang={lang} onDone={walkDone} />}
      {panel === 'consent' && (
        <ConsentSheet
          lang={lang}
          providers={aiProviders}
          current={getAiChoice()}
          required={consentRequired}
          onChoose={choose}
          onClose={() => setPanel(null)}
        />
      )}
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
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(up))}
    >
      <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true">
        <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {t(lang, 'back')}
    </button>
  );
}
