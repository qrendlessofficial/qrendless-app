/* PR-A.4 second pass — strip trailing ' | QREndless' from buildSeoTitle(...)
 * input literals on the 97 PR-A.3 pages. The helper re-appends the brand
 * itself when it fits, so keeping it in the INPUT double-counts it and
 * forces the benefit clause to be dropped (55/97 titles lost a fittable
 * benefit). After the strip, candidate 2 '{keyword} — {benefit}' can win.
 * Descriptions untouched. Idempotent. */
/* eslint-disable no-console */
import { readFileSync, writeFileSync } from 'node:fs';

const slugs = readFileSync('/tmp/offenders.txt', 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

let changed = 0;
let strips = 0;
for (const slug of slugs) {
  const path = `src/app/${slug}/page.tsx`;
  const src = readFileSync(path, 'utf8');
  const out = src.replace(
    /\bbuildSeoTitle\((['"])((?:[^\\]|\\.)*?) *\| *QREndless *\1\)/g,
    (_m, q, content) => {
      strips++;
      return `buildSeoTitle(${q}${content}${q})`;
    }
  );
  if (out !== src) {
    writeFileSync(path, out);
    changed++;
  }
}
console.log(`files changed: ${changed}/${slugs.length}   brand strips: ${strips}`);
console.log('BRANDSTRIP OK');
