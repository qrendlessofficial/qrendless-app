// S1 route expansion from real param sources. Run: cd /home/z/my-project && bun audit/scripts/gen-s1.ts
import { readFileSync, writeFileSync } from 'fs';
import { ALL_BARCODE_SLUGS } from '/home/z/my-project/src/lib/barcode-catalog';
import { SEO_CATEGORY_SLUGS } from '/home/z/my-project/src/lib/category-seo-config';
import { BLOG_POSTS } from '/home/z/my-project/src/lib/blog-data';

const A = '/home/z/my-project/audit';
const typeData = JSON.parse(readFileSync('/home/z/my-project/public/type-data.json', 'utf-8'));
const staticRoutes = readFileSync(`${A}/discovery/S1-routes.txt`, 'utf-8').split('\n').filter(Boolean);
const expanded: string[] = [];
for (const r of staticRoutes) {
  if (r.includes('[')) {
    if (r === '/barcode/[type]' || r === '/barcode-generator/[type]') { for (const t of ALL_BARCODE_SLUGS) expanded.push(r.replace('[type]', t)); }
    else if (r === '/qr-generator/[category]' || r === '/qr-customize/[category]' || r === '/bulk-qr/[category]') { for (const c of SEO_CATEGORY_SLUGS) expanded.push(r.replace('[category]', c)); }
    else if (r === '/qr-generator/[category]/[type]') { for (const k of Object.keys(typeData)) expanded.push('/qr-generator/' + k); }
    else if (r === '/blog/[slug]') { for (const p of BLOG_POSTS as any[]) expanded.push('/blog/' + p.slug); }
    else expanded.push(r + ' # UNEXPANDED');
  } else expanded.push(r);
}
const uniq = [...new Set(expanded)].sort();
console.log(JSON.stringify({ barcodeTypes: ALL_BARCODE_SLUGS.length, qrCategories: SEO_CATEGORY_SLUGS.length, qrTypePages: Object.keys(typeData).length, blogPosts: (BLOG_POSTS as any[]).length, total: uniq.length }));
writeFileSync(`${A}/discovery/S1-expanded.txt`, uniq.join('\n') + '\n');
