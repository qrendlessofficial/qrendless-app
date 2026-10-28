// Task 47: verify the replacement — structure, facts, links, neighbors untouched
const mod = await import('/home/z/my-project/src/lib/blog-post-content.ts');
const posts = mod.BLOG_POST_CONTENT;
const keys = Object.keys(posts);
console.log('post count:', keys.length, keys.length === 51 ? 'OK' : 'FAIL');

const c = posts['free-qr-code-generator'];
if (!c) { console.error('FAIL: entry missing'); process.exit(1); }
console.log('decoded len:', c.length);

let fails = 0;
const ok = (name, cond, detail = '') => { console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name + (detail ? ' | ' + detail : '')); if (!cond) fails++; };

// structure
ok('starts with TOC', c.startsWith('\n<h2>Table of Contents</h2>'));
const h2ids = [...c.matchAll(/<h2 id="([^"]+)">/g)].map(m => m[1]);
const expectedIds = ['intro', 'why-this-guide', 'what-to-look-for', 'free-vs-paid', 'what-can-generate', 'auto-detect', 'how-to-use', 'formats', 'related-tools', 'faq'];
ok('10 h2 ids', h2ids.length === 10, h2ids.join(','));
ok('ids match TOC plan', expectedIds.every(id => h2ids.includes(id)));
const tocHrefs = [...c.matchAll(/<a href="#([a-z-]+)">/g)].map(m => m[1]);
ok('TOC has 10 anchor links', tocHrefs.length === 10, tocHrefs.join(','));
const faqQs = [...c.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]);
ok('11 FAQ h3 questions', faqQs.length === 11, faqQs.length + ' found');
ok('no figure in content', !c.includes('<figure'));

// internal links — must match the ORIGINAL counts exactly (internal linking untouched)
const expectedLinks = {
  '/qr-generator/': 3,
  '/qr-customize/': 7,
  '/bulk-qr/': 2,
  '/qr-scanner/': 2,
  '/qr-decoder/': 1,
  '/qr-enhancer/': 1,
  '/blog/qr-code-error-correction': 2,
  '/blog/is-your-qr-code-secure': 1,
  '/blog/creative-qr-code-designs': 2,
  '/blog/qr-code-converter': 1,
};
const links = [...c.matchAll(/<a href="(\/[^"]+)"(?!#)/g)].map(m => m[1]);
const counts = {};
links.forEach(l => counts[l] = (counts[l] || 0) + 1);
let linksOk = true;
for (const [href, n] of Object.entries(expectedLinks)) {
  if ((counts[href] || 0) !== n) { linksOk = false; console.log('  link mismatch:', href, 'expected', n, 'got', counts[href] || 0); }
}
const extra = Object.keys(counts).filter(h => !(h in expectedLinks));
if (extra.length) { linksOk = false; console.log('  UNEXPECTED hrefs:', extra.join(', ')); }
ok('internal links identical set+counts (20 total)', linksOk && links.length === 20, links.length + ' links');

// facts preserved
for (const marker of ['1,421+', '38 categories', '3840 × 3840', '7,089', '4,296', '2,953', 'EPC-QR', 'Level M', 'Level H', '300 characters', '2cm', 'Aztec', 'Data Matrix', 'PDF417']) {
  ok('fact: ' + marker, c.includes(marker));
}

// no old promo/repetition markers that we deliberately cut
ok('old promo line removed', !c.includes('This is free as in "actually free"'));
ok('old duplicated 4K section removed', !c.includes('id="4k"'));
ok('old use-cases section removed', !c.includes('id="use-cases"'));

// neighbors untouched (markers from live versions)
ok('decoder post untouched', posts['qr-code-decoder'].includes('decode them back'));
ok('converter post untouched', posts['qr-code-converter'].includes('150 event badges'));
ok('wifi post untouched', posts['wifi-qr-code-generator'].length > 5000);
ok('how-qr-codes-work untouched', posts['how-qr-codes-work'].includes('Why I Wrote This Guide'));

console.log(fails === 0 ? '=== ALL CHECKS PASSED ===' : '=== ' + fails + ' CHECKS FAILED ===');
process.exit(fails === 0 ? 0 : 1);
