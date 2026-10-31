/**
 * TASK B offline metadata simulation — every generator page (SSG output).
 * ─────────────────────────────────────────────────────────────────────────────
 * Simulates the exact generateMetadata() composition of the three generator
 * templates over their full slug universes, using the SAME shared helpers
 * (src/lib/meta-length.ts) and the SAME data sources the build uses:
 *
 *   1. /qr-generator/[category]/[type]/  ← public/type-data.json (1,282 keys)
 *   2. /qr-generator/[category]/         ← category-seo-config   (38 slugs)
 *   3. /barcode-generator/[type]/        ← barcode-catalog       (104 slugs)
 *
 * Measures the way the production gate measures: title/description lengths
 * are counted on the DECODED form (the gate sed-decodes &amp; → &).
 *
 * Run: bun scripts/meta-sim.ts
 * Expected: violations = 0 across all 1,424 pages.
 */
/* eslint-disable no-console -- console output IS the deliverable of this script */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeoDescription, buildSeoTitle } from '../src/lib/meta-length';
import { getCategorySeoBySlug, SEO_CATEGORY_SLUGS } from '../src/lib/category-seo-config';
import { ALL_BARCODE_SLUGS, findBarcodeTypeBySlug, TOTAL_BARCODE_TYPES } from '../src/lib/barcode-catalog';

type MetaRow = { url: string; title: string; description: string };

type TypeDataEntry = {
  cleanName?: string;
  typeName?: string;
  typeDescription?: string;
  categoryName?: string;
};

const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');
const rows: MetaRow[] = [];

// ── 1) /qr-generator/[category]/[type]/ — mirrors generateMetadata ──────────
const typeData: Record<string, TypeDataEntry> = JSON.parse(
  readFileSync(join(process.cwd(), 'public', 'type-data.json'), 'utf-8')
) as Record<string, TypeDataEntry>;

for (const [key, td] of Object.entries(typeData)) {
  const [category = '', type = ''] = key.split('/');
  const n = (td.cleanName || (td.typeName ?? '').replace(/\s+QR$/i, '')).trim();
  const a = /^[AEIOUaeiou]/.test(n) ? 'an' : 'a';
  rows.push({
    url: `/qr-generator/${category}/${type}/`,
    title: buildSeoTitle(`${n} QR Code Generator`, 'Free, No Sign-up'),
    description: buildSeoDescription(
      `Create ${a} ${n} QR code for free. ${td.typeDescription ?? ''} No sign-up, no watermark, 100% browser-based. Part of ${td.categoryName ?? ''} QR codes.`
    ),
  });
}

// ── 2) /qr-generator/[category]/ — mirrors generateMetadata ─────────────────
for (const slug of SEO_CATEGORY_SLUGS) {
  const seo = getCategorySeoBySlug(slug);
  if (!seo) continue;
  rows.push({
    url: `/qr-generator/${slug}/`,
    title: buildSeoTitle(seo.title),
    description: buildSeoDescription(seo.description),
  });
}

// ── 3) /barcode-generator/[type]/ — mirrors generateMetadata ────────────────
for (const slug of ALL_BARCODE_SLUGS) {
  const t = findBarcodeTypeBySlug(slug);
  if (!t) continue;
  rows.push({
    url: `/barcode-generator/${slug}/`,
    title: buildSeoTitle(`Generate ${t.name} Barcodes`, 'Free Online Tool'),
    description: buildSeoDescription(
      `Generate ${t.name} barcodes online for free. ${t.desc} No signup, no watermark. Download PNG or SVG. 100% browser-based. ${TOTAL_BARCODE_TYPES}+ barcode types.`
    ),
  });
}

// ── Report ───────────────────────────────────────────────────────────────────
let violations = 0;
let maxT = 0;
let maxD = 0;
let worstT: MetaRow | null = null;
let worstD: MetaRow | null = null;

for (const r of rows) {
  const t = decodeEntities(r.title).length;
  const d = decodeEntities(r.description).length;
  if (t > maxT) { maxT = t; worstT = r; }
  if (d > maxD) { maxD = d; worstD = r; }
  if (t > 60 || d > 155) {
    violations += 1;
    console.log(`OVER ${r.url} t:${t} d:${d} :: "${r.title}"`);
  }
}

console.log('──────────── TASK B offline simulation ────────────');
console.log(`pages simulated : ${rows.length}`);
console.log(`  qr types      : ${Object.keys(typeData).length}`);
console.log(`  qr categories : ${SEO_CATEGORY_SLUGS.length}`);
console.log(`  barcode types : ${ALL_BARCODE_SLUGS.length}`);
console.log(`violations      : ${violations}`);
console.log(`max title       : ${maxT} chars — ${worstT?.url} → "${worstT?.title}"`);
console.log(`max description : ${maxD} chars — ${worstD?.url}`);
