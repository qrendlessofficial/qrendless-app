import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const isDev = process.env.NODE_ENV === "development";

const ONE_YEAR = 365 * 24 * 60 * 60; // 31,536,000 seconds

const nextConfig: NextConfig = {
  // ── Output Mode ────────────────────────────────────────────────────────────
  // Static export — generates pure HTML/CSS/JS files in the `out/` directory.
  // Perfect for Cloudflare Pages free plan (no Workers needed, no API tokens,
  // no environment variables). All QR code tools run 100% in the browser.
  //
  // In DEVELOPMENT, we skip static export so the Next.js dev server works
  // properly. In production, static export is used for Cloudflare Pages.
  // Contact form is handled by Cloudflare Pages Functions → D1 database.
  ...(isDev ? {} : { output: 'export' as const }),

  // ── Trailing Slash ────────────────────────────────────────────────────────
  // Ensures Cloudflare Pages serves directory-index.html for clean URLs.
  trailingSlash: true,

  // ─── Bundler Selection ────────────────────────────────────────────────────
  // Next.js 16 defaults to Turbopack for BOTH dev and production builds.
  // However, our PWA plugin (@ducanh2912/next-pwa) injects webpack configuration
  // (workbox-webpack-plugin) which Turbopack cannot consume.
  // Solution: Turbopack is used in dev (fast HMR, no PWA wrapper applied).
  // Production builds use --webpack flag explicitly (see build script in package.json).
  turbopack: {},

   allowedDevOrigins: [
    // Sandbox preview panel sends requests from these origins
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
  ],

  // ─── Image Optimization ───────────────────────────────────────────────────
  // Static export doesn't support server-side image optimization.
  // Use unoptimized images — they're served as-is from the static files.
  images: {
    unoptimized: true,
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

const withPWA = withPWAInit({
  dest: "public",
  register: true,
  disable: isDev,
  // Offline fallback: when a navigation request fails AND there's no cached
  // page, serve /offline.html instead of the browser's default error page.
  // For SPA navigation (same-origin HTML requests), the app shell is cached
  // via precache, so the fallback only triggers for truly uncached pages.
  fallbacks: { document: "/offline.html" },
  // workboxOptions contains all GenerateSW-specific configuration.
  // In @ducanh2912/next-pwa v10, these MUST be nested here — not at top level.
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
    // Runtime caching (CacheFirst with 365-day expiry) covers ALL current and
    // future tools automatically — the app is single-page, every JS chunk, CSS
    // file, font, and static asset is intercepted by these URL patterns.
    runtimeCaching: [
      // ── 0. SPA Navigation: serve cached app shell for all HTML navigations ──
      // This is the critical rule for offline SPA support. When the user is
      // offline and the browser makes a navigation request, we serve the cached
      // app shell (index.html) so the SPA can handle routing client-side.
      // Without this, navigation to any tool URL while offline shows offline.html.
      {
        urlPattern: ({ request }) =>
          request.mode === "navigate",
        handler: "NetworkFirst",
        options: {
          cacheName: "spa-navigation",
          networkTimeoutSeconds: 3,
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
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
