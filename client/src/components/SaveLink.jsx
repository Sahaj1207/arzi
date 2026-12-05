// "Save my documents link": a private link (/me/<token>) that brings this person's
// documents back on any phone. Main action: send it to their own WhatsApp; Copy link
// as the fallback. Arzi says briefly, in their language, to keep it safe.
// "Make a new link" revokes the old one.
import { useState } from 'react';
import { t } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId, getSavedLink, saveLink } from '../lib/userId.js';
import { copyText } from '../lib/share.js';
import { speak, stopSpeaking } from '../voice/tts.js';
import Sheet from './Sheet.jsx';
import { useToast } from './Toast.jsx';

async function makeLink() {
  const r = await api('/recovery/link', { method: 'POST', body: { userId: getUserId() } });
  if (!r.ok) return null;
  const url = `${window.location.origin}/me/${r.data.token}`;
  saveLink(url);
  return url;
}

export default function SaveLink({ lang }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setOpen(true);
    speak(t(lang, 'saveLinkBody'), lang).catch(() => {});
    const url = getSavedLink() ?? (await makeLink());
    if (!url) toast(t(lang, 'saveLinkError'));
    setLink(url);
  };
  const renew = async () => {
    setBusy(true);
    const url = await makeLink();
    setBusy(false);
    if (!url) return toast(t(lang, 'saveLinkError'));
    setLink(url);
    toast(t(lang, 'saveLinkNewDone'));
  };
  const close = () => {
    stopSpeaking();
    setOpen(false);
  };
  const message = link ? `${t(lang, 'saveLinkMessage')} ${link}` : '';

  return (
    <>
      <button type="button" className="btn btn-big save-link-btn" onClick={start}>
        {t(lang, 'saveLinkTitle')}
      </button>
      {open && (
        <Sheet labelledBy="save-link-title" onClose={close}>
          <h2 id="save-link-title" className="sheet-title">
            {t(lang, 'saveLinkTitle')}
          </h2>
          <p className="sheet-body">{t(lang, 'saveLinkBody')}</p>
          {link && <input className="share-link" readOnly value={link} aria-label={t(lang, 'copyLink')} onFocus={(e) => e.target.select()} />}
          <div className="sheet-actions">
            <a
              className={`btn btn-primary btn-big${link ? '' : ' disabled'}`}
              href={link ? `https://wa.me/?text=${encodeURIComponent(message)}` : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!link}
            >
              {t(lang, 'saveLinkSend')}
            </a>
            <button
              type="button"
              className="btn btn-big"
              disabled={!link}
              onClick={async () => toast(t(lang, (await copyText(link)) ? 'linkCopied' : 'shareFailed'))}
            >
              {t(lang, 'copyLink')}
            </button>
            <button type="button" className="btn btn-link" disabled={busy} onClick={renew}>
              {t(lang, 'saveLinkNew')}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
