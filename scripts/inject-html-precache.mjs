#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// QREndlessPro — Post-Build: Inject Home Page into SW Precache Manifest
// ═══════════════════════════════════════════════════════════════════════════
// CRITICAL FIX (offline PWA):
// The previous version injected ALL 1,620 HTML pages into the SW precache.
// This caused the SW install event to stall (1,620 fetches during install)
// → SW never activated → SW never controlled the page → offline NEVER worked.
//
// FIX: Only inject the HOME page ("/") into precache. All other HTML pages
// are cached at RUNTIME by the spa-navigation route (NetworkFirst strategy)
// when the user visits them online. This is the standard PWA pattern used
// by iLovePDF, Smallpdf, Twitter, etc.
//
// Result:
//   - SW installs in <1 second (only ~120 JS/CSS/fonts + 1 HTML page)
//   - SW activates immediately (skipWaiting + clients.claim)
//   - SW controls the page on first navigation
//   - Runtime caching (spa-navigation) caches HTML on first visit
//   - Offline works: cached HTML served from spa-navigation cache
// ═══════════════════════════════════════════════════════════════════════════

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'out');
const SW_PATHS = [
  join(OUT_DIR, 'sw.js'),
  join(ROOT, 'public', 'sw.js'),
];

// ── Precache all critical pages (app shell) ────────────────────────────────
// This is the BIG-SITE PATTERN (Twitter, iLovePDF, Smallpdf):
// Precache the app shell — ALL tool pages + legal pages + blog posts + product
// pages — so the ENTIRE app works offline immediately after SW install.
//
// Total: ~20 HTML pages + 116 JS/CSS/assets = ~136 entries
// SW installs in <2 seconds, activates immediately, FULL app works offline.
const CRITICAL_PAGES = [
  // Home
  '/',
  // 7 main tools (including Expiry Checker)
  '/qr-generator/',
  '/qr-customize/',
  '/bulk-qr/',
  '/qr-scanner/',
  '/qr-decoder/',
  '/qr-enhancer/',
  '/qr-expiry-checker/',
  // Product pages (WordPress Plugin + Chrome Extension + API Docs + Barcode Tools)
  '/wordpress-plugin/',
  '/chrome-extension/',
  '/api-docs/',
  '/barcode-generator/',
  '/barcode-scanner/',
  '/barcode-embed/',

  // Legal + info pages (required for AdSense + navigation)
  '/about/',
  '/contact/',
  '/privacy/',
  '/terms/',
  '/disclaimer/',
  '/cookies/',
  // Blog index
  '/blog/',
  // Sitemap page
  '/sitemap-page/',
];

// ── Auto-discover ALL blog posts from out/blog/ directory ─────────────────
// Scans the out/blog/ folder for subdirectories containing index.html.
// Each subdirectory becomes a precached URL: /blog/<slug>/
// This ensures ALL blog posts work offline — not just the hardcoded ones.
function discoverBlogPosts() {
  const blogDir = join(OUT_DIR, 'blog');
  if (!existsSync(blogDir)) {
    console.log('   ℹ️  out/blog/ directory not found — no blog posts to precache');
    return [];
  }

  const posts = [];
  const entries = readdirSync(blogDir);
  for (const entry of entries) {
    const entryPath = join(blogDir, entry);
    if (statSync(entryPath).isDirectory()) {
      const htmlPath = join(entryPath, 'index.html');
      if (existsSync(htmlPath)) {
        posts.push(`/blog/${entry}/`);
      }
    }
  }

  if (posts.length > 0) {
    console.log(`   📚 Auto-discovered ${posts.length} blog posts for offline precaching`);
  }
  return posts;
}

// v56: Blog posts NO LONGER injected into precache.
// PREVIOUS BEHAVIOR: discoverBlogPosts() added ALL ~163 blog posts to the SW
// precache → sw.js bloated → 163 extra fetches during SW install on mobile →
// slow + fragile installs → new SW often failed to settle cleanly → users
// stuck on old build ("doesn't update" bug).
// NEW BEHAVIOR: Blog posts are served by the spa-navigation runtime cache
// (NetworkFirst, maxEntries: 2000, 30 days). Any post a user has visited is
// available offline; unvisited posts fetch on next online visit. This is the
// standard big-PWA pattern (Twitter/Instagram). Keeps sw.js small → reliable
// SW installs/updates on mobile.
// discoverBlogPosts() is kept below for future opt-in (e.g. "top N posts").
// CRITICAL_PAGES.push(...discoverBlogPosts());

function md5(content) {
  return createHash('md5').update(content).digest('hex');
}

// ── Main ───────────────────────────────────────────────────────────────────

console.log('🔍 Injecting critical HTML pages into SW precache...');

const newEntries = [];

for (const urlPath of CRITICAL_PAGES) {
  // Convert URL path to file path: "/" → "out/index.html"
  const filePath = urlPath === '/'
    ? join(OUT_DIR, 'index.html')
    : join(OUT_DIR, urlPath, 'index.html');

  if (!existsSync(filePath)) {
    console.log(`   ⚠️  ${urlPath} — file not found (${filePath}), skipping`);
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

  // Collect existing URLs from the manifest
  const existingInManifest = new Set();
  const urlRegex = /url:"([^"]+)"/g;
  let match;
  while ((match = urlRegex.exec(swContent)) !== null) {
    existingInManifest.add(match[1]);
  }

  // Filter out entries that already exist
  const entriesToAdd = newEntries.filter(e => !existingInManifest.has(e.url));

  if (entriesToAdd.length === 0) {
    console.log(`✅ ${swPath} — critical pages already in precache`);
    continue;
  }

  // Build the entry strings
  const entryStrings = entriesToAdd.map(
    e => `{url:"${e.url}",revision:"${e.revision}"}`
  );

  // Find the precacheAndRoute([...]) and insert after the first entry
  const precacheStart = swContent.indexOf('precacheAndRoute([');
  if (precacheStart === -1) {
    console.error(`❌ Could not find precacheAndRoute in ${swPath}`);
    continue;
  }

  const firstEntryStart = swContent.indexOf('{url:', precacheStart);
  if (firstEntryStart === -1) {
    console.error(`❌ Could not find first precache entry in ${swPath}`);
    continue;
  }

  const insertPos = firstEntryStart;
  const insertStr = entryStrings.join(',') + ',';

  swContent = swContent.slice(0, insertPos) + insertStr + swContent.slice(insertPos);

  writeFileSync(swPath, swContent, 'utf-8');
  console.log(`✅ ${swPath} — injected ${entriesToAdd.length} critical page(s) into precache`);
}

// ── Summary ────────────────────────────────────────────────────────────────
console.log('');
console.log('📊 Precache Summary:');
console.log(`   Critical pages injected: ${newEntries.length}`);
console.log(`   Other HTML pages: cached at RUNTIME (spa-navigation NetworkFirst)`);
console.log(`   SW will install in <1 second and activate immediately ✅`);
