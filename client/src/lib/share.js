// PDF and share helpers for a finished document.
import { t } from '@arzi/shared';
import { api } from './api.js';
import { getUserId } from './userId.js';

// The server sends the PDF, or a printable page if PDF generation failed.
export const pdfUrl = (doc) => `/api/documents/${doc.id}/pdf?userId=${encodeURIComponent(getUserId())}`;

// A share link uses a random per-document token, never the private anonymous user ID.
// Fetched ahead of the tap: the phone's share menu must open inside the tap itself
// (Safari refuses it after an awaited network request).
export async function getShareLink(doc) {
  const r = await api(`/documents/${doc.id}/share?userId=${encodeURIComponent(getUserId())}`, { method: 'POST' });
  return r.ok ? `${window.location.origin}${r.data.path}` : null;
}

export const shareText = (doc, url) => t(doc.language, 'shareMessage', { url });
export const whatsAppUrl = (doc, url) => `https://wa.me/?text=${encodeURIComponent(shareText(doc, url))}`;

export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

// The phone's own share menu. Returns 'shared' | 'cancelled' | 'unsupported'.
export async function nativeShare(doc, url) {
  if (!canNativeShare()) return 'unsupported';
  const data = { title: t(doc.language, 'shareTitle'), text: t(doc.language, 'shareMessage', { url: '' }).replace(/[:\s]+$/, ''), url };
  if (navigator.canShare && !navigator.canShare(data)) return 'unsupported';
  try {
    await navigator.share(data);
    return 'shared';
  } catch (err) {
    return err?.name === 'AbortError' ? 'cancelled' : 'unsupported';
  }
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / no permission: a hidden textarea and execCommand.
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand?.('copy') ?? false;
    area.remove();
    return ok;
  }
}
