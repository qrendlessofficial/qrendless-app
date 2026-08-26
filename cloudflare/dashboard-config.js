/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QREndless — Cloudflare Dashboard Configuration
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * This file contains ALL Cloudflare Dashboard configurations you need.
 * Apply these manually in the Cloudflare Dashboard or via API.
 *
 * Replace <YOUR_ZONE_ID> with your Cloudflare Zone ID
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════
// 1. PAGE RULES — Configure in Dashboard: Rules → Page Rules
// ═══════════════════════════════════════════════════════════════════════════
//
// Rule 1: Bypass cache on API routes (HIGHEST PRIORITY — put first)
// ──────────────────────────────────────────────────────────────
//   URL:          qrendless.pro/api/*
//   Settings:
//     - Cache Level: Bypass
//     - Disable Performance
//     - Disable Security (our Worker handles API security)
//     - Browser Cache TTL: Respect Existing Headers
//
// Rule 2: Never challenge static assets
// ──────────────────────────────────────
//   URL:          qrendless.pro/_next/static/*
//   Settings:
//     - Cache Level: Cache Everything
//     - Edge Cache TTL: 1 month
//     - Browser Cache TTL: 1 year
//     - Security Level: Essentially Off (don't challenge static assets)
//
// Rule 3: Service Worker — no cache
// ─────────────────────────────────
//   URL:          qrendless.pro/sw.js
//   Settings:
//     - Cache Level: Bypass
//
// Rule 4: Homepage and pages — standard caching
// ─────────────────────────────────────────────
//   URL:          qrendless.pro/*
//   Settings:
//     - Cache Level: Standard
//     - Browser Cache TTL: 4 hours
//     - Security Level: Medium

// ═══════════════════════════════════════════════════════════════════════════
// 2. WAF RULES — Configure in Dashboard: Security → WAF → Custom Rules
// ═══════════════════════════════════════════════════════════════════════════
//
// WAF Rule 1: Block SQL Injection on API routes
// ───────────────────────────────────────────────
//   Name:   "Block SQL Injection - API"
//   Action: Block
//   Expression:
//     (http.request.uri.path contains "/api/") and
//     (
//       any(http.request.body.raw contains "union select") or
//       any(http.request.body.raw contains "drop table") or
//       any(http.request.body.raw contains "insert into") or
//       any(http.request.body.raw contains "delete from") or
//       any(http.request.body.raw contains "update ") or
//       any(http.request.uri.query contains "union") or
//       any(http.request.uri.query contains "select") or
//       any(http.request.uri.query contains "drop")
//     )
//
// WAF Rule 2: Block XSS attempts on API routes
// ─────────────────────────────────────────────
//   Name:   "Block XSS - API"
//   Action: Block
//   Expression:
//     (http.request.uri.path contains "/api/") and
//     (
//       any(http.request.body.raw contains "<script") or
//       any(http.request.body.raw contains "javascript:") or
//       any(http.request.body.raw contains "onerror=") or
//       any(http.request.body.raw contains "onload=") or
//       any(http.request.body.raw contains "onmouseover=")
//     )
//
// WAF Rule 3: Block path traversal
// ────────────────────────────────
//   Name:   "Block Path Traversal"
//   Action: Block
//   Expression:
//     (
//       http.request.uri.path contains "../" or
//       http.request.uri.path contains "..%2f" or
//       http.request.uri.path contains "..%5c" or
//       http.request.uri.path contains "%00" or
//       http.request.uri.path contains "..;/"
//     )
//
// WAF Rule 4: Allow _next/static unchallenged
// ────────────────────────────────────────────
//   Name:   "Allow Static Assets"
//   Action: Skip
//   Skip all remaining custom rules
//   Expression:
//     starts_with(http.request.uri.path, "/_next/static/")
//
// WAF Rule 5: Rate limit scan API
// ───────────────────────────────
//   Name:   "Rate Limit Scan API"
//   Action: Block
//   Expression:
//     (http.request.uri.path eq "/api/scan") and
//     (http.request.method eq "POST")
//   Rate Limit: 20 requests per 1 minute per IP

// ═══════════════════════════════════════════════════════════════════════════
// 3. RATE LIMITING — Dashboard: Security → WAF → Rate Limiting Rules
// ═══════════════════════════════════════════════════════════════════════════
//
// Rate Limit 1: Global API Protection
// ────────────────────────────────────
//   Name:          "API Global Rate Limit"
//   URL:           qrendless.pro/api/*
//   Method:        GET, POST
//   Requests:      60
//   Period:        1 minute
//   Action:        Block for 60 seconds
//   Response:      429 Too Many Requests
//
// Rate Limit 2: Scan API Protection (stricter)
// ─────────────────────────────────────────────
//   Name:          "Scan API Rate Limit"
//   URL:           qrendless.pro/api/scan
//   Method:        POST
//   Requests:      20
//   Period:        1 minute
//   Action:        Block for 120 seconds
//   Response:      429 Too Many Requests
//
// Rate Limit 3: Global Site Protection
// ─────────────────────────────────────
//   Name:          "Global Site Rate Limit"
//   URL:           qrendless.pro/*
//   Requests:      600
//   Period:        1 minute
//   Action:        Challenge for 60 seconds
//
//   NOTE: Raised from 200 → 600 req/min so Googlebot (5-10 req/sec ≈ 300-600/min)
//   can crawl all pages without triggering a 403 Captcha challenge. Googlebot
//   cannot solve JS challenges, so any challenge = those pages never get indexed.

// ═══════════════════════════════════════════════════════════════════════════
// 4. CACHE RULES — Dashboard: Caching → Cache Rules
// ═══════════════════════════════════════════════════════════════════════════
//
// Cache Rule 1: Static assets — Cache Everything
// ───────────────────────────────────────────────
//   Name:   "Cache Static Assets"
//   Expression:
//     (starts_with(http.request.uri.path, "/_next/static/"))
//   Cache:
//     - Eligible for cache: Yes
//     - Edge TTL: 1 month
//     - Browser TTL: 1 year
//
// Cache Rule 2: API routes — No Cache
// ────────────────────────────────────
//   Name:   "No Cache API"
//   Expression:
//     (starts_with(http.request.uri.path, "/api/"))
//   Cache:
//     - Eligible for cache: No
//     - Edge TTL: Bypass cache
//
// Cache Rule 3: Images — Short Cache
// ──────────────────────────────────
//   Name:   "Cache Images"
//   Expression:
//     (http.request.uri.path.extension in {"png" "jpg" "jpeg" "webp" "svg" "avif"})
//   Cache:
//     - Eligible for cache: Yes
//     - Edge TTL: 1 day
//     - Browser TTL: 1 day

// ═══════════════════════════════════════════════════════════════════════════
// 5. BOT MANAGEMENT — Dashboard: Security → Bots
// ═══════════════════════════════════════════════════════════════════════════
//
// Bot Fight Mode: ON
// Super Bot Fight Mode:
//   - Definitely Automated: Block
//   - Verified Bots: Allow (Google, Bing crawlers)
//   - Likely Automated: Managed Challenge (NOT JS Challenge)
//
//   NOTE: "Likely Automated" was changed from "Challenge" (JS Challenge) to
//   "Managed Challenge". Google's secondary crawlers (Google-InspectionTool,
//   Googlebot-Image, AdsBot-Google) are sometimes classified as "Likely
//   Automated" by Cloudflare. A JS Challenge blocks them because they can't
//   execute JavaScript. Managed Challenge uses a lightweight check that
//   legitimate crawlers can pass.
//
// IMPORTANT: Add _next/static/* to the "Allow" list so JS bundles
// are never challenged by Bot Management.

// ═══════════════════════════════════════════════════════════════════════════
// 6. SSL/TLS — Dashboard: SSL/TLS
// ═══════════════════════════════════════════════════════════════════════════
//
// SSL Mode: Full (Strict)
// Always Use HTTPS: ON
// Automatic HTTPS Rewrites: ON
// Minimum TLS Version: 1.2
// Opportunistic Encryption: ON

// ═══════════════════════════════════════════════════════════════════════════
// 7. SPEED — Dashboard: Speed → Optimization
// ═══════════════════════════════════════════════════════════════════════════
//
// Auto Minify: JavaScript ON, CSS ON, HTML OFF (Next.js already minifies HTML)
// Brotli: ON
// Early Hints: ON (preloads critical resources)
// Rocket Loader: OFF (can break Next.js hydration)
// Mirage: ON (adaptive image loading)
// Polish: Lossy (optimizes images on-the-fly)

// ═══════════════════════════════════════════════════════════════════════════
// 8. CLOUDFLARE API — Quick Deploy Script
// ═══════════════════════════════════════════════════════════════════════════
//
// Run this from your terminal to configure Cloudflare via API.
// Requires: Cloudflare API Token with Zone:Edit permissions.

const CLOUDFLARE_API = 'https://api.cloudflare.com/client/v4';
const ZONE_ID = '<YOUR_ZONE_ID>';
const API_TOKEN = '<YOUR_API_TOKEN>';

// Helper: Make Cloudflare API request
async function cfApi(method, path, body = null) {
  const opts = {
    method,
    headers: {
      'Authorization': `Bearer ${API_TOKEN}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${CLOUDFLARE_API}${path}`, opts);
  return res.json();
}

// ─── Create Page Rules ────────────────────────────────────────────────────
async function createPageRules() {
  // Rule 1: Bypass cache on API
  await cfApi('POST', `/zones/${ZONE_ID}/pagerules`, {
    targets: [
      { target: 'url', constraint: { operator: 'matches', value: `*qrendless.pro/api/*` } }
    ],
    actions: [
      { id: 'cache_level', value: 'bypass' },
      { id: 'browser_cache_ttl', value: 0 },
    ],
    priority: 1,
    status: 'active',
  });

  // Rule 2: Cache static assets aggressively
  await cfApi('POST', `/zones/${ZONE_ID}/pagerules`, {
    targets: [
      { target: 'url', constraint: { operator: 'matches', value: `*qrendless.pro/_next/static/*` } }
    ],
    actions: [
      { id: 'cache_level', value: 'cache_everything' },
      { id: 'edge_cache_ttl', value: 2592000 },  // 30 days
      { id: 'browser_cache_ttl', value: 31536000 }, // 1 year
    ],
    priority: 2,
    status: 'active',
  });

  console.log('Page rules created successfully!');
}

// ─── Create WAF Rules ─────────────────────────────────────────────────────
async function createWAFRules() {
  // Block path traversal
  await cfApi('POST', `/zones/${ZONE_ID}/firewall/rules`, {
    filter: {
      expression: '(http.request.uri.path contains "../" or http.request.uri.path contains "..%2f" or http.request.uri.path contains "%00")',
      paused: false,
    },
    action: 'block',
    description: 'Block Path Traversal Attempts',
  });

  // Allow _next/static unchallenged
  await cfApi('POST', `/zones/${ZONE_ID}/firewall/rules`, {
    filter: {
      expression: 'starts_with(http.request.uri.path, "/_next/static/")',
      paused: false,
    },
    action: 'skip',
    products: ['waf'],
    description: 'Allow Static Assets - Skip WAF',
  });

  console.log('WAF rules created successfully!');
}

// ─── Create Cache Rules ───────────────────────────────────────────────────
async function createCacheRules() {
  // Static assets - cache everything
  await cfApi('POST', `/zones/${ZONE_ID}/cache/rules`, {
    expression: 'starts_with(http.request.uri.path, "/_next/static/")',
    action: 'set_cache_settings',
    cache_settings: {
      edge_ttl: { mode: 'override', value: 2592000 },
      browser_ttl: { mode: 'override', value: 31536000 },
      cache: true,
    },
    description: 'Cache Static Assets - 30 days edge, 1 year browser',
  });

  // API routes - bypass cache
  await cfApi('POST', `/zones/${ZONE_ID}/cache/rules`, {
    expression: 'starts_with(http.request.uri.path, "/api/")',
    action: 'set_cache_settings',
    cache_settings: {
      edge_ttl: { mode: 'override', value: 0 },
      browser_ttl: { mode: 'override', value: 0 },
      cache: false,
    },
    description: 'Bypass Cache - API Routes',
  });

  console.log('Cache rules created successfully!');
}

// ─── Run All ──────────────────────────────────────────────────────────────
async function main() {
  console.log('Configuring QREndless Cloudflare protection...');
  await createPageRules();
  await createWAFRules();
  await createCacheRules();
  console.log('All Cloudflare configurations applied!');
}

main().catch(console.error);
