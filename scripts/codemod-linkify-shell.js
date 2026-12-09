#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */
/**
 * codemod-linkify-shell.js — PERF FIX 2026-12-10 ("very lag" part 2)
 *
 * Converts plain internal-navigation <a href="/..."> anchors into next/link
 * <Link> components in the SITE SHELL components (footer, header nav, home
 * grids, hubs, legal content, tool-more nav). Plain anchors force a FULL
 * page reload (MPA) on every click — the remaining "very delay to open any
 * url / tool" after the segment-cache restore. next/link renders the exact
 * same <a href> markup (DOM/SEO/CSS identical) but navigates client-side
 * with prefetch-backed instant SPA transitions.
 *
 * DELIBERATELY SKIPPED (safety rails):
 *   - anchors with target= (external/social) — stay plain <a>
 *   - anchors with download= — stay plain <a>
 *   - href starting with http/https/mailto/tel/# — stay plain <a>
 *   - any file under a tool *Client.tsx (the tools engine is untouched)
 *
 * Usage: node scripts/codemod-linkify-shell.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILES = [
  'src/components/shared/PremiumFooter.tsx',
  'src/components/shared/LegalContent.tsx',
  'src/components/qr/PremiumHomePage.tsx',
  'src/components/qr/PremiumHomeBelowFold.tsx',
  'src/components/shared/SiteNav.tsx',
  'src/components/shared/CategoryHubClient.tsx',
  'src/components/shared/CategoryMarketingSections.tsx',
  'src/components/shared/ToolMoreNav.tsx',
];

function isExternalHref(props) {
  if (/target=/.test(props)) return true;
  if (/download=/.test(props)) return true;
  // href="http... / href='http... / mailto / tel / pure hash
  if (/href\s*=\s*["'`](https?:|mailto:|tel:|#)/i.test(props)) return true;
  // Template literals that interpolate an external URL literal
  if (/href\s*=\s*{\s*`[^`]*https?:/i.test(props)) return true;
  return false;
}

for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    console.log(`[linkify] MISSING ${rel} — skipped`);
    continue;
  }
  let src = fs.readFileSync(file, 'utf8');
  const hadLinkImport = /import\s+Link\s*,?\s*{?[\s\S]{0,0}}?\s*from\s+['"]next\/link['"];?/.test(src) ||
    /import\s+Link\s+from\s+['"]next\/link['"]/.test(src);
  let converted = 0;
  let skipped = 0;

  const out = src.replace(/<a(\s[^>]*)>([\s\S]*?)<\/a>/g, (m, props, children) => {
    if (isExternalHref(props)) {
      skipped += 1;
      return m;
    }
    converted += 1;
    return `<Link${props}>${children}</Link>`;
  });

  if (converted === 0) {
    console.log(`[linkify] ${rel}: 0 conversions (${skipped} external skipped) — unchanged`);
    continue;
  }
  let result = out;
  if (!hadLinkImport) {
    // Insert the Link import right after 'use client'; or after the first import.
    if (/^['"]use client['"];?/m.test(result)) {
      result = result.replace(/(['"]use client['"];?\n)/, `$1\nimport Link from 'next/link';\n`);
    } else {
      result = result.replace(/^(import[^\n]*\n)/m, `import Link from 'next/link';\n$1`);
    }
  }
  fs.writeFileSync(file, result);
  console.log(`[linkify] ${rel}: converted ${converted} anchors -> <Link> (${skipped} external/plain kept)`);
}
console.log('[linkify] done');
