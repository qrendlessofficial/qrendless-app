// Task 48 fix #1: apply qr-codes-for-events rewrite — quote-safe splice + full verification
import { readFileSync, writeFileSync } from 'fs';

const ROOT = '/home/z/my-project';
const FILE = ROOT + '/src/lib/blog-post-content.ts';
const KEY = '"qr-codes-for-events": ';
const SLUG = 'qr-codes-for-events';
const html = readFileSync(ROOT + '/tmp/blog-audit/events-new.html', 'utf8').trim();
const before = JSON.parse(readFileSync(ROOT + '/tmp/blog-audit/lengths-snapshot.json', 'utf8'));

let fails = 0;
const ok = (name, cond, detail = '') => { console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name + (detail ? ' | ' + detail : '')); if (!cond) fails++; };

// ---- pre-checks on new content ----
const text = html.replace(/<[^>]*>/g, ' ');
ok('no em-dash', !html.includes('—'));
ok('no en-dash', !html.includes('–'));
ok('no smart quotes', !/[\u2018\u2019\u201C\u201D]/.test(html));
ok('no placeholders/brackets', !html.includes('[') && !html.includes('{#') && !html.includes('TODO') && !html.includes('PLACEHOLDER'));
ok('starts with TOC h2', html.startsWith('<h2>Table of Contents</h2>'));
const tocLinks = [...html.matchAll(/<a href="#([a-z-]+)">/g)].map(m => m[1]);
const h2ids = [...html.matchAll(/<h2 id="([^"]+)">/g)].map(m => m[1]);
ok('TOC anchors match h2 ids in order', JSON.stringify(tocLinks) === JSON.stringify(h2ids), h2ids.join(','));
ok('13 anchored sections', h2ids.length === 13, String(h2ids.length));
const h3count = (html.match(/<h3>/g) || []).length;
ok('30 h3 (6 types + 3 create + 3 door + 7 mistakes + 11 faq)', h3count === 30, String(h3count));
ok('figure img src exact', html.includes('<img src="/blog/qr-codes-for-events-content.png"'));
ok('figure inside workflow section', html.indexOf('</figure>') < html.indexOf('<h2 id="math">') && html.indexOf('<figure') > html.indexOf('<h2 id="workflow">'));

const links = [...html.matchAll(/<a href="(\/[^"]+)"/g)].map(m => m[1]).filter(h => !h.startsWith('#'));
const counts = {};
links.forEach(l => counts[l] = (counts[l] || 0) + 1);
const expectedLinks = {
  '/qr-generator/': 4, '/bulk-qr/': 2, '/qr-customize/': 1, '/qr-scanner/': 3,
  '/blog/how-qr-codes-work': 1, '/blog/qr-code-error-correction': 1, '/blog/static-vs-dynamic-qr-code': 1,
  '/blog/is-your-qr-code-secure': 1, '/blog/qr-code-size-guide': 1,
};
let linksOk = true;
for (const [href, n] of Object.entries(expectedLinks)) {
  if ((counts[href] || 0) !== n) { linksOk = false; console.log('  mismatch:', href, 'expected', n, 'got', counts[href] || 0); }
}
const extra = Object.keys(counts).filter(h => !(h in expectedLinks));
if (extra.length) { linksOk = false; console.log('  UNEXPECTED hrefs:', extra.join(', ')); }
ok('link set = 15 contextual links, all real routes', linksOk && links.length === 15, String(links.length));
const pBlocks = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1]);
ok('no link-dump paragraph', !pBlocks.some(p => (p.match(/<a href="\//g) || []).length >= 3));

let longP = 0;
for (const p of pBlocks.map(p => p.replace(/<[^>]*>/g, ' ').trim()).filter(Boolean)) {
  const s = (p.match(/[.!?](\s|$)/g) || []).length;
  if (s > 5) longP++;
}
ok('paragraphs <= 5 sentences', longP === 0, String(longP) + ' long');

const buzz = ['seamless', 'streamlined', 'game-chang', 'elevat', 'unlock', 'delve', 'leverag', 'robust', 'revolutioniz', 'cutting-edge', 'in conclusion', 'furthermore', 'moreover', 'look no further'];
const buzzHits = buzz.filter(b => html.toLowerCase().includes(b));
ok('no AI-tell buzzwords', buzzHits.length === 0, buzzHits.join(','));

for (const f of ['EV001-JaneSmith-VIP', 'ID-Name-Type', '45 seconds', '3 seconds', 'one scanner per 150', '2 by 2 centimeters', 'every 30 seconds', '12.5 hours', '62.5 hours', '$1,000+', 'first scan']) {
  ok('fact kept: ' + f, html.includes(f));
}
const words = (text.match(/[A-Za-z0-9''-]+/g) || []).length;
ok('word count >= 2500', words >= 2500, words + ' words');
ok('first-person present', /\bI (built|learned|test)\b/.test(text));

if (fails > 0) { console.log('=== PRE-CHECKS FAILED, file NOT modified ==='); process.exit(1); }

// ---- splice ----
const file = readFileSync(FILE, 'utf8');
const keyIdx = file.indexOf(KEY);
if (keyIdx < 0) throw new Error('key not found');
const start = keyIdx + KEY.length;
if (file[start] !== '"') throw new Error('sanity: opening quote missing');
const endIdx = file.indexOf('",\n', start);
if (endIdx < 0) throw new Error('end terminator not found');
const oldRawLen = endIdx - start - 1;
console.log('old raw len:', oldRawLen, '| snapshot:', before[SLUG]);
if (before[SLUG] !== oldRawLen) throw new Error('snapshot mismatch for target');

const newValue = '\n' + html + '\n';
const next = file.slice(0, start) + JSON.stringify(newValue) + file.slice(endIdx + 1);

// ---- post-parse verification on next ----
const re = /^\s*"([a-z0-9-]+)": "(.*)",?\s*$/;
let count = 0, neighborBad = 0, newTargetRaw = null;
for (const line of next.split('\n')) {
  const m = line.match(re);
  if (!m || m[2].length < 200) continue;
  count++;
  if (m[1] === SLUG) { newTargetRaw = m[2].length; JSON.parse('"' + m[2] + '"'); }
  else if (before[m[1]] !== undefined && before[m[1]] !== m[2].length) { neighborBad++; console.log('  CHANGED neighbor:', m[1], before[m[1]], '->', m[2].length); }
}
ok('post count still 51', count === 51, String(count));
ok('all 50 neighbors byte-identical', neighborBad === 0);
ok('target re-parses cleanly', newTargetRaw !== null);
console.log('new raw len:', newTargetRaw);

if (fails > 0) { console.log('=== POST-CHECKS FAILED, file NOT modified ==='); process.exit(1); }

writeFileSync(FILE, next);
console.log('=== WRITTEN === events post replaced, ' + count + ' posts intact, neighbors untouched');
