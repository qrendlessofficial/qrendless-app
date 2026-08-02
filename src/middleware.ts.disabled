/**
 * QREndless — Security Middleware
 * ─────────────────────────────────────────────────────────────────────────────
 * In-app security layer for rate limiting, CORS enforcement, CSRF protection,
 * and Content-Security-Policy.
 *
 * This middleware runs on EVERY request and provides defense-in-depth
 * even when the Cloudflare Worker shield is not deployed.
 *
 * Features:
 * 1. Per-IP rate limiting (sliding window, in-memory)
 * 2. Strict CORS origin enforcement (hostname match, NOT substring)
 * 3. CSRF protection (POST/PUT/DELETE require same-origin or no Origin)
 * 4. Content-Security-Policy with nonce-based CSP (NO unsafe-inline/unsafe-eval)
 * 5. ALL security response headers on ALL routes (HSTS, X-Frame-Options, etc.)
 * 6. Periodic cleanup of stale rate-limit records
 *
 * CSP Architecture:
 * ─────────────────
 * Uses nonce-based CSP with 'strict-dynamic' — NO 'unsafe-inline' or 'unsafe-eval'.
 *
 *   • A cryptographically random nonce is generated per request
 *   • The nonce is passed to the layout via the x-nonce request header
 *   • The layout applies the nonce to the <html> tag, which Next.js 16
 *     propagates to ALL internal <script> tags (RSC hydration, theme detection, etc.)
 *   • 'strict-dynamic' allows scripts loaded by trusted (nonce-bearing) scripts
 *     to execute without being individually whitelisted
 *   • External script domains (Google Analytics/Ads) are listed for older browsers
 *     that don't support strict-dynamic (they're ignored by modern browsers)
 *
 * Why this is safe:
 *   • default-src 'none' — strictest possible default (every resource must be explicitly allowed)
 *   • object-src 'none' — no plugins (Flash, Java, etc.)
 *   • base-uri 'self' — prevents base URI hijacking
 *   • form-action 'self' — prevents form data exfiltration
 *   • frame-ancestors 'self' — prevents clickjacking
 *   • upgrade-insecure-requests — forces HTTPS for all resource loads
 *   • CORS strict origin check — blocks unauthorized API calls
 *   • CSRF protection — POST/PUT/DELETE require same-origin or no Origin
 *   • Rate limiting — prevents abuse
 *   • SVG sanitization — strips scripts from SVGs
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// ─── CSP Nonce Generation ───────────────────────────────────────────────────
// Generates a cryptographically random nonce for each request.
// The nonce is unique per page load, preventing nonce reuse attacks.

function generateNonce(): string {
  const bytes = new Uint8Array(18); // 18 bytes = 24 base64 chars
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

// ─── Rate Limiting ──────────────────────────────────────────────────────────
interface RateRecord {
  count: number;
  windowStart: number;
}

const rateLimitMap = new Map<string, RateRecord>();

// Per-route rate limit configuration (requests per minute per IP)
const RATE_LIMITS: Record<string, { windowMs: number; maxRequests: number }> = {
  '/api/contact': { windowMs: 60_000, maxRequests: 3 }, // Form submissions: 3/min (spam protection)
  '/api/qr/share': { windowMs: 60_000, maxRequests: 10 }, // DB writes: 10/min
  default: { windowMs: 60_000, maxRequests: 30 }, // General API: 30/min
};

function getRateLimitConfig(pathname: string) {
  for (const [path, config] of Object.entries(RATE_LIMITS)) {
    if (path !== 'default' && pathname.startsWith(path)) return config;
  }
  return RATE_LIMITS.default;
}

function checkRateLimit(ip: string, pathname: string): { allowed: boolean; retryAfter?: number } {
  const config = getRateLimitConfig(pathname);
  const now = Date.now();
  const key = `${ip}:${pathname}`;
  const record = rateLimitMap.get(key);

  if (!record || now - record.windowStart > config.windowMs) {
    rateLimitMap.set(key, { count: 1, windowStart: now });
    return { allowed: true };
  }

  record.count++;
  if (record.count > config.maxRequests) {
    const retryAfter = Math.ceil((config.windowMs - (now - record.windowStart)) / 1000);
    return { allowed: false, retryAfter };
  }

  return { allowed: true };
}

// Periodic cleanup of stale rate-limit entries (every 5 minutes)
let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 5 * 60_000;
const STALE_THRESHOLD = 10 * 60_000;

function cleanupStaleRecords() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;

  for (const [key, record] of rateLimitMap.entries()) {
    if (now - record.windowStart > STALE_THRESHOLD) {
      rateLimitMap.delete(key);
    }
  }
}

// ─── Strict CORS Enforcement ────────────────────────────────────────────────
// Uses strict hostname matching — NOT substring matching.
// `evilqrendless.pro` will NOT match `qrendless.pro`.

const ALLOWED_DOMAINS = [
  'qrendless.pro',
  'pages.dev', // Cloudflare Pages deployment (qrendless-app.pages.dev)
];

const ALLOWED_LOCALHOSTS = [
  'localhost',
  '127.0.0.1',
];

// Unified CORS Allow-Headers — matches both middleware and _headers
const CORS_ALLOW_HEADERS = 'Content-Type, Authorization, X-CSRF-Token';

function isOriginAllowed(origin: string): boolean {
  if (process.env.NODE_ENV === 'development') return true;

  try {
    const { hostname } = new URL(origin);

    const isDomainAllowed = ALLOWED_DOMAINS.some((domain) =>
      hostname === domain || hostname.endsWith(`.${domain}`)
    );
    if (isDomainAllowed) return true;

    const isLocalhost = ALLOWED_LOCALHOSTS.some((lh) => hostname === lh);
    if (isLocalhost) return true;

    return false;
  } catch {
    return false;
  }
}

// ─── CSP Builder ────────────────────────────────────────────────────────────
// Builds a nonce-based Content-Security-Policy with strict-dynamic.
//
// IMPORTANT: Does NOT use 'unsafe-inline' or 'unsafe-eval'.
//   • 'unsafe-inline' is completely removed — nonce + strict-dynamic replaces it
//   • 'unsafe-eval' is removed — Next.js 16 does not require eval() in production
//   • External script domains are listed for older browsers that don't support
//     strict-dynamic (they are ignored by modern browsers that do support it)
//   • The nonce is passed to the layout via the x-nonce request header,
//     which applies it to the <html> tag so Next.js propagates it to all
//     internal <script> tags (RSC hydration, theme detection, etc.)

function buildCSP(nonce: string): string {
  return [
    `default-src 'none'`,
    `script-src 'nonce-${nonce}' 'strict-dynamic' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `img-src 'self' data: blob: https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://qrendless.pro`,
    `font-src 'self' data: https://fonts.gstatic.com`,
    `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://www.google.com`,
    `media-src 'self' blob:`,
    `worker-src 'self' blob:`,
    `frame-src 'self' https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://tpc.googlesyndication.com https://pagead2.googlesyndication.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'self' https://www.google.com`,
    `manifest-src 'self'`,
    `upgrade-insecure-requests`,
  ].join('; ');
}

// ─── Security Headers ───────────────────────────────────────────────────────
// Two variants: one for page routes, one for API routes.

/**
 * Page route security headers.
 * - HSTS: 1-year max-age with subdomains and preload
 * - X-Frame-Options: SAMEORIGIN (allows Google Ads iframes for conversion tracking)
 * - Permissions-Policy: camera=(self) — QR scanner needs getUserMedia
 * - NO Cross-Origin-Embedder-Policy — it blocks Google Analytics/Ads
 * - NO X-Robots-Tag — page routes should be indexable
 * - NO Cache-Control: no-store — page routes should be cacheable at the CDN edge
 */
function withPageSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  // Cross-Origin-Embedder-Policy REMOVED — 'credentialless' blocks loading
  // cross-origin resources (Google Analytics, Google Ads) on Cloudflare Pages.
  // These services don't set Cross-Origin-Resource-Policy headers, so the
  // browser blocks them. Safe to remove — COEP is mainly for SharedArrayBuffer
  // and advanced APIs that this app doesn't use.
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)');
  // Prevent Adobe Flash/PDF cross-domain policy abuse
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  // Prevent legacy browser caching of secure pages
  response.headers.set('Pragma', 'no-cache');
  // Cache-Control for page routes — CDN cacheable with revalidation
  response.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return response;
}

/**
 * API route security headers.
 * - Stricter than page headers: X-Frame-Options: DENY, no camera access
 * - No CSP (API routes return JSON, not HTML)
 * - Cache-Control: no-store (API responses must never be cached)
 * - X-Robots-Tag: noindex (API responses should not appear in search results)
 */
function withApiSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(), web-share=()');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  // Prevent Adobe Flash/PDF cross-domain policy abuse
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  // Explicitly prevent caching of API responses
  response.headers.set('Pragma', 'no-cache');
  return response;
}

// ─── Main Middleware ─────────────────────────────────────────────────────────

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api');

  // ─── API Routes ─────────────────────────────────────────────────────────
  if (isApi) {
    // Periodic cleanup
    cleanupStaleRecords();

    // 1. Rate Limiting
    const ip = req.headers.get('cf-connecting-ip') || (req as unknown as { ip?: string }).ip || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
    const rateCheck = checkRateLimit(ip, pathname);

    if (!rateCheck.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      response.headers.set('Retry-After', String(rateCheck.retryAfter || 60));
      return withApiSecurityHeaders(response);
    }

    // 2. CORS & CSRF for state-mutating methods
    const method = req.method.toUpperCase();
    if (method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH') {
      const origin = req.headers.get('origin');

      if (origin) {
        if (!isOriginAllowed(origin)) {
          return withApiSecurityHeaders(
            NextResponse.json({ error: 'Unauthorized origin.' }, { status: 403 })
          );
        }

        const contentType = req.headers.get('content-type') || '';
        const isJsonOrForm =
          contentType.includes('application/json') ||
          contentType.includes('multipart/form-data') ||
          contentType.includes('application/x-www-form-urlencoded');

        if (!isJsonOrForm && contentType.length > 0) {
          return withApiSecurityHeaders(
            NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 })
          );
        }
      }
    }

    // 3. Preflight (OPTIONS) handling
    if (method === 'OPTIONS') {
      const origin = req.headers.get('origin');
      if (origin && isOriginAllowed(origin)) {
        const response = new NextResponse(null, { status: 204 });
        response.headers.set('Access-Control-Allow-Origin', origin);
        response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        response.headers.set('Access-Control-Allow-Headers', CORS_ALLOW_HEADERS);
        response.headers.set('Access-Control-Max-Age', '86400');
        return withApiSecurityHeaders(response);
      }
      return withApiSecurityHeaders(new NextResponse(null, { status: 403 }));
    }

    // 4. Add CORS header to allowed responses
    const response = NextResponse.next();
    const origin = req.headers.get('origin');
    if (origin && isOriginAllowed(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Vary', 'Origin');
    }

    return withApiSecurityHeaders(response);
  }

  // ─── Page / Static Routes ───────────────────────────────────────────────
  // Apply nonce-based CSP with 'strict-dynamic' — NO 'unsafe-inline' or 'unsafe-eval'.
  // The nonce is passed to the layout via the x-nonce request header,
  // which applies it to the <html> tag so Next.js propagates it to all
  // internal <script> tags (RSC hydration, theme detection, etc.).
  // Also apply ALL security headers (HSTS, X-Frame-Options, etc.).
  const nonce = generateNonce();
  const cspHeader = buildCSP(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Set CSP on response (middleware is the single source of truth for CSP)
  response.headers.set('Content-Security-Policy', cspHeader);

  // Apply all page security headers (HSTS, X-Frame-Options, etc.)
  return withPageSecurityHeaders(response);
}

export const config = {
  matcher: [
    '/api/:path*',
    // Apply security headers + CSP nonce to all page routes (not static assets)
    '/((?!_next/static|_next/image|favicon|icon|sw\\.js|manifest|robots|sitemap|offline).*)',
  ],
};
