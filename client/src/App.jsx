// App shell: header, routes, first-visit onboarding (walkthrough → consent sheet)
// and the footer ("not legal advice", document-tool line, How it works, Privacy & AI).
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { LANGUAGES, t } from '@arzi/shared';
import { api } from './lib/api.js';
import { getUserId, getSavedLanguage, saveLanguage, detectLanguage } from './lib/userId.js';
import ModeBadges from './components/ModeBadges.jsx';
import { Walkthrough, ConsentSheet } from './components/Onboarding.jsx';
import { setRuntimeConfig } from './lib/ai.js';
import { getAiChoice, setAiConsent, walkthroughSeen, markWalkthroughSeen } from './lib/prefs.js';
import Home from './pages/Home.jsx';
// Other screens load only when opened, so the home screen starts faster.
const DocumentStatus = lazy(() => import('./pages/DocumentStatus.jsx'));
const Advocate = lazy(() => import('./pages/Advocate.jsx'));
const History = lazy(() => import('./pages/History.jsx'));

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
  const wide = useLocation().pathname.startsWith('/advocate'); // advocate desk: laptop layout, no onboarding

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
    <div className={`app ${wide ? 'app-wide' : ''}`}>
      <header className="topbar">
        {/* translate="no": browser page-translation must not turn the logo into words */}
        <Link to="/" className="brand" aria-label="Arzi home" translate="no">
          <span className="brand-mark notranslate" aria-hidden="true">अ</span>
          <span className="brand-name notranslate">arzi</span>
        </Link>
        {!wide && (
          <Link to="/history" className="nav-link">
            {t(lang, 'history')}
          </Link>
        )}
      </header>

      <Suspense fallback={<p className="muted page-loading">…</p>}>
        <Routes>
          <Route path="/" element={<Home lang={lang} setLang={setLang} config={config} />} />
          <Route path="/documents/:id" element={<DocumentStatus lang={lang} config={config} />} />
          <Route path="/history" element={<History lang={lang} />} />
          <Route path="/advocate" element={<Advocate config={config} />} />
          <Route path="/advocate/:id" element={<Advocate config={config} />} />
          <Route path="*" element={<Home lang={lang} setLang={setLang} config={config} />} />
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
  );
}
