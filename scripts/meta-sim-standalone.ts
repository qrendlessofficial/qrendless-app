/* PR-A.3 offline sim: extract every buildSeoTitle/buildSeoDescription literal
 * from the 97 codemodded files, run them through the REAL helpers, and
 * verify every output ≤ 60 / 155 UTF-8 bytes. Exit 0 = PASS. */
/* eslint-disable no-console */
import { readFileSync } from 'node:fs';
import { buildSeoTitle, buildSeoDescription } from '../src/lib/meta-length';

const slugs = readFileSync('/tmp/offenders.txt', 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

const enc = new TextEncoder();
let nT = 0, nD = 0, maxT = 0, maxD = 0;
const bad = [];

for (const slug of slugs) {
  const src = readFileSync(`src/app/${slug}/page.tsx`, 'utf8');
  for (const m of src.matchAll(/\bbuildSeoTitle\((['"])((?:[^\\]|\\.)*?)\1\)/g)) {
    const out = buildSeoTitle(m[2]);
    const len = enc.encode(out).length;
    nT++; if (len > maxT) maxT = len;
    if (len > 60) bad.push(`title ${len}B ${slug}: ${out}`);
  }
  for (const m of src.matchAll(/\bbuildSeoDescription\((['"])((?:[^\\]|\\.)*?)\1\)/g)) {
    const out = buildSeoDescription(m[2]);
    const len = enc.encode(out).length;
    nD++; if (len > maxD) maxD = len;
    if (len > 155) bad.push(`desc ${len}B ${slug}: ${out}`);
  }
}

console.log(`titles evaluated: ${nT}   descriptions evaluated: ${nD}`);
console.log(`max title bytes: ${maxT}/60   max desc bytes: ${maxD}/155`);
if (bad.length) {
  console.log('VIOLATIONS:');
  bad.forEach((b) => console.log('  ' + b));
  process.exit(1);
}
console.log('PR-A.3 OFFLINE SIM PASS — 0 violations');
