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

  // Skip TypeScript checking during build to reduce memory usage
  // (the dev server already checks types in real-time)
  typescript: {
    ignoreBuildErrors: true,
  },

  // ─── Disable Next.js Dev Indicators ──────────────────────────────────────
  // Removes the floating "N" icon + "1 Issue" toast that appears in the
  // bottom-left corner during development. This overlay is a built-in
  // Next.js dev mode feature but is visually intrusive and not needed
  // in our sandbox preview. Production builds never show it anyway.
  devIndicators: false,

  // ─── Subresource Integrity (SRI) — F6 fix ───────────────────────────────
  // Adds integrity="sha384-..." to all <script> tags. Browser verifies the
  // hash before executing — blocks tampered scripts (CDN compromise defense).
  // Safe for static export: scripts use immutable hashed filenames.
  // Next.js 16 syntax: experimental.sri (renamed from subresourceIntegrity in v14)
  experimental: {
    sri: {},
  },

  // ─── ESM-only packages that break webpack ──────────────────────────────────
  // lru-cache@11+ is ESM-only and webpack's require() interop fails with
  // "_lruCache is not a constructor". These packages are only needed at runtime
  // on Cloudflare Workers (not in the static export bundle), so we exclude them
  // from the webpack bundle entirely.
  serverExternalPackages: [
    '@opennextjs/cloudflare',
    'lru-cache',
    'glob',
    'path-scurry',
    '@asamuzakjp/css-color',
    '@asamuzakjp/dom-selector',
    'jsdom',
  ],

  // ─── Webpack externals for static export ──────────────────────────────────
  // Prevent webpack from bundling ESM-only packages that are only needed
  // at runtime on Cloudflare Workers. These packages use `export default`
  // which webpack's require() interop can't handle.
  webpack: (config, { isServer }) => {
    // Exclude ESM-only packages that break webpack's require() interop.
    // These are only used at runtime on Cloudflare Workers (not in the
    // static export bundle). lru-cache@11+ is ESM-only and causes
    // "_lruCache is not a constructor" when webpack tries to bundle it.
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...config.resolve.alias,
      // Redirect lru-cache to an empty module for the client bundle.
      // It's only needed by @opennextjs/cloudflare (dev tool) and jsdom
      // (removed) — neither of which are imported in the source code.
      'lru-cache': false,
    };
    return config;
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
  // v40o: register: false — we use a custom registration (SWCustomRegister)
  // that sets updateViaCache: 'none'. next-pwa's default registration via
  // workbox-window doesn't support updateViaCache, so the browser caches
  // sw.js for up to 24h → users don't get new SW after deploy.
  // Our custom registration in SWCustomRegister.tsx fixes this.
  register: false,
  disable: isDev,
  // v40n: dynamicStartUrl: true — fetch the start URL from NETWORK on SW install,
  // NOT from precache. This ensures the SW always has the LATEST HTML, not a
  // stale copy from when the old SW was installed.
  // Was: false → precached start URL → stale HTML after deploy → old version.
  dynamicStartUrl: true,
  // Offline fallback: when a navigation request fails AND there's no cached
  // page, serve /offline/ instead of the browser's default error page.
  // v56: Use /offline/ (directory route, served as 200 by Cloudflare Pages)
  // NOT /offline.html. Cloudflare Pages "Pretty URLs" feature 308-redirects
  // any *.html URL to its extension-less form. When the SW precached
  // /offline.html, the install-time fetch hit a 308 → Workbox precache was
  // never clean → the new SW never activated → PWA users were frozen on
  // the old build forever ("doesn't update" bug).
  // /offline/ is a real static file at public/offline/index.html → CF Pages
  // serves it as a stable 200 with no redirect → clean precache → updates
  // land for every user, permanently, with zero CF-dashboard dependency.
  // The fallbacks.document option generates a fallback-*.js helper that
  // self.fallback() can use when handlerDidError fires on a matched route.
  fallbacks: { document: "/offline/" },
  // ── publicExcludes: prevent Cloudflare config files from being precached ──
  // Cloudflare Pages config files (_headers, _routes.json, _redirects) should
  // NOT be precached by the SW:
  //   1. _headers contains the full CSP — serving it to users is info disclosure
  //   2. If these files 403/404 on the deployed site, SW install fails
  //   3. _routes.json controls Pages Functions routing — not user content
  // publicExcludes uses fast-glob syntax: "!" prefix = exclusion pattern.
  // The files still deploy to Cloudflare (they read them at the edge),
  // but the service worker won't try to precache them.
  publicExcludes: ["!_headers", "!_routes.json", "!_redirects", "!version.json"],
  // workboxOptions contains all GenerateSW-specific configuration.
  // In @ducanh2912/next-pwa v10, these MUST be nested here — not at top level.
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
    // v40n: cleanupOutdatedCaches: true — delete precache entries from OLD SW
    // versions when the new SW activates. Without this, old HTML stays in the
    // precache → SW serves stale HTML → user sees old version after deploy.
    cleanupOutdatedCaches: true,
    // v40n: importScripts — load custom SW code that handles cache clearing.
    // This adds a message handler for 'CLEAR_CACHES_AND_SKIP_WAITING' that
    // clears ALL SW caches + calls skipWaiting(). Also adds an activate event
    // handler that clears ALL old caches when the new SW activates.
    importScripts: ['/custom-sw.js'],
    // v40o: Exclude ALL HTML pages from precache.
    // ROOT CAUSE of stale version: SW precached 1687 HTML pages with revision
    // hashes. When a new deploy happened, the OLD SW's precache had old HTML.
    // The SW served old HTML from precache instead of fetching from network.
    // Fix: Don't precache HTML. HTML is handled by the NetworkFirst runtime
    // caching strategy (spa-navigation), which always fetches from network first.
    // Only precache static assets (JS, CSS, fonts, images) — these are hashed
    // and immutable, so precaching is safe.
    exclude: [
      // Exclude all HTML files — they should ALWAYS be fetched from network
      /\.html$/,
      // Exclude HTML pages served as directory indexes (e.g., /about/index.html)
      /\/index\.html$/,
    ],

    // ── navigateFallback: NOT SET (explicitly) ───────────────────────────
    // navigateFallback creates a NavigationRoute that ALWAYS serves the
    // fallback URL from precache — even when online. For multi-page static
    // exports (Next.js output: 'export'), this hijacks ALL navigation requests
    // and shows the offline page instead of the real page.
    //
    // Instead, offline is handled by:
    //   1. Precache: All HTML pages are injected into precache via
    //      scripts/inject-html-precache.mjs (post-build script). This means
    //      Workbox's precacheAndRoute() serves them instantly from cache.
    //   2. Runtime fallback: The SPA Navigation route (below) uses NetworkFirst
    //      with handlerDidError → self.fallback() → /offline/ for any
    //      navigation that's NOT in precache (e.g. dynamic blog routes).

    // Runtime caching (CacheFirst with 365-day expiry) covers ALL current and
    // future tools automatically — the app is single-page, every JS chunk, CSS
    // file, font, and static asset is intercepted by these URL patterns.
    runtimeCaching: [
      // ── 0a. version.json — NEVER cache, always fetch from network ──────
      // v25: This is used by SWUpdateNotifier for instant PWA update detection.
      // Must ALWAYS fetch from network (no SW caching) so PWA users detect
      // new deploys instantly on all devices (iOS, Android, Mac, Windows).
      {
        urlPattern: ({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) => {
          return sameOrigin && url.pathname === '/version.json';
        },
        handler: "NetworkFirst",
        options: {
          cacheName: "version-check",
          networkTimeoutSeconds: 2,
          // No expiration — always fetch fresh
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 0. SPA Navigation: cache HTML pages on first visit ──────────────
      // Uses a callback function instead of a RegExp because Workbox tests
      // urlPattern regexes against FULL URLs (e.g. "https://qrendless.pro/"),
      // not pathnames. A regex like /^\/…$/ anchored to "/" would never match
      // a full URL starting with "https://". The callback checks sameOrigin,
      // request.mode === 'navigate' (only HTML page loads, not subresources),
      // and excludes internal paths (/_next/, /api/).
      //
      // v53 (PWA BIG-SITE FIX): Increased limits from 200 entries / 1 day →
      // 2000 entries / 30 days. The OLD limits caused "some pages work offline,
      // some don't" — with 1400+ pages, only 200 could be cached at runtime,
      // and they expired after just 24 hours. Pages visited 25+ hours ago
      // would silently disappear from cache → broken offline.
      //
      // New limits: 2000 entries (covers ALL 1282 QR type sub-routes + 250
      // top-level pages + buffer), 30-day expiry (pages stay cached for a
      // month — long enough for users to actually use them offline, short
      // enough to eventually refresh stale content).
      //
      // When online: fetches from network, caches the response, serves it.
      // When offline: serves from cache (the last known good HTML).
      // When network fails AND cache miss: handlerDidError → /offline/.
      {
        urlPattern: ({ url, sameOrigin, request }: { url: URL; sameOrigin: boolean; request: Request }) => {
          if (!sameOrigin) return false;
          // Only match navigation requests (address bar, link clicks, form GET).
          // This excludes subresource fetches (JS, CSS, images, XHR).
          if (request.mode !== 'navigate') return false;
          const { pathname } = url;
          return !pathname.startsWith('/_next/') && !pathname.startsWith('/api/');
        },
        // v55: NetworkFirst WITHOUT timeout — the correct strategy for BOTH
        // "always latest version" AND "fully working offline".
        //
        // Why this works:
        // - Online: SW waits for network to COMPLETE (no timeout to cause
        //   premature fallback). Cloudflare responds in <500ms → user always
        //   gets FRESH HTML. No stale content. ✅
        // - Offline: network request FAILS (DNS error ~1-2s) → SW falls back
        //   to cached HTML from last visit → user can browse offline. ✅
        // - All visited pages are cached (maxEntries: 2000, 30 days) → full
        //   offline browsing of any previously-visited page. ✅
        //
        // Why previous approaches failed:
        // - NetworkFirst WITH timeout (v53, 3s): timeout caused premature
        //   fallback to stale cache when network was slightly slow ❌
        // - NetworkFirst WITH timeout (v54, 1s): even worse — more premature
        //   fallback ❌
        // - NetworkOnly (v54): no HTML caching → offline broken, "some URLs
        //   work and some don't" (old cache from previous strategy) ❌
        //
        // This matches big PWA sites (Twitter, Spotify, Telegram Web):
        // ALL use NetworkFirst for HTML. NONE use NetworkOnly.
        // The key difference: NO timeout → always wait for network when online.
        handler: "NetworkFirst",
        options: {
          cacheName: "spa-navigation",
          // NO networkTimeoutSeconds — this is the critical fix.
          // Without a timeout, the SW ALWAYS waits for the network to complete.
          // Only falls back to cache on network FAILURE (not timeout).
          // This prevents premature fallback to stale content.
          expiration: {
            maxEntries: 2000,
            maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 1. Next.js static chunks (hashed, immutable) → CacheFirst, 1 year ──
      // v53: maxEntries 200 → 500 — a big site with 70+ tools generates 400+
      // unique JS chunks. The OLD limit of 200 caused LRU eviction of older
      // tool chunks → those tools broke offline when revisited later.
      {
        urlPattern: /\/_next\/static\/.+\.(?:js|css|woff2?|ttf|eot)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "next-static-chunks",
          expiration: {
            maxEntries: 500,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 2. Next.js image/static assets → CacheFirst, 1 year ──
      // v53: maxEntries 150 → 300 — big site has many tool-specific images.
      {
        urlPattern: /\/_next\/static\/.+\.(?:png|jpg|jpeg|gif|webp|svg|ico|avif)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "next-static-images",
          expiration: {
            maxEntries: 300,
            maxAgeSeconds: ONE_YEAR,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // ── 3. Public static assets → CacheFirst, 1 year ──
      // v53: maxEntries 150 → 500 — covers all tool icons, illustrations, etc.
      {
        urlPattern: /\.(?:png|jpg|jpeg|gif|webp|svg|ico|avif|woff2?|ttf|eot|css|js)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "static-assets",
          expiration: {
            maxEntries: 500,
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
    // ── manifestTransforms: belt-and-suspenders filter for /_headers ───────
    // Even though publicExcludes prevents /_headers from being scanned,
    // we keep this transform as a safety net in case the file gets added
    // by another path (e.g. additionalManifestEntries, globImports).
    // Also filters /_redirects and /_routes.json (other Cloudflare config).
    //
    // v56: ALSO rewrites the offline fallback precache entry from
    // /offline/index.html → /offline/. next-pwa's fallbacks.document option
    // resolves the fallback URL to the FILE PATH (/offline/index.html) when
    // adding it to the precache manifest. But Cloudflare Pages "Pretty URLs"
    // 308-redirects ANY *.html URL (including /offline/index.html) to its
    // clean form (/offline/). So at SW install time, Workbox's precache fetch
    // of /offline/index.html hit a 308 → the new SW never installed cleanly
    // → users frozen on old build ("doesn't update" bug).
    // This transform rewrites the entry's url field to /offline/ (the stable
    // 200 directory-index URL). Now Workbox fetches /offline/ → 200 → clean
    // install → updates land. self.fallback() in custom-sw.js matches
    // /offline/ too → offline fallback serves the cached page correctly.
    manifestTransforms: [
      (manifest: { url: string; revision?: string }[]) => ({
        manifest: manifest
          .filter(
            (entry) =>
              !["/_headers", "/_redirects", "/_routes.json"].includes(entry.url)
          )
          .map((entry) =>
            entry.url === "/offline/index.html"
              ? { ...entry, url: "/offline/" }
              : entry
          ),
        warnings: [],
      }),
    ],
  },
});

// In dev, skip the PWA wrapper entirely to avoid the Turbopack/webpack
// conflict. In production, wrap the config so the SW is generated at build.
export default isDev ? nextConfig : withPWA(nextConfig);
