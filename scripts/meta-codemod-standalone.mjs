/* PR-A.3 codemod — cap <title>/<meta description> (incl. og/twitter mirrors)
 * on the 97 standalone tool pages still over 60/155 in production.
 * Wraps every `title:`/`description:` STRING LITERAL inside the static
 * `export const metadata: Metadata = { … };` block with the shipped helpers
 * buildSeoTitle / buildSeoDescription (src/lib/meta-length.ts) — the exact
 * logic already live for 1,513 generator pages. Metadata only: on-page copy,
 * JSON-LD and canonicals untouched. Idempotent (re-run = no-op). */
/* eslint-disable no-console */
import { readFileSync, writeFileSync } from 'node:fs';

const slugs = readFileSync('/tmp/offenders.txt', 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

const IMPORT = "import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';\n";

let changed = 0;
const problems = [];

for (const slug of slugs) {
  const path = `src/app/${slug}/page.tsx`;
  let src;
  try {
    src = readFileSync(path, 'utf8');
  } catch {
    problems.push(`MISSING FILE ${path}`);
    continue;
  }

  const startMatch = src.match(/^export const metadata: Metadata = \{$/m);
  if (!startMatch) {
    problems.push(`NO STATIC METADATA BLOCK ${slug}`);
    continue;
  }
  const startIdx = startMatch.index;
  const closeRel = src.slice(startIdx).search(/^};$/m);
  if (closeRel < 0) {
    problems.push(`NO BLOCK CLOSE ${slug}`);
    continue;
  }
  const closeIdx = startIdx + closeRel;
  const block = src.slice(startIdx, closeIdx);

  let wraps = 0;
  const wrappedBlock = block.replace(
    /\b(title|description):(\s+)(['"])((?:[^\\]|\\.)*?)\3/g,
    (_m, key, _ws, q, content) => {
      wraps++;
      // PR-A.4: strip a trailing brand from title inputs — the helper
      // re-appends it when it fits, so keeping it double-counts and drops
      // the benefit clause. Descriptions never end with the brand.
      const clean = key === 'title' ? content.replace(/ *\| *QREndless *$/, '') : content;
      const fn = key === 'title' ? 'buildSeoTitle' : 'buildSeoDescription';
      return `${key}: ${fn}(${q}${clean}${q})`;
    }
  );

  if (wraps === 0) {
    problems.push(`NO STRING LITERALS WRAPPED ${slug}`);
    continue;
  }

  let out;
  if (src.includes("from '@/lib/meta-length'")) {
    out = src.slice(0, startIdx) + wrappedBlock + src.slice(closeIdx);
  } else {
    // Insert the helper import directly above the metadata export.
    const before = src.slice(0, startIdx);
    const sep = before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    out = before + sep + IMPORT + '\n' + wrappedBlock + src.slice(closeIdx);
  }

  if (out !== src) {
    writeFileSync(path, out);
    changed++;
    console.log(`wrapped ${wraps} literal(s): ${slug}`);
  }
}

console.log('──');
console.log(`files changed: ${changed}/${slugs.length}`);
if (problems.length) {
  console.log('PROBLEMS (need manual attention):');
  for (const p of problems) console.log('  ' + p);
  process.exit(1);
}
console.log('CODEMOD OK');
