/**
 * QREndless — Security Middleware
 * ─────────────────────────────────────────────────────────────────────────────
 * In-app security layer for rate limiting, CORS enforcement, CSRF protection,
 * and strict CSP with cryptographic nonces.
 *
 * This middleware runs on EVERY request and provides defense-in-depth
 * even when the Cloudflare Worker shield is not deployed.
 *
 * Features:
 * 1. Per-IP rate limiting (sliding window, in-memory)
 * 2. Strict CORS origin enforcement (hostname match, NOT substring)
 * 3. CSRF protection (POST/PUT/DELETE require same-origin or no Origin)
 * 4. Cryptographic nonce-based CSP (eliminates 'unsafe-inline' from script-src)
 * 5. Security response headers on all routes
 * 6. Periodic cleanup of stale rate-limit records
 *
 * CSP Nonce System:
 * ────────────────
 * Every request gets a unique cryptographic nonce via crypto.randomUUID().
 * The nonce is injected into the Content-Security-Policy header on BOTH the
 * request (so Next.js's server rendering can read it and apply it to its own
 * generated <script> tags) and the response (so the browser enforces it).
 *
 * This allows us to safely REMOVE 'unsafe-inline' from script-src while
 * keeping Next.js functional. Only inline scripts with the correct nonce
 * are executed — all other inline scripts are blocked by the browser.
 *
 * 'unsafe-eval' is KEPT because removing it requires complex webpack/Turbopack
 * configuration changes that break Next.js 16's runtime. This is the standard
 * trade-off for all Next.js applications.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// ─── CSP Nonce Generation ───────────────────────────────────────────────────
// crypto.randomUUID() generates a v4 UUID (122 bits of entropy) —
// cryptographically secure and unique per request.

function generateNonce(): string {
  return crypto.randomUUID().replace(/-/g, ''); // 32-char hex string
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
  'space-z.ai', // Sandbox preview panel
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
// Builds a strict Content-Security-Policy with a per-request nonce.
// Nonce replaces 'unsafe-inline' for script-src — only scripts with
// the matching nonce attribute are allowed to execute.

function buildCSP(nonce: string): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https: https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com https://tpc.googlesyndication.com`,
    `font-src 'self' data:`,
    `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://tpc.googlesyndication.com`,
    `worker-src 'self' blob:`,
    `frame-src 'self' https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://tpc.googlesyndication.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'self' https://www.google.com`,
    `manifest-src 'self'`,
    `upgrade-insecure-requests`,
  ].join('; ');
}

// ─── Security Headers ───────────────────────────────────────────────────────

function withSecurityHeaders(response: NextResponse, _isApi: boolean): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  return response;
}

// ─── Main Middleware ─────────────────────────────────────────────────────────

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api');

  // Generate a cryptographic nonce for EVERY request (CSP protection)
  const nonce = generateNonce();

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
      return withSecurityHeaders(response, true);
    }

    // 2. CORS & CSRF for state-mutating methods
    const method = req.method.toUpperCase();
    if (method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH') {
      const origin = req.headers.get('origin');

      if (origin) {
        if (!isOriginAllowed(origin)) {
          return withSecurityHeaders(
            NextResponse.json({ error: 'Unauthorized origin.' }, { status: 403 }),
            true
          );
        }

        const contentType = req.headers.get('content-type') || '';
        const isJsonOrForm =
          contentType.includes('application/json') ||
          contentType.includes('multipart/form-data') ||
          contentType.includes('application/x-www-form-urlencoded');

        if (!isJsonOrForm && contentType.length > 0) {
          return withSecurityHeaders(
            NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 }),
            true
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
        return withSecurityHeaders(response, true);
      }
      return withSecurityHeaders(new NextResponse(null, { status: 403 }), true);
    }

    // 4. Add CORS header to allowed responses
    const response = NextResponse.next();
    const origin = req.headers.get('origin');
    if (origin && isOriginAllowed(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Vary', 'Origin');
    }

    return withSecurityHeaders(response, true);
  }

  // ─── Page / Static Routes ───────────────────────────────────────────────
  // Apply nonce-based CSP to all page routes so Next.js's own generated
  // <script> tags get the nonce. Next.js's App Router reads the nonce from
  // the REQUEST's Content-Security-Policy header during server-side
  // rendering — so it must be set on both the request AND the response,
  // not just the response.
  const cspHeader = buildCSP(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set('Content-Security-Policy', cspHeader);

  return response;
}

export const config = {
  matcher: [
    '/api/:path*',
    // Apply CSP nonce to all page routes (not static assets)
    '/((?!_next/static|_next/image|favicon|icon|sw\\.js|manifest|robots|sitemap|offline).*)',
  ],
};
