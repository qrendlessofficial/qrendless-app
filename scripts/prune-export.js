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
 * With ~1,970 pages the per-page extras (~8-10 files/page) pushed the
 * deployment past Cloudflare Pages' hard limit of 20,000 files and every
 * deploy failed with:
 *   "Pages only supports up to 20,000 files in a deployment."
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
      }
    }
  }
}

walk(OUT);

console.log(
  `[prune-export] renamed ${renamedRsc} *.rsc -> *.txt; ` +
    `deleted ${removedMeta} *.meta; ` +
    `deleted ${removedSegmentDirs} *.segments dirs (${removedSegmentFiles} files)`
);
