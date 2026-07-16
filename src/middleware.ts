/**
 * QREndless — Security Middleware
 * ─────────────────────────────────────────────────────────────────────────────
 * In-app fallback for rate limiting, CORS enforcement, and CSRF protection.
 *
 * This middleware runs on EVERY API request and provides defense-in-depth
 * even when the Cloudflare Worker shield is not deployed.
 *
 * Features:
 * 1. Per-IP rate limiting (sliding window, in-memory)
 * 2. Strict CORS origin enforcement (hostname match, NOT substring)
 * 3. CSRF protection (POST/PUT/DELETE require same-origin or no Origin)
 * 4. Security response headers on API routes
 * 5. Periodic cleanup of stale rate-limit records
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// ─── Rate Limiting ──────────────────────────────────────────────────────────
interface RateRecord {
  count: number;
  windowStart: number;
}

const rateLimitMap = new Map<string, RateRecord>();

// Per-route rate limit configuration (requests per minute per IP)
const RATE_LIMITS: Record<string, { windowMs: number; maxRequests: number }> = {
  '/api/scan': { windowMs: 60_000, maxRequests: 15 }, // CPU-intensive: 15/min
  '/api/qr/share': { windowMs: 60_000, maxRequests: 10 }, // DB writes: 10/min
  default: { windowMs: 60_000, maxRequests: 30 }, // General API: 30/min
};

function getRateLimitConfig(pathname: string) {
  // Match most specific route first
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
    // New window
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
const STALE_THRESHOLD = 10 * 60_000; // 10 minutes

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
//
// IMPORTANT: Uses strict hostname matching — NOT substring matching.
// `evilqrendless.app` will NOT match `qrendless.app`.
// Only exact hostname matches or direct subdomains are allowed.

// Canonical list of allowed domains — kept in ONE place for consistency
// across middleware, _headers, and any other CORS configuration.
const ALLOWED_DOMAINS = [
  // Production domains
  'qrendless.app',
  'qrendless.com',
  'qrforge.pro',
  // Sandbox preview panel (current session + pattern for future sessions)
  'space-z.ai',
  // Dev mode (localhost variants)
];

const ALLOWED_LOCALHOSTS = [
  'localhost',
  '127.0.0.1',
];

function isOriginAllowed(origin: string): boolean {
  // In development, allow all origins for easier testing
  if (process.env.NODE_ENV === 'development') return true;

  try {
    const { hostname } = new URL(origin);

    // Check strict domain match or direct subdomain
    // e.g., "qrendless.app" ✅, "www.qrendless.app" ✅, "evilqrendless.app" ❌
    const isDomainAllowed = ALLOWED_DOMAINS.some((domain) =>
      hostname === domain || hostname.endsWith(`.${domain}`)
    );
    if (isDomainAllowed) return true;

    // Check localhost (any port)
    const isLocalhost = ALLOWED_LOCALHOSTS.some((lh) =>
      hostname === lh
    );
    if (isLocalhost) return true;

    return false;
  } catch {
    // Malformed origin URL — reject
    return false;
  }
}

// ─── Security Headers ───────────────────────────────────────────────────────

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  // Prevent caching of API responses
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  return response;
}

// ─── Main Middleware ─────────────────────────────────────────────────────────

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only process API routes
  if (!pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // Periodic cleanup
  cleanupStaleRecords();

  // 1. Rate Limiting
  const ip = req.ip || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  const rateCheck = checkRateLimit(ip, pathname);

  if (!rateCheck.allowed) {
    const response = NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
    response.headers.set('Retry-After', String(rateCheck.retryAfter || 60));
    return withSecurityHeaders(response);
  }

  // 2. CORS & CSRF for state-mutating methods
  const method = req.method.toUpperCase();
  if (method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH') {
    const origin = req.headers.get('origin');

    if (origin) {
      // CORS: Strict hostname comparison — reject disallowed origins
      if (!isOriginAllowed(origin)) {
        return withSecurityHeaders(
          NextResponse.json({ error: 'Unauthorized origin.' }, { status: 403 })
        );
      }

      // CSRF: For same-site cookies, the Origin header is the primary
      // defense. We already verified the origin above.
      // Additional: Block cross-origin POST without proper content-type
      const contentType = req.headers.get('content-type') || '';
      const isJsonOrForm =
        contentType.includes('application/json') ||
        contentType.includes('multipart/form-data') ||
        contentType.includes('application/x-www-form-urlencoded');

      // Allow requests without content-type for simple cases (they'll be
      // rejected by the route handler anyway), but block obviously wrong
      // content-types from cross-origin requests
      if (!isJsonOrForm && contentType.length > 0) {
        return withSecurityHeaders(
          NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 })
        );
      }
    }
    // POST requests WITHOUT an Origin header are allowed (curl, Postman,
    // server-to-server). This is standard — browsers always send Origin
    // on cross-origin requests.
  }

  // 3. Preflight (OPTIONS) handling
  if (method === 'OPTIONS') {
    const origin = req.headers.get('origin');
    if (origin && isOriginAllowed(origin)) {
      const response = new NextResponse(null, { status: 204 });
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Max-Age', '86400'); // 24h preflight cache
      return withSecurityHeaders(response);
    }
    return withSecurityHeaders(new NextResponse(null, { status: 403 }));
  }

  // 4. Add CORS header to allowed responses
  const response = NextResponse.next();
  const origin = req.headers.get('origin');
  if (origin && isOriginAllowed(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Vary', 'Origin');
  }

  return withSecurityHeaders(response);
}

export const config = {
  matcher: ['/api/:path*'],
};
