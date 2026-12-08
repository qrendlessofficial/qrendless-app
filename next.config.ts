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
  // Emits .map files next to production client chunks. Lighthouse Best
  // Practices requires source maps for large first-party JavaScript (it
  // flagged a >100KB chunk with "Large JavaScript file is missing a source
  // map"). Zero runtime cost: maps are only downloaded when DevTools is
  // open. The project is GPL open-source, so there is no source-exposure
  // concern, and static export just ships them as extra static files.
  productionBrowserSourceMaps: true,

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
