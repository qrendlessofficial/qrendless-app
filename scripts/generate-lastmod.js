/**
 * Generates public/lastmod-manifest.json — truthful per-SECTION lastmod dates
 * for sitemap.xml (master prompt P4: "emit truthful lastmod for every URL").
 *
 * WHY NOT BUILD DATES: a lastModified identical to the deploy date on every
 * URL is ignored (or distrusted) by Google (SEO audit F5 rationale).
 * WHY GIT DATES: the last commit that touched a section's source files IS
 * the last time that section's rendered content changed — truthful at
 * section granularity, stable across content-free deploys.
 *
 * RUN LOCALLY + COMMIT THE OUTPUT. Deliberately NOT part of the CF Pages
 * build (the build environment must never depend on git history depth).
 * Deterministic output: section dates only — no timestamps, no build ids
 * (same sanitisation spirit as version.json P2).
 *
 * Coverage note: sitemap.ts falls back to NO lastmod for any section missing
 * from the manifest (safe, never wrong) and keeps blog posts on their real
 * per-post publishedAt/updatedAt dates.
 *
 * Usage: node scripts/generate-lastmod.js
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/** Max commit date (normalized ISO-8601 Z) across the given repo paths. */
function lastCommit(paths) {
  let maxT = 0;
  let maxISO = null;
  for (const p of paths) {
    try {
      const out = execSync(`git log -1 --format=%cI -- "${p}"`, {
        cwd: ROOT,
        encoding: 'utf-8',
      }).trim();
      if (!out) continue;
      const t = new Date(out).getTime();
      if (!isNaN(t) && t > maxT) {
        maxT = t;
        maxISO = new Date(t).toISOString();
      }
    } catch {
      /* path untracked or git unavailable — skip this path */
    }
  }
  return maxISO;
}

// Section → source files whose edits change these URLs' rendered content.
const SECTIONS = {
  home: [
    'src/app/page.tsx',
    'src/components/qr/PremiumHomePage.tsx',
    'src/components/qr/AppPageShell.tsx',
    'src/components/shared/ToolSeoContent.tsx',
  ],
  tools: [
    'src/lib/route-config.ts',
    'src/components/shared/ToolSeoContent.tsx',
  ],
  blogIndex: [
    'src/app/blog/page.tsx',
    'src/lib/blog-data.ts',
    'src/lib/blog-data-meta.ts',
  ],
  qrCategories: [
    'src/lib/category-seo-config.ts',
    'src/components/shared/CategoryMarketingSections.tsx',
  ],
  qrTypes: [
    'scripts/generate-type-sitemap.js',
    'src/lib/qr-types.ts',
    'src/app/qr-generator',
  ],
  barcode: [
    'src/lib/barcode-catalog.ts',
    'src/components/shared/BarcodeTypeGuide.tsx',
  ],
  qrCustomize: [
    'src/lib/category-seo-config.ts',
    'src/lib/qr-frame-templates.ts',
  ],
  bulkQr: [
    'src/lib/category-seo-config.ts',
  ],
  utility: [
    'src/lib/route-config.ts',
  ],
};

const manifest = {};
for (const [section, paths] of Object.entries(SECTIONS)) {
  const d = lastCommit(paths);
  if (d) manifest[section] = d;
}

const outPath = path.join(ROOT, 'public', 'lastmod-manifest.json');
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('[lastmod] wrote public/lastmod-manifest.json:');
for (const [k, v] of Object.entries(manifest)) console.log(`  ${k}: ${v}`);
