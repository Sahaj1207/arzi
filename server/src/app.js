// Builds the Express app (no listen), so tests can start it on any port.
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import crypto from 'node:crypto';
import { publicConfig, REPO_ROOT } from './config.js';
import { db } from './db.js';
import { pdfRouter } from './routes/pdf.js';
import { documentsRouter, notesRouter } from './routes/documents.js';
import { advocateRouter } from './routes/advocate.js';
import { filesRouter, sharedRouter } from './routes/files.js';
import { demoRouter, demoApproveHandler } from './demo/sample.js';
import { aiRouter } from './routes/ai.js';
import { consultRouter } from './routes/consultations.js';
import { findChromium } from './pdf/render.js';
import { authRouter } from './routes/auth.js';
import { recoveryRouter } from './routes/recovery.js';
import { originCheck } from './auth/middleware.js';
import { seedAccounts } from './auth/accounts.js';
import { speechRouter, localSpeechStatus } from './routes/speech.js';

// Every page the React app has (anything else is a 404). Keep in step with App.jsx.
export const CLIENT_ROUTES = [
  /^\/$/,
  /^\/history\/?$/,
  /^\/documents\/[A-Za-z0-9-]{1,80}\/?$/,
  /^\/advocate\/?$/,
  /^\/advocate\/login\/?$/,
  /^\/advocate\/case\/[A-Za-z0-9-]{1,80}\/?$/,
  /^\/advocate\/[A-Za-z0-9-]{1,80}\/?$/, // round-2 links: redirected to /advocate/case/:id
  /^\/me\/[A-Za-z0-9_-]{20,100}\/?$/, // document recovery link
  /^\/lab\/ondevice\/?$/, // hidden test page (on-device speech check)
  /^\/draft\/[A-Za-z0-9-]{8,80}\/?$/, // "What the advocate will see" (draft kept on the phone)
];

export function createApp() {
  seedAccounts(); // demo reviewer accounts + the system account (idempotent)
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true); // correct client IPs behind Render's proxy (used by usage limits)
  // gzip text responses (HTML, JS, CSS, JSON). Audio and PDFs are skipped as already compressed.
  app.use(compression({ filter: (req, res) => !/^(audio|application\/pdf)/.test(String(res.getHeader('Content-Type') ?? '')) && compression.filter(req, res) }));
  app.use(securityHeaders());
  if (process.env.LOG_REQUESTS) app.use(requestLog);
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', originCheck); // every state-changing request must come from this site

  app.get('/api/health', (_req, res) => {
    const ok = db.prepare('SELECT 1 AS ok').get().ok === 1;
    res.json({ ok, time: new Date().toISOString() });
  });

  app.get('/api/config', (_req, res) => {
    res.json(publicConfig({ pdf: findChromium() ? 'server' : 'print', localSpeech: localSpeechStatus() }));
  });

  app.use('/api/documents', documentsRouter);
  app.use('/api/documents', filesRouter);
  app.post('/api/documents/:id/demo-approve', demoApproveHandler);
  app.use('/api/demo', demoRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/speech', speechRouter);
  app.use('/api/shared', sharedRouter);
  app.use('/api/notes', notesRouter);
  app.use('/api/consultations', consultRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/advocate', advocateRouter);
  app.use('/api/recovery', recoveryRouter);
  app.use('/api/pdf', pdfRouter);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

  // Serve the built frontend (client/dist). In development Vite serves it instead.
  const clientDist = path.join(REPO_ROOT, 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    // Built files in /assets have a content hash in their name, so they never change:
    // cache them for a year. index.html is always re-checked so a deploy shows at once.
    app.use(
      express.static(clientDist, {
        setHeaders(res, file) {
          const immutable = file.includes(`${path.sep}assets${path.sep}`);
          res.setHeader('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache');
        },
      }),
    );
    const index = path.join(clientDist, 'index.html');
    app.get('/{*path}', (req, res) => {
      res.set('Cache-Control', 'no-cache');
      // Recovery links carry a secret: keep them out of search engines.
      if (req.path.startsWith('/me/') || req.path.startsWith('/lab/')) res.set('X-Robots-Tag', 'noindex, nofollow');
      // Unknown pages get a real 404 status; the app shows its "page not found" screen.
      res.status(CLIENT_ROUTES.some((r) => r.test(req.path)) ? 200 : 404).sendFile(index);
    });
  } else {
    app.get('/{*path}', (req, res) =>
      res
        .status(CLIENT_ROUTES.some((r) => r.test(req.path)) ? 200 : 404)
        .type('text')
        .send('Arzi API is running. Frontend not built: run `npm run build` or use the Vite dev server.'),
    );
  }

  // Last-resort error handler: log it, answer with JSON, keep the server alive.
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_json' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'too_large' });
    console.error('[server] unhandled error:', err);
    if (!res.headersSent) res.status(500).json({ error: 'server_error' });
  });

  return app;
}

// Security headers (helmet). The CSP allows only this origin: fonts are bundled, the
// React app is built JS and CSS files, Sarvam / Groq are called from the server
// (listed in connect-src anyway, so moving a call to the browser can't break silently).
// Inline <style> is allowed (the print page and React style props); inline scripts
// need a per-request nonce (only the printable notice page has one).
// upgrade-insecure-requests is off so `docker compose up` on plain http keeps working.
function securityHeaders() {
  const csp = helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", (_req, res) => `'nonce-${res.locals.cspNonce}'`],
        'script-src-attr': ["'none'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'font-src': ["'self'", 'data:'],
        'img-src': ["'self'", 'data:', 'blob:'],
        'media-src': ["'self'", 'data:', 'blob:'],
        'connect-src': ["'self'", 'https://api.sarvam.ai', 'https://api.groq.com'],
        'frame-ancestors': ["'none'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'upgrade-insecure-requests': null,
      },
    },
    strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' },
    crossOriginEmbedderPolicy: false,
  });
  return (req, res, next) => {
    res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
    csp(req, res, next);
  };
}

// Optional request log (LOG_REQUESTS=1). Recovery tokens are secrets: they are cut out
// of every logged path (/me/<token> → /me/[redacted]).
export const redactPath = (p) => String(p).replace(/\/me\/[^/?#]+/g, '/me/[redacted]');
function requestLog(req, res, next) {
  const started = Date.now();
  res.on('finish', () => console.log(`${req.method} ${redactPath(req.originalUrl)} ${res.statusCode} ${Date.now() - started}ms`));
  next();
}
