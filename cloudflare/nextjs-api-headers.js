/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QREndless — Next.js API Security Headers
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Add this to your next.config.ts headers() function.
 * These headers are applied at the Next.js level, so they work
 * EVEN WITHOUT Cloudflare (e.g., during local dev, or on Vercel).
 *
 * This is the LAST LINE OF DEFENSE — Cloudflare provides the first.
 * ═══════════════════════════════════════════════════════════════════════════
 */

const apiSecurityHeaders = [
  // ─── API Route Headers (/api/*) ─────────────────────────────────────────
  {
    source: '/api/:path*',
    headers: [
      { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, proxy-revalidate' },
      { key: 'Pragma', value: 'no-cache' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-API-Version', value: '2.0' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      // CORS — locked to your domain
      { key: 'Access-Control-Allow-Origin', value: 'https://qrendless.pro' },
      { key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
      { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, X-CSRF-Token' },
      { key: 'Access-Control-Max-Age', value: '86400' },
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
  {
    source: '/:path*',
    headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), clipboard-write=(self), web-share=(self)' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
      {
        key: 'Content-Security-Policy',
        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
      },
    ],
  },
];

module.exports = { apiSecurityHeaders };
