#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// QREndlessPro — Post-Build: Inject HTML Pages into SW Precache Manifest
// ═══════════════════════════════════════════════════════════════════════════
// After `next build --webpack`, the static export in `out/` contains an
// index.html for every route. But @ducanh2912/next-pwa only precaches the
// start URL ("/") because it scans `public/` before the build generates HTML.
//
// This script:
//   1. Scans `out/` for all index.html files (excluding /_next/)
//   2. Converts file paths to URL paths (respecting trailingSlash: true)
//   3. Computes MD5 revision hashes from file content
//   4. Injects new entries into the precacheAndRoute() array in out/sw.js
//   5. Also updates public/sw.js so the source stays in sync
//
// Run AFTER `next build --webpack` and BEFORE deployment.
// ═══════════════════════════════════════════════════════════════════════════

import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'fs';
import { join, relative, dirname } from 'path';
import { createHash } from 'crypto';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'out');
const SW_PATHS = [
  join(OUT_DIR, 'sw.js'),
  join(ROOT, 'public', 'sw.js'),
];

// ── Pages to EXCLUDE from precache ─────────────────────────────────────────
// These Next.js internal/error pages can cause SW install to fail:
//   /404/       → Next.js 404 page, may return non-200 status during SW install
//   /_not-found/ → Next.js internal not-found route, not user-navigable
// If ANY precache entry fails to fetch during install, the ENTIRE SW install
// fails — so we must only precache pages that reliably return 200.
const EXCLUDE_PATHS = new Set([
  '/404/',
  '/_not-found/',
]);

// ── Helpers ────────────────────────────────────────────────────────────────

function md5(content) {
  return createHash('md5').update(content).digest('hex');
}

/**
 * Recursively find all index.html files under a directory,
 * excluding /_next/ paths.
 */
function findHtmlFiles(dir, basePath = '') {
  const results = [];
  if (!existsSync(dir)) return results;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    const relPath = join(basePath, entry.name);

    if (entry.name === '_next') continue; // Skip Next.js internals

    if (entry.isDirectory()) {
      results.push(...findHtmlFiles(fullPath, relPath));
    } else if (entry.name === 'index.html') {
      results.push({ filePath: fullPath, relDir: basePath });
    }
  }
  return results;
}

/**
 * Convert a relative directory path to a URL path.
 * With trailingSlash: true, URLs look like /about/ not /about
 * Root becomes "/"
 */
function dirToUrlPath(relDir) {
  if (!relDir || relDir === '.') return '/';
  // Normalize: ensure forward slashes, leading slash, trailing slash
  let urlPath = relDir.replace(/\\/g, '/');
  if (!urlPath.startsWith('/')) urlPath = '/' + urlPath;
  if (!urlPath.endsWith('/')) urlPath += '/';
  return urlPath;
}

// ── Main ───────────────────────────────────────────────────────────────────

console.log('🔍 Scanning out/ for HTML pages...');

const htmlFiles = findHtmlFiles(OUT_DIR);
console.log(`   Found ${htmlFiles.length} HTML pages`);

// Build the new precache entries
const newEntries = [];
const existingUrls = new Set();

for (const { filePath, relDir } of htmlFiles) {
  const urlPath = dirToUrlPath(relDir);

  // Skip excluded paths that could block SW install
  if (EXCLUDE_PATHS.has(urlPath)) {
    console.log(`   ⊘ ${urlPath} (excluded — could block SW install)`);
    continue;
  }

  const content = readFileSync(filePath, 'utf-8');
  const revision = md5(content);

  newEntries.push({ url: urlPath, revision });
  console.log(`   + ${urlPath} (rev: ${revision.slice(0, 8)}...)`);
}

if (newEntries.length === 0) {
  console.log('⚠️  No HTML pages found — skipping SW injection');
  process.exit(0);
}

// ── Inject into sw.js ──────────────────────────────────────────────────────

for (const swPath of SW_PATHS) {
  if (!existsSync(swPath)) {
    console.log(`⚠️  ${swPath} not found — skipping`);
    continue;
  }

  let swContent = readFileSync(swPath, 'utf-8');

  // Find the precacheAndRoute call and its manifest array
  // The pattern is: e.precacheAndRoute([{url:"/",revision:"..."},...],{...})
  // We need to add our entries to the array, skipping duplicates.

  // Strategy: Find the first {url:"/ entry in precacheAndRoute and
  // insert our new entries right after the opening bracket, filtering
  // out any that already exist in the manifest.

  // First, collect existing URLs from the manifest
  const existingInManifest = new Set();
  const urlRegex = /url:"([^"]+)"/g;
  let match;
  while ((match = urlRegex.exec(swContent)) !== null) {
    existingInManifest.add(match[1]);
  }

  // Filter out entries that already exist
  const entriesToAdd = newEntries.filter(e => !existingInManifest.has(e.url));

  if (entriesToAdd.length === 0) {
    console.log(`✅ ${swPath} — all HTML pages already in precache`);
    continue;
  }

  // Build the entry strings
  const entryStrings = entriesToAdd.map(
    e => `{url:"${e.url}",revision:"${e.revision}"}`
  );

  // Find the precacheAndRoute([...]) and insert after the first entry
  // We look for: precacheAndRoute([{  (the start of the manifest array)
  const precacheStart = swContent.indexOf('precacheAndRoute([');
  if (precacheStart === -1) {
    console.error(`❌ Could not find precacheAndRoute in ${swPath}`);
    continue;
  }

  // Find the first {url: after precacheAndRoute([
  const firstEntryStart = swContent.indexOf('{url:', precacheStart);
  if (firstEntryStart === -1) {
    console.error(`❌ Could not find first precache entry in ${swPath}`);
    continue;
  }

  // Insert our entries right before the first existing entry
  // This puts them at the beginning of the manifest array
  const insertPos = firstEntryStart;
  const insertStr = entryStrings.join(',') + ',';

  swContent = swContent.slice(0, insertPos) + insertStr + swContent.slice(insertPos);

  writeFileSync(swPath, swContent, 'utf-8');
  console.log(`✅ ${swPath} — injected ${entriesToAdd.length} HTML page(s) into precache`);
}

// ── Summary ────────────────────────────────────────────────────────────────
console.log('');
console.log('📊 Precache Summary:');
console.log(`   HTML pages injected: ${newEntries.length}`);
console.log(`   These pages will now work offline immediately after SW install!`);
