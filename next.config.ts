import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  // ── Output Mode ────────────────────────────────────────────────────────────
  // No output setting — @cloudflare/next-on-pages (Pages adapter) handles
  // output format internally. The "standalone" mode was required by the old
  // @opennextjs/cloudflare Workers adapter but is incompatible with Pages.
  // ── TypeScript Build Checking ──────────────────────────────────────────────
  // ignoreBuildErrors removed — all TypeScript errors are now fixed properly.
  // The 3 ultra-strict tsconfig settings (noPropertyAccessFromIndexSignature,
  // noUncheckedIndexedAccess, exactOptionalPropertyTypes) remain OFF since
  // they are low-value style rules that accounted for 92% of the original
  // ~5,900 errors. Core strict checks (strict:true, noImplicitAny, etc.) remain ON.
  // ─── Bundler Selection ────────────────────────────────────────────────────
  // Next.js 16 defaults to Turbopack for BOTH dev and production builds.
  // However, our PWA plugin (@ducanh2912/next-pwa) injects webpack configuration
  // (workbox-webpack-plugin) which Turbopack cannot consume.
  // Solution: Turbopack is used in dev (fast HMR, no PWA wrapper applied).
  // Production builds use --webpack flag explicitly (see build script in package.json).
  // This empty turbopack config suppresses the "webpack config with no turbopack config"
  // warning that would otherwise appear during dev.
  turbopack: {},

  // ─── Server External Packages ──────────────────────────────────────────────
  // Prevents webpack from bundling these packages into the server/edge chunks.
  // CRITICAL for Cloudflare Pages: @prisma/client references `document` internally
  // (Node.js PrismaClient), which causes "ReferenceError: document is not defined"
  // in edge runtime. By externalizing it, webpack won't include it in the bundle.
  // Edge runtime uses @prisma/client/edge + PrismaD1 adapter instead.
  serverExternalPackages: ['@prisma/client'],

  // ─── Webpack Configuration ──────────────────────────────────────────────
  // Fix for Cloudflare Pages edge runtime: webpack's runtime bootstrap code
  // references `document.baseURI` to determine the public path. In edge runtime,
  // `document` doesn't exist, causing "ReferenceError: document is not defined".
  // Setting a static publicPath prevents webpack from using `document.baseURI`.
  webpack: (config, { nextRuntime }) => {
    if (nextRuntime === 'edge') {
      config.output = config.output || {};
      config.output.publicPath = '/_next/';
    }
    return config;
  },
  allowedDevOrigins: [
    // Sandbox preview panel sends requests from these origins
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
  ],

  // ─── Image Optimization ───────────────────────────────────────────────────
  // Ensures Next.js Image component delivers AVIF (best compression) with
  // WebP fallback. minimumCacheTTL of 1 year aligns with PWA runtime caching.
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
  },

  // ─── Security Headers ────────────────────────────────────────────────────
  // Applied to ALL routes globally. These are defense-in-depth alongside
  // the Cloudflare _headers and the in-app middleware.ts.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // 1. Prevent Clickjacking — SAMEORIGIN allows Google Ads iframes for conversion tracking
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          // 2. Prevent MIME-sniffing — browser must respect declared content-type
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // 3. Referrer policy — only send origin on cross-origin requests
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // 4. Force HTTPS — 1-year max-age with subdomains and preload
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          // 5. Cross-Origin-Resource-Policy — REMOVED from next.config.ts
          // Now set by middleware.ts ONLY (single source of truth)
          // Removing from here avoids duplicate header conflict with middleware
          // on Cloudflare Pages (both _headers AND middleware set headers →
          // duplicate headers can cause CORS/CORP failures).
          // 6. Prevent cross-origin popups from accessing window.opener
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          // 7. Cross-Origin-Embedder-Policy — REMOVED
          // 'credentialless' blocks loading cross-origin resources (Google Analytics,
          // Google Ads) on Cloudflare Pages. These services don't set CORP headers.
          // COEP is mainly for SharedArrayBuffer which this app doesn't use.
          // 8. Permissions-Policy — unified with _headers file
          // camera=(self): QR scanner needs getUserMedia; microphone: not needed; geolocation: not needed;
          // interest-cohort: opt out of Google FLoC; clipboard-write/share: needed for QR copy & Web Share
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)' },
          // 9. Content-Security-Policy — REMOVED from next.config.ts
          // CSP is now set by a SINGLE source per route type:
          //   • Page routes: middleware.ts (unsafe-inline, per-request) — covers /, tool pages, blog
          //   • API routes:  middleware.ts (rate limit + CORS + security headers)
          //   • Static routes on Cloudflare Pages: public/_headers (CDN-level fallback)
          // Keeping CSP here caused duplicate headers on page routes (both middleware.ts
          // AND next.config.ts set CSP → browsers enforce intersection, which while
          // functionally safe, is architecturally wrong and a sync liability across 3 files).
          // Removal eliminates the duplication; middleware.ts is the single source of truth
          // for all dynamic routes, _headers for CDN-served static assets.
        ],
      },
      // API-specific: no caching, no indexing
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, proxy-revalidate' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

// ─── PWA Configuration ───────────────────────────────────────────────────────
//
// Uses @ducanh2912/next-pwa v10 — the actively-maintained successor to the
// original shadowwalker/next-pwa. Required for Next.js 16 + App Router.
//
// API structure (v10 changed from earlier versions):
//   • Top-level PluginOptions: dest, register, disable, fallbacks, workboxOptions
//   • workboxOptions (GenerateSWOptions): skipWaiting, clientsClaim, runtimeCaching
//     — these MUST be nested inside workboxOptions, not at the top level
//
// IMPORTANT: The PWA wrapper is only applied in PRODUCTION. In dev we export
// the plain config so Turbopack runs without a conflicting webpack-config
// injection (next-pwa uses workbox-webpack-plugin, which Turbopack can't consume).
//
// CRITICAL: Next.js 16 defaults to Turbopack for ALL builds. Production builds
// MUST use --webpack flag. The build script already includes this:
//   "build": "next build --webpack"
//
// Runtime caching (CacheFirst with 365-day expiry) covers ALL current and
// future tools automatically because the app is a single-page client app:
// every JS chunk, CSS file, font, and static asset that any tool loads is
// intercepted by these URL patterns regardless of which tool is active.

const ONE_YEAR = 365 * 24 * 60 * 60; // 31,536,000 seconds

const isDev = process.env.NODE_ENV === "development";

const withPWA = withPWAInit({
  dest: "public",
  register: true,
  disable: isDev,
  // Offline fallback: when a navigation request fails AND there's no cached
  // page, serve /offline.html instead of the browser's default error page.
  fallbacks: { document: "/offline.html" },
  // workboxOptions contains all GenerateSW-specific configuration.
  // In @ducanh2912/next-pwa v10, these MUST be nested here — not at top level.
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
    // Runtime caching (CacheFirst with 365-day expiry) covers ALL current and
    // future tools automatically — the app is single-page, every JS chunk, CSS
    // file, font, and static asset is intercepted by these patterns.
    runtimeCaching: [
      // ── 1. Next.js static chunks (hashed, immutable) → CacheFirst, 1 year ──
      {
        urlPattern: /\/_next\/static\/.+\.(?:js|css|woff2?|ttf|eot)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "next-static-chunks",
          expiration: {
            maxEntries: 200,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 2. Next.js image/static assets → CacheFirst, 1 year ──
      {
        urlPattern: /\/_next\/static\/.+\.(?:png|jpg|jpeg|gif|webp|svg|ico|avif)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "next-static-images",
          expiration: {
            maxEntries: 150,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 3. Public static assets → CacheFirst, 1 year ──
      {
        urlPattern: /\.(?:png|jpg|jpeg|gif|webp|svg|ico|avif|woff2?|ttf|eot|css|js)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "static-assets",
          expiration: {
            maxEntries: 150,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 4. Google Fonts → CacheFirst, 1 year ──
      {
        urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
        handler: "CacheFirst",
        options: {
          cacheName: "google-fonts",
          expiration: {
            maxEntries: 60,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
    ],
  },
});

// In dev, skip the PWA wrapper entirely to avoid the Turbopack/webpack
// conflict. In production, wrap the config so the SW is generated at build.
export default isDev ? nextConfig : withPWA(nextConfig);
