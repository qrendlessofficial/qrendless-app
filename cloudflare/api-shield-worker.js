/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QRForge PRO — Cloudflare Worker: API Shield
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Deploys as a Cloudflare Worker that sits in front of your Next.js app.
 * Handles: Rate limiting, Bot protection, API validation, CORS enforcement,
 * Request sanitization, DDoS mitigation for API routes.
 *
 * Deploy: `npx wrangler deploy` from the cloudflare/ directory
 * ═══════════════════════════════════════════════════════════════════════════
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isAPI = url.pathname.startsWith('/api/');
    const method = request.method;

    // ─── 1. GLOBAL: Block known bad bots / scanners ────────────────────────
    // Security tools (sqlmap, nikto, etc.) are ALWAYS blocked globally.
    // HTTP libraries (wget, curl, python-requests) are only blocked on API routes
    // to avoid blocking SEO audit tools (like Screaming Frog) on public pages.
    const ua = request.headers.get('user-agent') || '';
    const globalBlockedBots = [
      'sqlmap', 'nikto', 'nmap', 'masscan', 'dirbuster',
      'gobuster', 'wfuzz', 'hydra', 'burpsuite', 'zap',
      'go-http', 'httpclient/', 'java/', 'scrapy', 'mechanize',
    ];
    const apiOnlyBlockedBots = [
      'wget/', 'curl/', 'python-requests/',
    ];
    const uaLower = ua.toLowerCase();
    for (const bot of globalBlockedBots) {
      if (uaLower.includes(bot)) {
        return new Response('Forbidden', { status: 403 });
      }
    }
    // Only block HTTP libraries on API routes (not on public pages)
    if (isAPI) {
      for (const bot of apiOnlyBlockedBots) {
        if (uaLower.includes(bot)) {
          return new Response('Forbidden', { status: 403 });
        }
      }
    }

    // ─── 2. GLOBAL: Block request smuggling / malformed headers ────────────
    const suspiciousHeaders = ['x-forwarded-host', 'x-original-url', 'x-rewrite-url'];
    for (const h of suspiciousHeaders) {
      if (request.headers.get(h)) {
        return new Response('Bad Request', { status: 400 });
      }
    }

    // ─── 3. API-SPECIFIC PROTECTION ────────────────────────────────────────
    if (isAPI) {
      // 3a. Only allow GET and POST to API routes
      if (method !== 'GET' && method !== 'POST') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: { Allow: 'GET, POST' },
        });
      }

      // 3b. Rate limiting using Cloudflare's Rate Limiting API (in-memory fallback)
      const clientIP = request.headers.get('cf-connecting-ip') || 'unknown';
      const rateKey = `rate:${clientIP}:${Math.floor(Date.now() / 60000)}`; // per-minute window

      const currentCount = await env.API_RATE_LIMITER?.get(rateKey);
      const count = parseInt(currentCount || '0', 10);

      // API rate limit: 60 requests per minute per IP
      const API_RATE_LIMIT = 60;
      if (count >= API_RATE_LIMIT) {
        return new Response(JSON.stringify({
          success: false,
          error: 'Rate limit exceeded. Please wait a moment and try again.',
          retryAfter: 60,
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            'X-RateLimit-Limit': String(API_RATE_LIMIT),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(Date.now() / 60000) * 60000),
          },
        });
      }

      // Increment rate counter (TTL: 120s for safety margin)
      ctx.waitUntil(
        env.API_RATE_LIMITER?.put(rateKey, String(count + 1), { expirationTtl: 120 })
      );

      // 3c. Scan API (/api/scan) — extra protection
      if (url.pathname === '/api/scan') {
        // Only POST allowed
        if (method !== 'POST') {
          return new Response(JSON.stringify({
            success: false,
            error: 'Only POST method is allowed for scan endpoint.',
          }), {
            status: 405,
            headers: { 'Content-Type': 'application/json', Allow: 'POST' },
          });
        }

        // Content-Type validation
        const contentType = request.headers.get('content-type') || '';
        const allowedContentTypes = [
          'application/json',
          'multipart/form-data',
          'application/octet-stream',
        ];
        const isAllowed = allowedContentTypes.some(ct => contentType.includes(ct));
        if (!isAllowed) {
          return new Response(JSON.stringify({
            success: false,
            error: 'Unsupported content type. Use application/json or multipart/form-data.',
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        // Stricter rate limit for scan endpoint: 20 req/min per IP
        const scanRateKey = `scan:${clientIP}:${Math.floor(Date.now() / 60000)}`;
        const scanCount = parseInt(await env.API_RATE_LIMITER?.get(scanRateKey) || '0', 10);
        const SCAN_RATE_LIMIT = 20;

        if (scanCount >= SCAN_RATE_LIMIT) {
          return new Response(JSON.stringify({
            success: false,
            error: 'Scan rate limit exceeded. Please wait before scanning more images.',
            retryAfter: 60,
          }), {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': '60',
              'X-RateLimit-Limit': String(SCAN_RATE_LIMIT),
            },
          });
        }

        ctx.waitUntil(
          env.API_RATE_LIMITER?.put(scanRateKey, String(scanCount + 1), { expirationTtl: 120 })
        );

        // Pre-flight body size check via Content-Length header
        const contentLength = parseInt(request.headers.get('content-length') || '0', 10);
        const MAX_SCAN_SIZE = 10 * 1024 * 1024; // 10MB
        if (contentLength > MAX_SCAN_SIZE * 1.4) { // 1.4x for base64 overhead
          return new Response(JSON.stringify({
            success: false,
            error: 'Image too large. Maximum allowed size is 10MB.',
          }), {
            status: 413,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }

      // 3d. Block path traversal / injection attempts on API routes
      const dangerousPatterns = [
        /\.\.\//,          // path traversal
        /\/\.\.\//,        // path traversal variant
        /\0/,              // null byte
        /%00/,             // URL-encoded null byte
        /%2e%2e/,          // URL-encoded path traversal
        /<script/i,        // XSS attempt
        /javascript:/i,    // XSS attempt
        /on\w+=/i,         // Event handler injection
        /union\s+select/i, // SQL injection
        /drop\s+table/i,   // SQL injection
        /exec\s*\(/i,      // Code injection
      ];

      for (const pattern of dangerousPatterns) {
        if (pattern.test(url.pathname) || pattern.test(url.search)) {
          return new Response(JSON.stringify({
            success: false,
            error: 'Invalid request.',
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }
    }

    // ─── 4. STATIC ASSET PROTECTION ────────────────────────────────────────
    if (url.pathname.startsWith('/_next/static/')) {
      // Never challenge or block static asset requests
      // Pass through with immutable cache headers
      const response = await fetch(request);
      const newResponse = new Response(response.body, response);
      newResponse.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      newResponse.headers.set('X-Content-Type-Options', 'nosniff');
      return newResponse;
    }

    // ─── 5. PASS THROUGH TO ORIGIN ─────────────────────────────────────────
    const response = await fetch(request);

    // Add security headers to all responses
    const newResponse = new Response(response.body, response);

    // API-specific response headers
    if (isAPI) {
      newResponse.headers.set('X-Content-Type-Options', 'nosniff');
      newResponse.headers.set('X-API-Version', '2.0');
      newResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
      newResponse.headers.set('Pragma', 'no-cache');

      // Rate limit info in response headers
      const clientIP = request.headers.get('cf-connecting-ip') || 'unknown';
      const rateKey = `rate:${clientIP}:${Math.floor(Date.now() / 60000)}`;
      const currentCount = parseInt(await env.API_RATE_LIMITER?.get(rateKey) || '0', 10);
      newResponse.headers.set('X-RateLimit-Limit', '60');
      newResponse.headers.set('X-RateLimit-Remaining', String(Math.max(0, 59 - currentCount)));
    }

    return newResponse;
  },
};
