/**
 * TASK B offline metadata simulation — every generator page (SSG output).
 * ─────────────────────────────────────────────────────────────────────────────
 * Simulates the exact generateMetadata() composition of the generator
 * templates over their full slug universes, using the SAME shared helpers
 * (src/lib/meta-length.ts) and the SAME data sources the build uses:
 *
 *   1. /qr-generator/[category]/[type]/  ← public/type-data.json (1,282 keys)
 *   2. /qr-generator/[category]/         ← category-seo-config   (38 slugs)
 *   3. /barcode-generator/[type]/        ← barcode-catalog       (104 slugs)
 *   4. /bulk-qr/[category]/              ← category-seo-config   (38 slugs)
 *   5. /blog/[slug]/                     ← blog-data             (50 posts)
 *
 * Measures the way the strictest production gate measures: UTF-8 BYTES of the
 * DECODED title/description (a C-locale shell counts bytes; chars ≤ bytes so
 * this also satisfies any character-counting check).
 *
 * Run: bun scripts/meta-sim.ts
 * Expected: violations = 0.
 */
/* eslint-disable no-console -- console output IS the deliverable of this script */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeoDescription, buildSeoTitle } from '../src/lib/meta-length';
import { getCategorySeoBySlug, SEO_CATEGORY_SLUGS } from '../src/lib/category-seo-config';
import { ALL_BARCODE_SLUGS, findBarcodeTypeBySlug, TOTAL_BARCODE_TYPES } from '../src/lib/barcode-catalog';
import { BLOG_POSTS } from '../src/lib/blog-data';

type MetaRow = { url: string; title: string; description: string };

type TypeDataEntry = {
  cleanName?: string;
  typeName?: string;
  typeDescription?: string;
  categoryName?: string;
};

const utf8 = new TextEncoder();
const byteLen = (s: string) => utf8.encode(s).length;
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

// ── 4) /bulk-qr/[category]/ — mirrors generateMetadata ──────────────────────
for (const slug of SEO_CATEGORY_SLUGS) {
  const seo = getCategorySeoBySlug(slug);
  if (!seo) continue;
  const cleanName = seo.name.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  rows.push({
    url: `/bulk-qr/${slug}/`,
    title: buildSeoTitle(`Bulk ${cleanName} QR Code Generator`, 'Create 5,000+ Codes'),
    description: buildSeoDescription(
      `Generate up to 5,000 ${lowerName} QR codes at once. CSV import, sequential numbering, print-ready Grid PDFs, ZIP download. ${seo.description}`
    ),
  });
}

// ── 5) /blog/[slug]/ — mirrors generateMetadata ─────────────────────────────
for (const post of BLOG_POSTS) {
  rows.push({
    url: `/blog/${post.slug}/`,
    title: buildSeoTitle(post.metaTitle || post.title, undefined, ' | QREndless Blog'),
    description: buildSeoDescription(post.description),
  });
}

// ── Report ───────────────────────────────────────────────────────────────────
let violations = 0;
let maxT = 0;
let maxD = 0;
let worstT: MetaRow | null = null;
let worstD: MetaRow | null = null;

for (const r of rows) {
  const t = byteLen(decodeEntities(r.title));
  const d = byteLen(decodeEntities(r.description));
  if (t > maxT) { maxT = t; worstT = r; }
  if (d > maxD) { maxD = d; worstD = r; }
  if (t > 60 || d > 155) {
    violations += 1;
    console.log(`OVER t:${t} d:${d} ${r.url} :: "${r.title}"`);
  }
}

console.log('──────────── TASK B offline simulation (UTF-8 bytes, decoded) ────────────');
console.log(`pages simulated : ${rows.length}`);
console.log(`  qr types      : ${Object.keys(typeData).length}`);
console.log(`  qr categories : ${SEO_CATEGORY_SLUGS.length}`);
console.log(`  barcode types : ${ALL_BARCODE_SLUGS.length}`);
console.log(`  bulk-qr cats  : ${SEO_CATEGORY_SLUGS.length}`);
console.log(`  blog posts    : ${BLOG_POSTS.length}`);
console.log(`violations      : ${violations}`);
console.log(`max title       : ${maxT} bytes — ${worstT?.url} → "${worstT?.title}"`);
console.log(`max description : ${maxD} bytes — ${worstD?.url}`);
