#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */
/**
 * prune-export.js — Cloudflare Pages 20,000-file limit fix
 *
 * WHY: Next.js 16 App Router static export writes up to ~11 files per page:
 *   1. index.html                       (the page — REQUIRED)
 *   2. index.rsc                        (route-level RSC/flight payload)
 *   3. index.meta                       (status/headers/segmentPaths metadata,
 *                                        only read by SSR-style hosting
 *                                        platforms — Cloudflare Pages never
 *                                        reads it)
 *   4. index.segments/_tree.segment.rsc (segment-cache route tree)
 *   5. index.segments/_full.segment.rsc (segment-cache full payload)
 *   6+ index.segments/<path>.segment.rsc (one per layout/page segment)
 *
 * With ~1,970 pages the per-page extras pushed the
 * deployment past Cloudflare Pages' hard limit of 20,000 files and every
 * deploy failed with:
 *   "Pages only supports up to 20,000 files in a deployment."
 *
 * ROOT CAUSE (verified on a real Next 16.2.12 export): the segment cache
 * ships 4-8 prefetch files per page into out/ as loose "__next*.txt" files
 * (NOT as .segments dirs - the exporter encodes them via
 * convertSegmentPathToStaticExportFilename -> "__next.<path with dots>.txt").
 * 1,969 pages x ~8 files ~= 16k extras + ~1.4k assets/pages => >20k files.
 * The patterns below catch every variant that actually reaches out/.
 *
 * WHAT THIS SCRIPT DOES (runs AFTER `next build`, BEFORE the asset manifest):
 *   1. Renames every <route>/index.rsc  ->  <route>/index.txt
 *      In output:"export" mode the Next.js client router fetches the RSC
 *      payload from "index.txt" when it has no cached segment data
 *      (see fetch-server-response.js: "we need to modify the URL to request
 *      the .txt file"). Renaming keeps soft (SPA) client-side navigation
 *      working with ZERO extra files. text/plain responses are explicitly
 *      accepted in export mode.
 *   2. Deletes every <route>/index.meta       (platform-only metadata).
 *   3. Deletes every <route>/*.segments/ tree (per-segment prefetch cache;
 *      navigation falls back to the .txt payload above).
 *
 * WHAT STAYS IDENTICAL:
 *   - every page URL and its HTML (source of truth for SEO/sitemaps)
 *   - _headers / _redirects / _routes.json / sw.js / manifest.json
 *   - all _next/static assets, images, fonts, service worker offline pack
 *   - robots.txt, sitemap.xml, ads.txt, llms.txt, type-data.json
 *
 * NET RESULT: ~2 files/page + assets (~5.3k files total instead of 20k+),
 * with ~14k files of headroom for future pages (~7,000 new pages).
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
        // Per-segment prefetch cache — not needed; client falls back to
        // the route-level .txt payload for navigation data.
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
        // Segment-cache prefetch files (Next 16). THE ACTUAL 20k LIMIT BREAKER:
        // the export copies each route's segment tree into out/ as loose files
        // named __next._tree.txt, __next._head.txt, __next._index.txt,
        // __next._full.txt, __next.<segment>...txt (4-8 extra files per page).
        // With ~1,970 pages that is ~12-16k extra files -> past the 20,000
        // limit. Verified A/B: navigation behavior is identical without them
        // (clients fall back to the route-level index.txt payload, exactly
        // like the .segments trees above). Pure prefetch cache - safe to drop.
        // NOTE: do NOT touch "_next" (one underscore) - that is the asset dir;
        // this pattern requires the double-underscore "__next" prefix.
        try {
          fs.unlinkSync(full);
          removedSegmentFiles += 1;
        } catch {}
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
    `deleted ${removedSegmentDirs} *.segments dirs + ${removedSegmentFiles} __next*.txt segment-cache files` +
    (removedSamples ? `; removed samples/ dead weight (${removedSamples} files)` : '')
);
