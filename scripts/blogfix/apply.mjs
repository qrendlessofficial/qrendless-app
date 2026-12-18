// Apply exact-match replacements to a blog post with occurrence-count assertions.
// Usage: node scripts/blogfix/apply.mjs <slug> <pairs.json> <outFile>
// pairs.json: [[old, new, expectedCount?], ...]  (expectedCount defaults to 1)
import fs from 'fs';
import { readSrc, extractPost } from './lib.mjs';
const [, , slug, pairsFile, outFile] = process.argv;
const pairs = JSON.parse(fs.readFileSync(pairsFile, 'utf8'));
let html = extractPost(readSrc(), slug);
if (html == null) { console.error('slug not found: ' + slug); process.exit(1); }
for (const p of pairs) {
  const [o, n, want] = p;
  const c = html.split(o).length - 1;
  const w = want ?? 1;
  if (c !== w) { console.error('ABORT ' + slug + ': expected ' + w + ' got ' + c + ' occurrences of ' + JSON.stringify(o.slice(0, 70))); process.exit(1); }
  html = html.split(o).join(n);
}
fs.writeFileSync(outFile, html);
console.log('APPLIED ' + pairs.length + ' pairs OK -> ' + outFile);
