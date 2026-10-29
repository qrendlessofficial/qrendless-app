#!/usr/bin/env node
/**
 * QREndless — P3.1 codemod: flip lucide-react import specifiers to the sprite
 * shim (src/components/shared/sprite-icons.tsx) with byte-identical named
 * exports. Type-only imports stay on 'lucide-react' (zero runtime).
 *
 * Idempotent: files already importing from sprite-icons are skipped.
 * Usage: bun run icons:codemod
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const SHIM = '@/components/shared/sprite-icons';

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.(tsx?|jsx?)$/.test(name)) acc.push(p);
  }
  return acc;
}

const files = walk(SRC);
let changed = 0;
let skippedTypeOnly = 0;
let skippedShim = 0;
const touched = [];

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  if (!src.includes("'lucide-react'")) continue;
  if (src.includes(SHIM)) {
    skippedShim++;
    continue;
  }

  // Rewrite every VALUE import from 'lucide-react'; leave `import type` alone.
  // Handles single-line and multi-line import statements (inline comments and
  // inline `type Foo` specifiers inside braces are preserved verbatim).
  const re = /import\s+(type\s+)?(\{[^}]*\})\s+from\s+'lucide-react'/gs;
  let didChange = false;
  const out = src.replace(re, (full, typeKw, braces) => {
    if (typeKw) {
      skippedTypeOnly++;
      return full; // type-only import — keep on lucide-react (types only)
    }
    didChange = true;
    return `import ${braces} from '${SHIM}'`;
  });

  if (didChange) {
    writeFileSync(file, out);
    changed++;
    touched.push(relative(ROOT, file));
  }
}

console.log(`codemod: ${changed} file(s) rewritten → ${SHIM}`);
if (skippedShim) console.log(`codemod: ${skippedShim} file(s) already on the shim (skipped)`);
if (skippedTypeOnly) console.log(`codemod: ${skippedTypeOnly} type-only import(s) kept on lucide-react`);
if (touched.length) console.log(touched.map((f) => `  - ${f}`).join('\n'));
