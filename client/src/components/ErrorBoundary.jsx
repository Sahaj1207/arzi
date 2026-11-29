// Any crash inside a page shows a friendly screen with a retry button instead of a
// blank page. Wraps every route in App.jsx (keyed by the path, so moving to another
// page starts clean).
import { Component } from 'react';
import { t } from '@arzi/shared';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[arzi] page crashed:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const lang = this.props.lang ?? 'en';
    return (
      <main className="crash" role="alert">
        <h1>{t(lang, 'crashTitle')}</h1>
        <p>{t(lang, 'crashBody')}</p>
        <button type="button" className="btn btn-primary btn-big" onClick={() => window.location.reload()}>
          {t(lang, 'crashRetry')}
        </button>
        <a className="btn btn-link" href="/history">
          {t(lang, 'crashMyDocs')}
        </a>
      </main>
    );
  }
}

// React.lazy, but when a page's code file is gone (the site was updated while the
// page was open, so the old file name no longer exists), reload once to get the new
// version instead of crashing. This was the blank page after the affidavit interview.
export function lazyWithReload(load) {
  return async () => {
    try {
      const mod = await load();
      sessionStorage.removeItem('arzi.chunkReload');
      return mod;
    } catch (err) {
      if (!sessionStorage.getItem('arzi.chunkReload')) {
        sessionStorage.setItem('arzi.chunkReload', '1');
        window.location.reload();
        return new Promise(() => {}); // the page is reloading
      }
      throw err; // still failing: the error boundary shows the retry screen
    }
  };
}
