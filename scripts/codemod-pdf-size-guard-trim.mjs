#!/usr/bin/env node
/**
 * Trim unused symbols from the pdf-size-guard import in guarded PDF clients.
 * Canonical outcome per file:
 *   import { pdfSizeRejection } from '@/lib/pdf-size-guard';        (single-file tools)
 *   import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';   (batch tools)
 * Both are kept if both are actually used. Strict, idempotent.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync("git status --short | rg '^ ?M' | rg '\\.tsx?$' | awk '{print $2}'", {
  encoding: 'utf8',
})
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

let changed = 0;
for (const path of files) {
  let src = readFileSync(path, 'utf8');
  if (!src.includes("from '@/lib/pdf-size-guard'")) continue;

  const body = src.replace(/^import .*pdf-size-guard.*$/m, '');
  const usesSize = body.includes('pdfSizeRejection(');
  const usesBatch = body.includes('pdfBatchSizeRejection(');

  let symbol;
  if (usesSize && usesBatch) symbol = 'pdfSizeRejection, pdfBatchSizeRejection';
  else if (usesSize) symbol = 'pdfSizeRejection';
  else if (usesBatch) symbol = 'pdfBatchSizeRejection';
  else {
    console.log(`WARN ${path}: guard import present but no usage found — leaving untouched`);
    continue;
  }

  const target = `import { ${symbol} } from '@/lib/pdf-size-guard';`;
  const re = /^import \{[^}]*\} from '@\/lib\/pdf-size-guard';$/m;
  const before = src;
  src = src.replace(re, target);
  if (src !== before) {
    writeFileSync(path, src);
    changed++;
    console.log(`OK    ${path} -> ${symbol}`);
  }
}
console.log(`\ntrimmed=${changed}`);
