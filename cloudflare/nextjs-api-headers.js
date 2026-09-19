/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QREndless — Next.js API Security Headers (Reference File)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * REFERENCE ONLY — NOT actively imported by next.config.ts.
 * This file documents the recommended security headers for the QREndless app.
 *
 * CORS Architecture:
 * ──────────────────
 * Access-Control-Allow-Origin is NOT set here or in _headers.
 * middleware.ts handles ALL CORS for API routes dynamically — it checks
 * isOriginAllowed() against ALLOWED_DOMAINS (qrendless.pro, space-z.ai,
 * pages.dev) and sets the specific origin per-request. This prevents
 * duplicate headers and ensures only authorized origins can call the API.
 *
 * CSP Architecture:
 * ──────────────────
 * CSP is set by middleware.ts ONLY (single source of truth).
 * The CSP below is kept in sync with middleware.ts buildCSP() for reference.
 * ═══════════════════════════════════════════════════════════════════════════
 */

const apiSecurityHeaders = [
  // ─── API Route Headers (/api/*) ─────────────────────────────────────────
  // NOTE: CORS is handled by middleware.ts (strict origin check).
  // No Access-Control-Allow-Origin set here — middleware sets it dynamically.
  {
    source: '/api/:path*',
    headers: [
      { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, proxy-revalidate' },
      { key: 'Pragma', value: 'no-cache' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-API-Version', value: '2.0' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      // CORS — handled by middleware.ts (strict origin check, NOT * wildcard)
      // Access-Control-Allow-Origin is NOT set here.
      // middleware.ts sets it dynamically based on ALLOWED_DOMAINS.
    ],
  },
  // ─── Scan API Extra Headers (/api/scan) ─────────────────────────────────
  {
    source: '/api/scan',
    headers: [
      { key: 'X-RateLimit-Policy', value: '20;w=60' },
      { key: 'X-Max-Upload-Size', value: '10MB' },
    ],
  },
  // ─── Static Assets (immutable cache) ────────────────────────────────────
  {
    source: '/_next/static/:path*',
    headers: [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
    ],
  },
  // ─── Global Security Headers ────────────────────────────────────────────
  // NOTE: CSP is set by middleware.ts ONLY (single source of truth).
  // The CSP below is kept in sync with middleware.ts buildCSP() for reference.
  {
    source: '/:path*',
    headers: [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      // Cross-Origin-Resource-Policy: set by middleware.ts ONLY (single source of truth)
      // CSP — kept in sync with middleware.ts buildCSP() for reference only:
      {
        key: 'Content-Security-Policy',
        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https: https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://images.openfoodfacts.org https://covers.openlibrary.org; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://www.google.com https://world.openfoodfacts.org https://openlibrary.org; worker-src 'self' blob:; frame-src 'self' https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://tpc.googlesyndication.com https://pagead2.googlesyndication.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://www.google.com; manifest-src 'self'",
      },
    ],
  },
];

module.exports = { apiSecurityHeaders };
