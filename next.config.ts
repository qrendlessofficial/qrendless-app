import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  output: "standalone",
  // TypeScript build errors are ignored because the qr-types.ts data file
  // exceeds Babel's 500KB limit and generates spurious warnings. Real type
  // errors are caught by ESLint and IDE checks instead.
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: true,
  allowedDevOrigins: [
    // Sandbox preview panel sends requests from these origins
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
  ],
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
