// Sharing a finished notice: the phone's own share menu (Web Share API) where the
// browser has one; otherwise a small sheet with WhatsApp and Copy link.
import { useCallback, useEffect, useState } from 'react';
import { t } from '@arzi/shared';
import Sheet from './Sheet.jsx';
import { useToast } from './Toast.jsx';
import { getShareLink, nativeShare, whatsAppUrl, copyText } from '../lib/share.js';

// Returns share() for a tap handler, plus the fallback sheet to render.
// `enabled` false: nothing is fetched (the notice is not ready to share yet).
export function useShare(doc, enabled = true) {
  const toast = useToast();
  const [link, setLink] = useState(null);
  const [fallback, setFallback] = useState(false);
  const lang = doc?.language ?? 'en';

  // Fetch the link before the tap, so the share menu opens inside the tap.
  useEffect(() => {
    if (!enabled || !doc) return;
    let live = true;
    getShareLink(doc).then((url) => live && setLink(url));
    return () => {
      live = false;
    };
  }, [doc?.id, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = useCallback(async () => {
    const url = link ?? (await getShareLink(doc));
    if (!url) return toast(t(lang, 'shareFailed'));
    if (!link) setLink(url);
    const result = await nativeShare(doc, url);
    if (result === 'unsupported') setFallback(true);
  }, [doc, link, lang, toast]);

  const sheet = fallback && link && (
    <Sheet labelledBy="share-title" onClose={() => setFallback(false)}>
      <h2 id="share-title" className="sheet-title">
        {t(lang, 'shareTitle')}
      </h2>
      <input className="share-link" readOnly value={link} aria-label={t(lang, 'copyLink')} onFocus={(e) => e.target.select()} />
      <div className="sheet-actions">
        <a className="btn btn-big btn-whatsapp" href={whatsAppUrl(doc, link)} target="_blank" rel="noopener" onClick={() => setFallback(false)}>
          {t(lang, 'shareWhatsApp')}
        </a>
        <button
          type="button"
          className="btn btn-big"
          data-autofocus
          onClick={async () => {
            const ok = await copyText(link);
            if (ok) setFallback(false);
            toast(t(lang, ok ? 'linkCopied' : 'copyFailed'));
          }}
        >
          {t(lang, 'copyLink')}
        </button>
        <button type="button" className="btn btn-link" onClick={() => setFallback(false)}>
          {t(lang, 'deleteNo')}
        </button>
      </div>
    </Sheet>
  );

  return { share, sheet };
}
