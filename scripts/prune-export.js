#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */
/**
 * prune-export.js — Cloudflare Pages 20,000-file limit guard
 *
 * WHAT THIS SCRIPT DOES (runs AFTER `next build`, BEFORE the asset manifest):
 *   1. Renames every <route>/index.rsc  ->  <route>/index.txt
 *      In output:"export" mode the Next.js client router fetches the RSC
 *      payload from "index.txt" when it has no cached segment data
 *      (see fetch-server-response.js: "we need to modify the URL to request
 *      the .txt file"). Renaming keeps soft (SPA) client-side navigation
 *      working with ZERO extra files. text/plain responses are explicitly
 *      accepted in export mode. (Next 16.2.12 writes index.txt natively;
 *      the rename is a harmless no-op kept for safety across versions.)
 *   2. Deletes every <route>/index.meta       (platform-only metadata,
 *      only read by SSR-style hosting platforms — Cloudflare Pages never
 *      reads it).
 *   3. Deletes legacy <route>/*.segments/ trees (per-segment prefetch cache
 *      layout of older Next builds; the active protocol uses loose
 *      "__next*" files below).
 *   4. Removes public/samples/ dead weight (test fixtures, 15 MB).
 *
 * WHAT IS DELIBERATELY KEPT (PERF FIX 2026-12-10 — "site is very lag"):
 *   every loose "__next*" segment-cache file (e.g. <route>/__next._tree.txt,
 *   __next._full.txt, __next.__PAGE__.txt). Next.js 16's client router —
 *   the segment cache, always-on since 16.0 — requests exactly these files
 *   for link prefetch and navigation in output:"export" mode. The previous
 *   version of this script deleted them (~14k files), which silently broke
 *   the prefetch protocol: every prefetch/navigation probe 404'd (each miss
 *   downloading the full 48 KB 404.html) and navigations degraded to full
 *   page (MPA) reloads — the reported "very lag / very delay to open any
 *   tool" regression. With experimental.prefetchInlining enabled the
 *   exporter emits only ~3 such files per page (~6k total for ~1,970
 *   pages), so keeping them fits the 20,000-file budget with headroom.
 *   The one request the protocol cannot express as a static file — the
 *   inlined-segments fetch "<route>/?_rsc=<hash>" — is rewritten to
 *   <route>/index.txt by the Pages Function functions/[[path]].ts.
 *
 * WHAT STAYS IDENTICAL:
 *   - every page URL and its HTML (source of truth for SEO/sitemaps)
 *   - _headers / _redirects / _routes.json / sw.js / manifest.json
 *   - all _next/static assets, images, fonts, service worker offline pack
 *   - robots.txt, sitemap.xml, ads.txt, llms.txt, type-data.json
 */

const fs = require('fs');
const path = require('path');

const OUT = path.join(process.cwd(), 'out');
if (!fs.existsSync(OUT)) {
  console.warn('[prune-export] out/ not found - skipping (local dev?)');
  process.exit(0);
}

let renamedRsc = 0;
let removedMeta = 0;
let removedSegmentDirs = 0;
let removedSegmentFiles = 0;
let keptSegmentCacheFiles = 0;

/** Recursively delete a directory tree, returning the number of files removed. */
function removeTree(dir) {
  let count = 0;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return count;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      count += removeTree(full);
    } else {
      try {
        fs.unlinkSync(full);
        count += 1;
      } catch {}
    }
  }
  try {
    fs.rmdirSync(dir);
  } catch {}
  return count;
}

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name.endsWith('.segments')) {
        // Legacy per-segment prefetch layout (older Next builds). The active
        // Next 16 protocol uses loose "__next*" files, which are KEPT.
        removedSegmentFiles += removeTree(full);
        removedSegmentDirs += 1;
        continue;
      }
      walk(full);
    } else if (e.isFile()) {
      if (e.name.endsWith('.rsc')) {
        // Route-level flight payload. The client fetches it as ".txt" in
        // export mode, so rename instead of deleting to keep soft navigation.
        const target = path.join(dir, e.name.slice(0, -'.rsc'.length) + '.txt');
        try {
          fs.renameSync(full, target);
          renamedRsc += 1;
        } catch (err) {
          console.warn(`[prune-export] could not rename ${e.name}: ${err.message}`);
        }
      } else if (e.name.endsWith('.meta')) {
        try {
          fs.unlinkSync(full);
          removedMeta += 1;
        } catch {}
      } else if (e.name.startsWith('__next') && e.name.endsWith('.txt')) {
        // Segment-cache prefetch files (Next 16) — KEEP, DO NOT DELETE.
        // PERF FIX 2026-12-10: the segment-cache client router requests
        // exactly these files for link prefetch + navigation in export mode.
        // Deleting them (previous behavior) degraded every navigation:
        // 48 KB 404.html downloads per probe + MPA fallbacks = "very lag".
        // With prefetchInlining the count is ~3 files/page (~6k total) —
        // well inside the 20,000-file limit. The file-count guard below
        // makes any future regression visible in CI logs.
        keptSegmentCacheFiles += 1;
      }
    }
  }
}

walk(OUT);

/* ── Dead-weight asset exclusion (DEPLOY-SIZE FIX 2026-12-09) ─────────────
   public/samples/ (test-heavy-20p.pdf 13.5 MiB + 9 more test PDFs/JPG) is
   referenced NOWHERE in src/, sw.js, blog content or dev scripts — it was a
   one-off manual test fixture that shipped to production on every deploy.
   Removing it from out/ (not from public/, so local tooling keeps working)
   cuts ~15 MB from the deployment. */
function removeDirIfDead(rel) {
  const dir = path.join(OUT, rel);
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  try {
    count = removeTree(dir);
  } catch {}
  if (count > 0) {
    console.log(`[prune-export] removed dead-weight ${rel}/ (${count} files)`);
  }
  return count;
}
const removedSamples = removeDirIfDead('samples');

console.log(
  `[prune-export] renamed ${renamedRsc} *.rsc -> *.txt; ` +
    `deleted ${removedMeta} *.meta; ` +
    `deleted ${removedSegmentDirs} legacy *.segments dirs (${removedSegmentFiles} files); ` +
    `KEPT ${keptSegmentCacheFiles} __next* segment-cache prefetch files (required by the Next 16 router)` +
    (removedSamples ? `; removed samples/ dead weight (${removedSamples} files)` : '')
);

/* ── Hard 20,000-file budget guard (no-silent-failure) ──────────────────────
   Cloudflare Pages rejects deployments above 20,000 files at the publish
   stage. The segment-cache keep decision depends on prefetchInlining
   emitting a bounded number of files — if a future Next upgrade or config
   change inflates the count again, FAIL the build here with an actionable
   message instead of letting the deploy die with Cloudflare's generic
   "an internal error occurred". */
let totalFiles = 0;
(function countFiles(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) countFiles(full);
    else if (e.isFile()) totalFiles += 1;
  }
})(OUT);

const HARD_LIMIT = 20000;
const SOFT_LIMIT = 18000;
console.log(`[prune-export] total files in out/: ${totalFiles} (Cloudflare Pages limit: ${HARD_LIMIT})`);
if (totalFiles > HARD_LIMIT) {
  console.error(
    `[prune-export] FATAL: out/ has ${totalFiles} files — above the Cloudflare Pages ` +
      `${HARD_LIMIT}-file hard limit. The deploy WOULD fail at publish. ` +
      `Check experimental.prefetchInlining is still enabled and inspect the ` +
      `per-directory breakdown above (build-cf.sh size_diagnostics).`
  );
  process.exit(1);
} else if (totalFiles > SOFT_LIMIT) {
  console.warn(
    `[prune-export] WARNING: out/ has ${totalFiles} files — within ${HARD_LIMIT - SOFT_LIMIT} ` +
      `of the Cloudflare Pages hard limit. Investigate before the next deploy.`
  );
}
