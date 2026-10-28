// Task 47: verify replacement — structure, links, figure, facts, neighbors untouched
import { readFileSync } from 'fs';

const SLUG = 'unlimited-free-qr-code-generator';
const mod = await import('/home/z/my-project/src/lib/blog-post-content.ts');
const posts = mod.BLOG_POST_CONTENT;
const keys = Object.keys(posts);
let fails = 0;
const ok = (name, cond, detail = '') => { console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name + (detail ? ' | ' + detail : '')); if (!cond) fails++; };

ok('post count 51', keys.length === 51, String(keys.length));
const c = posts[SLUG];
if (!c) { console.error('entry missing'); process.exit(1); }
console.log('new decoded len:', c.length);

// structure
ok('starts with TOC', c.startsWith('\n<h2>Table of Contents</h2>'));
const h2ids = [...c.matchAll(/<h2 id="([^"]+)">/g)].map(m => m[1]);
const expectedIds = ['intro', 'apart', 'types', 'auto-detect', 'formats', 'browser', 'how-to', 'devices', 'faq'];
ok('9 h2 ids match plan', JSON.stringify(h2ids) === JSON.stringify(expectedIds), h2ids.join(','));
const tocLinks = [...c.matchAll(/<a href="#([a-z-]+)">/g)].map(m => m[1]);
ok('TOC 9 anchor links', JSON.stringify(tocLinks) === JSON.stringify(expectedIds), tocLinks.join(','));
const h3s = [...c.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]);
ok('6 type h3 + 8 FAQ h3 = 14', h3s.length === 14, String(h3s.length));

// figure preserved exactly
const fig = c.match(/<figure[\s\S]*?<\/figure>/);
ok('figure present', !!fig);
ok('figure img src unchanged', !!fig && fig[0].includes('<img src="/blog/' + SLUG + '-content.png"'));
ok('figure in apart section', c.indexOf('</ul>\n<p>Everything is free') < c.indexOf('<figure') && c.indexOf('<figure') < c.indexOf('<h2 id="types">'));

// links — rewrite's link set mapped to real routes, exact counts
const expectedLinks = {
  '/qr-generator/': 2,
  '/qr-customize/': 2,
  '/bulk-qr/': 2,
  '/blog/how-qr-codes-work': 1,
  '/blog/qr-code-error-correction': 1,
};
const links = [...c.matchAll(/<a href="(\/[^"]+)"/g)].map(m => m[1]).filter(h => !h.startsWith('#'));
const counts = {};
links.forEach(l => counts[l] = (counts[l] || 0) + 1);
let linksOk = true;
for (const [href, n] of Object.entries(expectedLinks)) {
  if ((counts[href] || 0) !== n) { linksOk = false; console.log('  mismatch:', href, 'expected', n, 'got', counts[href] || 0); }
}
const extra = Object.keys(counts).filter(h => !(h in expectedLinks));
if (extra.length) { linksOk = false; console.log('  UNEXPECTED hrefs:', extra.join(', ')); }
ok('links = rewrite set mapped to real routes (8 total)', linksOk && links.length === 8, links.length + ' links');
ok('no nonexistent URLs', !c.includes('/qr-customizer/') && !c.includes('/bulk-qr-generator/') && !c.includes('/qr-converter/') && !c.includes('error-correction-explained'));

// placeholder + checklist excluded
ok('placeholder paragraph deleted', !c.includes('REPLACE THIS PARAGRAPH') && !c.includes('['));
ok('publishing checklist excluded', !c.includes('Publishing Checklist') && !c.includes('Rank Math'));

// facts preserved (from the rewrite's claims table)
for (const m of ['1,421+', '38 categories', 'No sign-up', 'browser', 'PNG (4K)', 'WebP', 'Transparent', 'SVG', 'PDF', 'EPS', 'Auto-Detect', 'iPhone, iPad, Android', 'offline', 'Bitcoin addresses']) {
  ok('fact: ' + m, c.includes(m));
}
ok('no fake claims added', !c.includes('REPLACE') && !c.includes('TODO'));

// neighbors untouched
const before = JSON.parse(readFileSync('/home/z/my-project/tmp/blog-content/lengths-before.json', 'utf8'));
let neighborsOk = true;
for (const [k, len] of Object.entries(before)) {
  if (k === SLUG) continue;
  if (posts[k].length !== len) { neighborsOk = false; console.log('  CHANGED:', k, len, '->', posts[k].length); }
}
ok('all 50 other posts byte-identical (length snapshot)', neighborsOk);
ok('decoder marker intact', posts['qr-code-decoder'].startsWith('\n<h2>Table of Contents</h2>\n<ol>\n<li><a href="#intro">Get More Than Just the Cont'));
ok('converter story intact', posts['qr-code-converter'].includes('150 event badges'));

console.log(fails === 0 ? '=== ALL CHECKS PASSED ===' : '=== ' + fails + ' CHECKS FAILED ===');
process.exit(fails === 0 ? 0 : 1);
