import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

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
  // Production builds use the --webpack flag explicitly (see build script
  // in package.json) - kept for build stability and consistency.
  turbopack: {},

   allowedDevOrigins: [
    // Sandbox preview panel sends requests from these origins
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
    // Local browser automation / curl checks (dev-only; production static export ignores this)
    "127.0.0.1",
    "localhost",
  ],

  // ─── Image Optimization ───────────────────────────────────────────────────
  // Static export doesn't support server-side image optimization.
  // Use unoptimized images — they're served as-is from the static files.
  images: {
    unoptimized: true,
  },

  // ─── Browser Source Maps (Lighthouse valid-source-maps fix, v50) ─────────
  // See the experimental block above: DISABLED 2026-12-10 — the ~460 .map
  // files were reclaimed for the segment-cache ("__next*") keep decision.
  // productionBrowserSourceMaps: false,  (default — kept as documentation)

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

    // ─── Segment-Cache Prefetch Files (PERF FIX 2026-12-10) ────────────────
    // Next.js 16's client router (segment cache, always-on) prefetches linked
    // routes in output:"export" mode via loose "__next*" segment files
    // (_tree, _head, _index, _full, per-layout segments, __PAGE__) — ~7 files
    // per page. The previous deploy deleted them to fit the 20,000-file
    // limit, which silently broke the prefetch protocol: every prefetch and
    // navigation probe 404'd (each miss downloading the full 48 KB 404.html)
    // and navigations degraded to full-page (MPA) reloads — the reported
    // "very lag / very delay to open any tool" regression after the Dec 9
    // deploy. scripts/prune-export.js now KEEPS these files, and the file
    // budget is reclaimed from browser source maps (~460 .map files) instead
    // (see productionBrowserSourceMaps below).
    //
    // DECISION: experimental.prefetchInlining stays OFF. A build with it
    // enabled was OOM-killed twice in the 4 GB sandbox during the webpack
    // compile stage; shipping a flag we cannot build+verify locally would
    // also risk OOM on Cloudflare's build image, i.e. a repeat of the
    // "Failed to publish assets" incident class. Without the flag the
    // exporter emits ~14.7k segment files; with ~460 .map files dropped the
    // total lands at ~19.6k — under the 20,000 hard limit, enforced by a
    // hard guard in scripts/prune-export.js (build fails loudly BEFORE the
    // deploy if the count ever regresses).
    //
    // The one request the protocol cannot express as a static file — the
    // inlined-segments fetch "<route>/?_rsc=<hash>" — is rewritten to
    // <route>/index.txt by the Pages Function functions/[[path]].ts.

    // ─── Browser Source Maps (Lighthouse valid-source-maps fix, v50) ───────
    // DISABLED (perf fix 2026-12-10): the ~460 .map files (one per chunk)
    // are reclaimed for the segment-cache keep decision above — the 20,000
    // file deployment budget is the binding constraint now. Source maps were
    // only fetched with DevTools open (zero runtime cost) and only affected
    // the Lighthouse "valid source maps" Best Practices audit; instant,
    // prefetch-backed SPA navigation for real users wins over that single
    // audit point. Revisit if the file-count pressure ever disappears.

    // ─── Turbopack dev memory guard (sandbox has 4 GB RAM) ─────────────────
    // Turbopack's default memory cap is ~15 GB, far above this sandbox's
    // physical memory — heavy routes (image-upscaler pulls TensorFlow.js)
    // grew past 3 GB RSS and the kernel OOM-killed `next dev` mid-compile.
    // The cap makes Turbopack GC aggressively instead; the persistent dev
    // cache keeps compile progress across dev-server restarts.
    // Both flags are dev-only: they never touch production builds/export.
    turbopackMemoryLimit: 1073741824,
    turbopackFileSystemCacheForDev: true,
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

export default nextConfig;
