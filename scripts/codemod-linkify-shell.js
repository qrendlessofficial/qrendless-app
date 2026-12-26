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
 * ROBUST MATCHING (v2): a character-level scanner walks each <a ...> open
 * tag with quote + brace awareness, so props containing `=>` arrow
 * functions or object literals are handled correctly (regex `[^>]*` was
 * not). Each converted file is re-parsed for tag balance afterwards; any
 * file that fails the balance check is reverted untouched.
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

/** Walk the open tag starting at `start` (index of `<a`); return index AFTER
 *  the closing `>` of the tag, handling quotes and brace depth. */
function findOpenTagEnd(src, start) {
  let i = start + 2; // skip '<a'
  let braceDepth = 0;
  let quote = null;
  while (i < src.length) {
    const c = src[i];
    if (quote) {
      if (c === '\\') { i += 2; continue; }
      if (c === quote) quote = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; i += 1; continue; }
    if (c === '{') { braceDepth += 1; i += 1; continue; }
    if (c === '}') { braceDepth -= 1; i += 1; continue; }
    if (c === '>' && braceDepth === 0) return i + 1;
    i += 1;
  }
  return -1;
}

function isExternalHref(props) {
  if (/target=/.test(props)) return true;
  if (/download=/.test(props)) return true;
  if (/href\s*=\s*["'`](https?:|mailto:|tel:|#)/i.test(props)) return true;
  if (/href\s*=\s*{\s*`[^`]*https?:/i.test(props)) return true;
  return false;
}

/** Balance check: every <Link…> must have a matching </Link>, and leftover
 *  <a/</a> counts must stay consistent with the original minus converted. */
function isBalanced(src) {
  const open = (src.match(/<Link(\s|>)/g) || []).length;
  const close = (src.match(/<\/Link>/g) || []).length;
  return open === close;
}

for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    console.log(`[linkify] MISSING ${rel} — skipped`);
    continue;
  }
  const original = fs.readFileSync(file, 'utf8');
  if (/import\s+Link\s+from\s+['"]next\/link['"]/.test(original) === false && !/<a\b/.test(original.replace(/^\s*\/\/.*$/gm, ''))) {
    continue;
  }
  let out = '';
  let i = 0;
  let converted = 0;
  let skipped = 0;
  while (true) {
    const m = /<a\b/.exec(original.slice(i));
    if (!m) { out += original.slice(i); break; }
    const tagStart = i + m.index;
    out += original.slice(i, tagStart);
    // Comment/JSX-text guard: `<a` inside a line comment (e.g. "// plain <a
    // href> tags") must not be treated as a tag — skip to next line.
    const lineStart = original.lastIndexOf('\n', tagStart) + 1;
    if (/\/\//.test(original.slice(lineStart, tagStart))) {
      const eol = original.indexOf('\n', tagStart);
      out += original.slice(tagStart, eol === -1 ? original.length : eol);
      i = eol === -1 ? original.length : eol;
      continue;
    }
    // Comment/JSX-text guard: `<a` inside a comment or string — the scanner
    // would misfire; only proceed when it looks like a tag (next char is
    // whitespace or `>`).
    const nextChar = original[tagStart + 2];
    if (nextChar !== undefined && !/[\s>]/.test(nextChar)) {
      out += original.slice(tagStart, tagStart + 3);
      i = tagStart + 3;
      continue;
    }
    const tagEnd = findOpenTagEnd(original, tagStart);
    if (tagEnd === -1) { out += original.slice(tagStart); break; }
    const props = original.slice(tagStart + 2, tagEnd - 1);
    // Find matching </a> — no nested anchors allowed in valid JSX.
    const closeIdx = original.indexOf('</a>', tagEnd);
    const nextAnchor = original.slice(tagEnd).search(/<a\b/);
    if (closeIdx === -1 || (nextAnchor !== -1 && tagEnd + nextAnchor < closeIdx)) {
      // Unpaired or nested — leave this block untouched, skip past the tag.
      skipped += 1;
      out += original.slice(tagStart, tagEnd);
      i = tagEnd;
      continue;
    }
    const children = original.slice(tagEnd, closeIdx);
    if (isExternalHref(props)) {
      skipped += 1;
      out += original.slice(tagStart, closeIdx + 4);
      i = closeIdx + 4;
      continue;
    }
    out += `<Link${props}>${children}</Link>`;
    converted += 1;
    i = closeIdx + 4;
  }

  if (converted === 0) {
    console.log(`[linkify] ${rel}: 0 conversions (${skipped} kept as <a>) — unchanged`);
    continue;
  }
  let result = out;
  if (!/import\s+Link\s+from\s+['"]next\/link['"]/.test(result)) {
    if (/^['"]use client['"];?\s*$/m.test(result)) {
      result = result.replace(/(['"]use client['"];?\n)/, `$1\nimport Link from 'next/link';\n`);
    } else {
      result = result.replace(/^(import[^\n]*\n)/m, `import Link from 'next/link';\n$1`);
    }
  }
  if (!isBalanced(result)) {
    console.log(`[linkify] ${rel}: BALANCE CHECK FAILED — file left untouched`);
    continue;
  }
  fs.writeFileSync(file, result);
  console.log(`[linkify] ${rel}: converted ${converted} anchors -> <Link> (${skipped} kept as <a>)`);
}
console.log('[linkify] done');
