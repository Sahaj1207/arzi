// Security headers (helmet) and the printable notice page's inline script nonce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupServer } from './helpers.js';
import { documentHtml } from '../src/pdf/noticeHtml.js';

const s = setupServer();

test('every response carries the security headers', async () => {
  const res = await fetch(s.base + '/health');
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
  assert.match(csp, /connect-src 'self' https:\/\/api\.sarvam\.ai https:\/\/api\.groq\.com/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/); // plain-http docker must keep working
  assert.match(res.headers.get('strict-transport-security'), /max-age=31536000/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('the printable page has no inline handlers; its one script carries the nonce', () => {
  const doc = {
    id: 'd1',
    language: 'en',
    status: 'approved',
    consent: null,
    version: { no: 1, notice: 'LEGAL NOTICE', summary: 'One point' },
  };
  const html = documentHtml(doc, { print: true, nonce: 'abc123' });
  assert.doesNotMatch(html, /\bon[a-z]+="/);
  assert.match(html, /<script nonce="abc123">/);
  assert.match(html, /getElementById\('save-pdf'\)/);
  // The PDF render (no print toolbar) has no script at all.
  assert.doesNotMatch(documentHtml(doc), /<script/);
});
