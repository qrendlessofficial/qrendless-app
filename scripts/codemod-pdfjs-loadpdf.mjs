#!/usr/bin/env node
/**
 * Codemod — route every pdf.js dynamic import through the central loader.
 *
 * Walks src/ recursively for .ts/.tsx files containing
 * `import('pdfjs-dist')` or `import("pdfjs-dist")` and:
 *   1. Replaces every `await import('pdfjs-dist')` with `await loadPdfjs()`.
 *   2. Removes workerSrc assignment lines (self-contained if-blocks, bare
 *      assignment lines, and one-line `if (...) x.workerSrc = '...';`).
 *   3. Adds `import { loadPdfjs } from '@/lib/pdfjs';` after the last
 *      top-of-file import line (first 80 lines), unless already imported.
 *
 * Skips: src/lib/pdfjs.ts (the loader itself) and src/app/pdf-viewer/ +
 * src/app/pdf-edit/ (owned by another task).
 *
 * Plain fs, zero deps. Run: bun scripts/codemod-pdfjs-loadpdf.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const SKIP_PATH_PARTS = ['/src/app/pdf-viewer/', '/src/app/pdf-edit/'];
const SKIP_FILES = new Set([path.join(SRC, 'lib', 'pdfjs.ts')]);
const IMPORT_LINE = "import { loadPdfjs } from '@/lib/pdfjs';";

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
}
walk(SRC);
files.sort();

const changed = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  if (SKIP_FILES.has(file)) continue;
  if (SKIP_PATH_PARTS.some((p) => file.replaceAll('\\', '/').includes(p))) continue;

  let src = fs.readFileSync(file, 'utf8');
  if (!src.includes("import('pdfjs-dist')") && !src.includes('import("pdfjs-dist")')) continue;

  const report = { path: rel, replaced: 0, removedIfBlocks: 0, removedAssignLines: 0, importAdded: false, review: [] };

  // ── 1. Replace awaited dynamic imports with the central loader ──────────────
  src = src.replace(/await import\((['"])pdfjs-dist\1\)/g, () => {
    report.replaced++;
    return 'await loadPdfjs()';
  });

  // ── 2. Remove workerSrc assignment lines (line-based, exact shapes) ─────────
  const lines = src.split('\n');
  const out = [];
  const isAssignLine = (t) => /^.*\.GlobalWorkerOptions\.workerSrc\s*=\s*(['"])[^'"]*\1;\s*$/.test(t);
  const isIfOpen = (t) => /^if \(\w+\.GlobalWorkerOptions\) \{$/.test(t);
  const isInnerAssign = (t) => /^\w+\.GlobalWorkerOptions\.workerSrc\s*=\s*(['"])[^'"]*\1;\s*$/.test(t);

  let keepAssignNext = false; // safety: never strip the inner line of an unmatched if-block
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (isIfOpen(t)) {
      const inner = (lines[i + 1] ?? '').trim();
      const close = (lines[i + 2] ?? '').trim();
      const ident = /^if \((\w+)\.GlobalWorkerOptions\) \{$/.exec(t)?.[1];
      if (ident && close === '}' && new RegExp(`^${ident}\\.GlobalWorkerOptions\\.workerSrc\\s*=\\s*(['"])[^'"]*\\1;\\s*$`).test(inner)) {
        i += 2; // drop opening + inner assignment + closing brace (newlines go too)
        report.removedIfBlocks++;
        continue;
      }
      keepAssignNext = true; // shape not recognized — keep everything, flag for review
      report.review.push(`line ${i + 1}: unrecognized workerSrc if-block left in place`);
      out.push(lines[i]);
      continue;
    }
    if (keepAssignNext && isInnerAssign(t)) {
      keepAssignNext = false;
      report.review.push(`line ${i + 1}: workerSrc assignment left in place (inside unmatched if-block)`);
      out.push(lines[i]);
      continue;
    }
    if (!keepAssignNext && isAssignLine(t)) {
      report.removedAssignLines++;
      continue; // bare assignment line or one-line `if (...) x.workerSrc = '...';`
    }
    out.push(lines[i]);
  }
  src = out.join('\n');

  // ── 3. Insert the central-loader import ─────────────────────────────────────
  if (!/from ['"]@\/lib\/pdfjs['"]/.test(src)) {
    const scanEnd = Math.min(80, lines.length === 0 ? 0 : out.length);
    let lastImportIdx = -1;
    for (let i = 0; i < scanEnd; i++) {
      const t = out[i].trim();
      if (/^import\b/.test(t) || /^\} from /.test(t)) lastImportIdx = i;
    }
    let insertAt;
    if (lastImportIdx >= 0) {
      // Guard: if the last "import" line is an unclosed multiline opening
      // (`import {` with the `} from '...';` further down), insert after THAT.
      let idx = lastImportIdx;
      while (/^import\b/.test(out[idx].trim()) && /\{\s*$/.test(out[idx].trim())) {
        let j = idx + 1;
        while (j < out.length && !/^\} from /.test(out[j].trim())) j++;
        if (j >= out.length) break; // malformed beyond repair — leave idx as-is
        idx = j;
      }
      insertAt = idx + 1;
    } else {
      // No top-of-file imports: insert after the leading comment/blank block,
      // but keep a leading "use client" directive first if present.
      let i = 0;
      const isCommentOrBlank = (t) => t === '' || t.startsWith('/*') || t.startsWith('*') || t.startsWith('*/') || t.startsWith('//');
      while (i < out.length && isCommentOrBlank(out[i].trim())) i++;
      if (/^['"]use client['"];?$/.test(out[0]?.trim() ?? '')) i = 1;
      insertAt = i;
    }
    out.splice(insertAt, 0, IMPORT_LINE);
    report.importAdded = true;
  } else {
    report.review.push('already imports @/lib/pdfjs — import not duplicated');
  }

  fs.writeFileSync(file, out.join('\n'));
  changed.push(report);
}

// ── Per-file change report ─────────────────────────────────────────────────────
console.log('── Codemod report ──────────────────────────────────────────────');
for (const r of changed) {
  const bits = [];
  bits.push(`replaced=${r.replaced} await-import(s)`);
  if (r.removedIfBlocks) bits.push(`removed ${r.removedIfBlocks} workerSrc if-block(s)`);
  if (r.removedAssignLines) bits.push(`removed ${r.removedAssignLines} workerSrc line(s)`);
  bits.push(r.importAdded ? 'import added' : 'import already present');
  if (r.review.length) bits.push(`REVIEW: ${r.review.join(' | ')}`);
  console.log(`${r.path}: ${bits.join('; ')}`);
}
console.log('────────────────────────────────────────────────────────────────');
console.log(`files changed: ${changed.length}`);

const untouchedWithImport = files.filter(
  (f) =>
    !SKIP_FILES.has(f) &&
    !SKIP_PATH_PARTS.some((p) => f.replaceAll('\\', '/').includes(p)) &&
    (fs.readFileSync(f, 'utf8').includes("import('pdfjs-dist')") || fs.readFileSync(f, 'utf8').includes('import("pdfjs-dist")')),
);
if (untouchedWithImport.length) {
  console.log('files still containing raw import(…pdfjs-dist…):');
  for (const f of untouchedWithImport) console.log(`  ${path.relative(ROOT, f)}`);
}
