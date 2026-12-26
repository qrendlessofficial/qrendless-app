import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const isDev = process.env.NODE_ENV === "development";

// ─── Dev-only CSP mirror (CSP audit 2026) ───────────────────────────────────
// Production CSP is emitted by Cloudflare Pages from public/_headers (the
// single source of truth — docs/csp-policy.txt must stay byte-identical).
// The Next.js dev server never reads _headers, which made it impossible to
// reproduce user-facing CSP violations locally. This reads the enforcing CSP
// line straight out of public/_headers so dev serves the EXACT production
// policy — console violations seen in dev are the ones production users see.
//
// Static export (output:'export') ignores Next.js headers(), so this block
// has zero production effect; Cloudflare _headers remains the only emitter.
function readEnforcingCsp(): string {
  try {
    const raw = readFileSync(join(process.cwd(), "public", "_headers"), "utf8");
    const line = raw
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.startsWith("Content-Security-Policy:"));
    if (!line) return "";
    return line.slice("Content-Security-Policy:".length).trim();
  } catch {
    return "";
  }
}

function devCspHeaders() {
  const csp = readEnforcingCsp();
  if (!csp || !isDev) return [];
  // Dev-server-only relaxations (NEVER applied to production):
  //   1. 'unsafe-inline' in script-src + pin removal — the production build
  //      externalizes all inline scripts (scripts/externalize-inline-scripts.js)
  //      and pins the one remaining script via sha256. The DEV runtime injects
  //      un-hashed inline bootstrap scripts (e.g. self.__next_r) which the
  //      strict prod policy blocks — hydration would never run. NOTE: adding
  //      'unsafe-inline' alone is NOT enough — per CSP spec, any sha256-/nonce
  //      source in the list disables 'unsafe-inline', so the dev mirror also
  //      drops the pin. Inline-script execution is NOT part of this audit (the
  //      production surface is byte-identical with or without this carve-out).
  const relaxed = csp.replace(
    /script-src ([^;]+)/,
    "script-src 'unsafe-inline' $1",
  )
    .replace(/'sha256-[^']+' /g, "")
    .replace(
    /connect-src ([^;]+)/,
    "connect-src $1 ws: wss:",
  );
  return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: relaxed }] }];
}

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

  // ─── Dev-only CSP mirror ───────────────────────────────────────────────────
  // Serves the exact production CSP (read live from public/_headers) so local
  // console testing reproduces production CSP violations. Production static
  // export ignores headers(); Cloudflare _headers stays the only emitter.
  ...(isDev
    ? {
        headers: async () => devCspHeaders(),
      }
    : {}),

  // ─── Browser Source Maps (Lighthouse valid-source-maps fix, v50) ─────────
  // See the experimental block below: DISABLED 2026-12-10 — the ~460 .map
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

    // ─── Segment-Cache Prefetch Inlining (PERF FIX 2026-12-10) ─────────────
    // Restores instant SPA navigation — see the rationale block below.
    prefetchInlining: true,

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
    // DECISION (final, 2026-12-10): experimental.prefetchInlining = ON.
    // Rationale (corrects the earlier "stay OFF" draft): an earlier draft of
    // this fix blamed the flag for two 4 GB-sandbox OOM kills. A control
    // build with the flag OFF was OOM-killed too, proving the kills are a
    // sandbox-memory limitation (compile needs > 3.5 GB RSS; Cloudflare's
    // build image builds this exact app fine — it has published it many
    // times), NOT a property of the flag. The flag only changes the EXPORT
    // phase (how many segment files are written per route), after compile.
    // With it ON the exporter emits ~3 segment files/page (~6k total for
    // ~1,970 pages) → ~11.5k files in out/ with ~8.5k files of headroom.
    // With it OFF the count would be ~14.7k segment files → ~19.6k total,
    // only ~400 files under the hard limit — a deploy-failure landmine for a
    // site that keeps adding pages. Both paths are protected by the hard
    // 20,000-file guard in scripts/prune-export.js, which fails the build
    // LOUDLY before upload if the budget is ever exceeded.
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
