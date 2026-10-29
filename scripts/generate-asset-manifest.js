#!/usr/bin/env node
/**
 * generate-asset-manifest.js — SAFE-SW-V3 offline pack, phase 2 (File 38 fix)
 *
 * WHY: tool pages dynamically import heavy libraries on first interaction
 * (jspdf, pdf-lib, pdfjs-dist, qrcode, jsqr, fflate, heic2any, jszip, ...).
 * Those lazy chunks never appear in any page's HTML, so warmPageAssets()
 * can never see them — packed tools opened offline booted fine but their
 * action buttons failed. This script walks the finished static export and
 * lists EVERY build asset so the Offline Pack can save them all.
 *
 * WHY PAGES TOO (the /pdf bug): the sitemap only lists a SUBSET of routes —
 * real pages like /pdf, /qr-scanner, /qr-decoder, /barcode-scanner,
 * /bulk-barcode, /barcode-labels, /barcode-lookup, /barcode-validator,
 * /barcode-verifier, /gs1-digital-link, /gs1-prefix-lookup,
 * /chrome-extension, /wordpress-plugin, /api-docs, /about, /contact ...
 * were never in it, so the sitemap-driven pack never saved them and
 * tapping those menu links offline showed "You are offline". The BUILD
 * OUTPUT is ground truth: static export emits one index.html per page.
 * This script therefore also emits the complete page list for the pack.
 *
 * Runs AFTER `next build` (see package.json "build"). Reads out/, writes
 * out/asset-manifest.json. Zero server, zero middleware, zero billable
 * calls — the pack button later fetches these same static files once,
 * gently paced, through the service worker's cache-first handler.
 *
 * Included:
 *   - every index.html the export emitted (complete route list)
 *   - out/_next/static/**   every JS/CSS chunk + media (incl. lazy chunks)
 *   - out/images/**, out/demo-images/**, out/fonts/**, out/js/**
 *   - root: pdf-worker.min.mjs, manifest.json, favicons, icons
 *
 * Never included: version.json / sitemaps / robots.txt (SW passthrough by
 * design), asset-manifest.json itself, type-data.json /
 * type-sitemap-urls.json (build-time only), /_not-found.
 */

const fs = require('fs');
const path = require('path');

const OUT = path.join(process.cwd(), 'out');
if (!fs.existsSync(OUT)) {
  console.warn('[asset-manifest] out/ not found - skipping (local dev?)');
  process.exit(0);
}

const ROOT_FILES = [
  '/pdf-worker.min.mjs',
  '/manifest.json',
  '/icons.svg', // P3.1 sprite — all tool icons; offline pages would render bare without it
  '/favicon.ico',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/apple-touch-icon.png',
];

const DIRS = ['_next/static', 'images', 'demo-images', 'fonts', 'js'];
const SKIP = new Set([
  '/asset-manifest.json',
  '/version.json',
  '/type-data.json',
  '/type-sitemap-urls.json',
  '/sitemap.xml',
  '/sitemap-0.xml',
  '/robots.txt',
]);

/** Recursively collect files under dir, returned as "/sub/path" URLs. */
function walk(dir, prefix, files) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const urlPath = prefix + '/' + e.name;
    if (e.isDirectory()) {
      walk(full, urlPath, files);
    } else if (e.isFile()) {
      if (SKIP.has(urlPath)) continue;
      if (urlPath.endsWith('.html')) continue;
      let size = 0;
      try { size = fs.statSync(full).size; } catch {}
      files.push({ p: urlPath, s: size });
    }
  }
}

const files = [];
for (const d of DIRS) {
  const abs = path.join(OUT, d);
  if (fs.existsSync(abs)) walk(abs, d === '_next/static' ? '/_next/static' : '/' + d, files);
}
for (const f of ROOT_FILES) {
  const abs = path.join(OUT, f.slice(1));
  if (fs.existsSync(abs)) {
    let size = 0;
    try { size = fs.statSync(abs).size; } catch {}
    files.push({ p: f, s: size });
  }
}

/* ── PAGES: every index.html the build emitted = the complete route list.
   out/pdf/index.html -> "/pdf/" ; out/index.html -> "/".
   This is what fixed the "You are offline" page for menu links like
   PDF Tools: those pages were never in the SEO sitemap. */
const pages = [];
function walkPages(dir, prefix) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const urlPath = prefix + '/' + e.name;
    if (!e.isDirectory()) continue;
    if (fs.existsSync(path.join(full, 'index.html'))) {
      if (urlPath === '/_not-found') continue; /* fallback handles 404s */
      pages.push(urlPath + '/');
    }
    walkPages(full, urlPath);
  }
}
walkPages(OUT, '');
if (fs.existsSync(path.join(OUT, 'index.html'))) pages.push('/');
pages.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

files.sort((a, b) => (a.p < b.p ? -1 : a.p > b.p ? 1 : 0));
const totalBytes = files.reduce((n, f) => n + f.s, 0);

const manifest = {
  generated: new Date().toISOString(),
  count: files.length,
  bytes: totalBytes,
  pages: pages,
  files: files.map((f) => f.p),
};

fs.writeFileSync(
  path.join(OUT, 'asset-manifest.json'),
  JSON.stringify(manifest),
  'utf8'
);

console.log(
  `[asset-manifest] ${files.length} files, ` +
    `${(totalBytes / 1024 / 1024).toFixed(1)} MB, ${pages.length} pages ` +
    `-> out/asset-manifest.json`
);
