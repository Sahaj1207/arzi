// API calls for the reviewer desk. The session is an httpOnly cookie set by
// /api/auth/login, so nothing secret is kept in the page.
import { api } from './api.js';

export const advocateApi = (path, options = {}) => api(`/advocate${path}`, options);
export const authApi = (path, options = {}) => api(`/auth${path}`, options);

// Times are stored in UTC; reviewers see Indian time.
export const ist = (iso) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';

// "2 h", "3 d": how long since a UTC time.
export function ago(iso, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} d`;
}
