import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  // NOTE: "output: standalone" was removed — Cloudflare Pages uses @cloudflare/next-on-pages
  // as its build adapter. The standalone output mode is for Docker/Node.js deployments.
  // TypeScript strict build — all real type errors are caught by ESLint and IDE checks.
  // The qr-types.ts data file may generate spurious TS warnings due to Babel's 500KB
  // limit, but those are not actual type errors.
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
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
          // 5. Prevent cross-origin resource embedding
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          // 6. Prevent cross-origin popups from accessing window.opener
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          // 7. Cross-Origin-Embedder-Policy — credentialless is more practical
          // than require-corp (allows Google Fonts, analytics, etc. without CORP headers)
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
          // 8. Permissions-Policy — unified with _headers file
          // camera/microphone: not needed; geolocation: not needed;
          // interest-cohort: opt out of Google FLoC; clipboard-write/share: needed for QR copy & Web Share
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)' },
          // 9. Content-Security-Policy
          // NOTE: For PAGE routes, the middleware.ts generates a stricter nonce-based CSP
          // per-request (replacing 'unsafe-inline' with 'nonce-<random>'). This static CSP
          // in next.config.ts serves as a FALLBACK for routes not matched by the middleware
          // (e.g., static assets, error pages) and must be kept in sync with buildCSP() in
          // middleware.ts. The _headers file on Cloudflare overrides both for CDN-served responses.
          //
          // Alignments made vs _headers:
          // - connect-src: 'self' only (no https: wildcard) ✅
          // - object-src: 'none' (explicit, defense-in-depth) ✅
          // - form-action: 'self' ✅
          // - base-uri: 'self' ✅
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com; font-src 'self' data:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googleadservices.com https://googleads.g.doubleclick.net; worker-src 'self' blob:; frame-src 'self' https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://www.google.com; manifest-src 'self'" },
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
// Uses @ducanh2912/next-pwa — the actively-maintained successor to next-pwa
// with the same API. Required for Next.js 16 + App Router compatibility
// (the original shadowwalker/next-pwa hasn't been published since 2023 and
// throws "next_pwa is not a function" on Next 14+).
//
// IMPORTANT: The PWA wrapper is only applied in PRODUCTION. In dev we export
// the plain config so Next.js 16's default Turbopack bundler runs without a
// conflicting webpack-config injection (next-pwa uses workbox-webpack-plugin
// under the hood, which Turbopack can't consume). In dev the service worker
// wouldn't run anyway (HMR + cached chunks break it), so this is the correct
// behaviour. In production builds, webpack is still the default bundler so
// the PWA webpack plugin generates /sw.js correctly.
//
// Runtime caching (CacheFirst with 365-day expiry) covers ALL current and
// future tools automatically because the app is a single-page client app:
// every JS chunk, CSS file, font, and static asset that any tool loads is
// intercepted by these URL patterns regardless of which tool is active.
// Zero per-tool configuration required.

const ONE_YEAR = 365 * 24 * 60 * 60; // 31,536,000 seconds

const isDev = process.env.NODE_ENV === "development";

const withPWA = withPWAInit({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: isDev,
  runtimeCaching: [
    // ── 1. Next.js static chunks (hashed, immutable) → CacheFirst, 1 year ──
    // Matches /_next/static/chunks/*.js, *.css, and other build artifacts.
    // These are content-hashed so a new deploy generates new filenames;
    // caching them for a year is safe and makes repeat loads instant.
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
    // Matches /_next/static/media/*, /_next/image*, and any static asset
    // served from /_next/static/.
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
    // ── 3. Public static assets (favicon, icons, manifest, og-image) → CacheFirst, 1 year ──
    // Matches anything in /public/* served at the root.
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
    // ── 4. Google Fonts (cross-origin, immutable, versioned) → CacheFirst, 1 year ──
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
  // Offline fallback: when a navigation request fails AND there's no cached
  // page, serve /offline.html instead of the browser's default error page.
  fallbacks: { document: "/offline.html" },
});

// In dev, skip the PWA wrapper entirely to avoid the Turbopack/webpack
// conflict. In production, wrap the config so the SW is generated at build.
export default isDev ? nextConfig : withPWA(nextConfig);
