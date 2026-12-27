// Replace all hard offset "extra" shadows with soft safe ones. Exact strings only.
import fs from 'fs';
import path from 'path';

const ROOT = '/home/z/my-project/src';

// ordered map: exact literal -> replacement
const MAP = [
  // Floating action buttons (PDF tools, lg:hidden FAB)
  ['shadow-[3px_3px_0_0_rgba(25,28,35,0.5)]', 'shadow-lg'],
  // PDF page cards + small chips/buttons
  ['shadow-[3px_3px_0_0_rgba(25,28,35,0.25)]', 'shadow-sm'],
  ['hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]', 'hover:shadow-md'],
  ['hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]', 'hover:shadow-md'],
  ['shadow-[2px_2px_0_0_rgba(25,28,35,0.25)]', 'shadow-sm'],
  ['hover:shadow-[6px_6px_0_0_rgba(25,28,35,0.24)]', 'hover:shadow-md'],
  // Dropzones (image / pdf / inline copies)
  ['shadow-[5px_5px_0_0_rgba(25,28,35,0.16)]', 'shadow-sm'],
  ['shadow-[4px_4px_0_0_rgba(25,28,35,0.12)]', 'shadow-sm'],
  ['shadow-[6px_6px_0_0_color-mix(in_oklab,var(--primary)_35%,transparent)]', 'shadow-md'],
  // Active nav pills / drawer items — flat is correct (bg-primary gives depth)
  ['shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_70%,transparent)]', ''],
  // PDF workspace button + card
  ['shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_70%,transparent)]', 'shadow-sm'],
  ['hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_70%,transparent)]', 'hover:shadow-md'],
  // Primary CTA pills in splitter/merger
  ['shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]', 'shadow-sm'],
  ['hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]', 'hover:shadow-md'],
];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.tsx')) yield p;
  }
}

let fileCount = 0;
const perPattern = new Map(MAP.map(([k]) => [k, 0]));
for (const file of walk(ROOT)) {
  let src = fs.readFileSync(file, 'utf8');
  let changed = false;
  for (const [from, to] of MAP) {
    let idx = 0;
    while ((idx = src.indexOf(from, idx)) !== -1) {
      src = src.slice(0, idx) + to + src.slice(idx + from.length);
      idx += to.length;
      changed = true;
      perPattern.set(from, (perPattern.get(from) || 0) + 1);
    }
  }
  if (changed) {
    fs.writeFileSync(file, src);
    fileCount++;
    console.log('fixed:', path.relative(ROOT, file));
  }
}
console.log('--- files changed:', fileCount);
for (const [k, v] of perPattern) console.log(v, 'x', k.slice(0, 60));
