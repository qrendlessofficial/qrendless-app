#!/usr/bin/env node
/**
 * QREndless codemod — insert client-side PDF size guards into PDF tool clients.
 *
 * STRICT skip-on-mismatch policy: if a file does not match the expected
 * pattern exactly, it is SKIPPED and reported — never guessed. Any skipped
 * file gets a manual review afterwards.
 *
 * Idempotent: files already containing 'pdf-size-guard' are skipped.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const IMPORT_LINE =
  "import { pdfSizeRejection, pdfBatchSizeRejection } from '@/lib/pdf-size-guard';";

// Rule 3: batch addFiles with the standard `pdfs` filter (25 files)
const RULE_BATCH = [
  'pdf-add-image', 'pdf-add-text', 'pdf-annotate', 'pdf-attachments', 'pdf-booklet',
  'pdf-bookmarks', 'pdf-compressor', 'pdf-crop', 'pdf-extract-pages', 'pdf-form-filler',
  'pdf-form-maker', 'pdf-grayscale', 'pdf-header-footer', 'pdf-image-extract', 'pdf-links',
  'pdf-metadata', 'pdf-ocr', 'pdf-organizer', 'pdf-page-numbers', 'pdf-page-remover',
  'pdf-sign', 'pdf-splitter', 'pdf-to-html', 'pdf-to-jpg', 'pdf-to-markdown',
].map((d) => `src/app/${d}/${d.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('')}Client.tsx`);

// Rule 2a: single-file loaders with `const isPdf = VAR.type === 'application/pdf'`
const RULE_ISPDF = [
  'src/app/pdf-compare/PdfCompareClient.tsx',      // 2 loaders (A + B) — both PDF intakes
  'src/app/pdf-page-reorder/PdfPageReorderClient.tsx',
  'src/app/pdf-redact/PdfRedactClient.tsx',
  'src/app/pdf-rotator/PdfRotatorClient.tsx',
  'src/app/pdf-unlock/PdfUnlockClient.tsx',
  'src/app/pdf-viewer/PdfViewerClient.tsx',
  'src/app/pdf-watermark/PdfWatermarkClient.tsx',
  'src/app/pdf-protect/PdfProtectClient.tsx',
];

// Rule 2b: single-file loaders with inline `!VAR.name.toLowerCase().endsWith('.pdf')`
const RULE_ENDSWITH = [
  'src/app/pdf-background/PdfBackgroundClient.tsx',
  'src/app/pdf-sanitize/PdfSanitizeClient.tsx',
  'src/app/pdf-to-text/PdfToTextClient.tsx',
  'src/app/pdf-to-word/PdfToWordClient.tsx',
  'src/app/pdf-word-count/PdfWordCountClient.tsx',
];

const report = [];
let changed = 0;
let skipped = 0;

function guardBatch(varName) {
  return [
    `    const sizeErr = pdfBatchSizeRejection(${varName});`,
    '    if (sizeErr) {',
    '      setError(sizeErr);',
    '      return;',
    '    }',
  ].join('\n');
}

function guardSingle(varName) {
  return [
    `    const sizeErr = pdfSizeRejection(${varName}.size, ${varName}.name);`,
    '    if (sizeErr) {',
    '      setError(sizeErr);',
    '      return;',
    '    }',
  ].join('\n');
}

function processFile(path, rule) {
  let src;
  try {
    src = readFileSync(path, 'utf8');
  } catch (e) {
    report.push(`MISS  ${path} (file not found)`);
    skipped++;
    return;
  }

  if (src.includes('pdf-size-guard')) {
    report.push(`SKIP  ${path} (already guarded)`);
    skipped++;
    return;
  }

  if (!src.startsWith("'use client';")) {
    report.push(`SKIP  ${path} (no 'use client' header)`);
    skipped++;
    return;
  }
  if (!src.includes('setError')) {
    report.push(`SKIP  ${path} (no setError found)`);
    skipped++;
    return;
  }

  // 1) Insert the import right after the 'use client';\n\n header.
  const headerNeedle = "'use client';\n\n";
  if (!src.startsWith(headerNeedle)) {
    report.push(`SKIP  ${path} (unexpected header spacing)`);
    skipped++;
    return;
  }
  let out = headerNeedle + IMPORT_LINE + '\n' + src.slice(headerNeedle.length);

  // 2) Insert the guard call(s).
  if (rule === 'batch') {
    const needle = '    if (pdfs.length === 0) {';
    const count = out.split(needle).length - 1;
    if (count !== 1) {
      report.push(`SKIP  ${path} (batch anchor count=${count}, need 1)`);
      skipped++;
      return;
    }
    out = out.replace(needle, guardBatch('pdfs') + '\n' + needle);
  } else if (rule === 'ispdf') {
    const re = /^    const isPdf = (\w+)\.type === 'application\/pdf'/gm;
    const matches = [...out.matchAll(re)];
    if (matches.length === 0 || matches.length > 2) {
      report.push(`SKIP  ${path} (isPdf anchor count=${matches.length}, need 1-2)`);
      skipped++;
      return;
    }
    // Insert from last to first so earlier indices stay valid.
    for (const m of matches.reverse()) {
      const varName = m[1];
      out =
        out.slice(0, m.index) +
        guardSingle(varName) +
        '\n' +
        out.slice(m.index);
    }
  } else if (rule === 'endswith') {
    const re = /^    if \(!(\w+)\.name\.toLowerCase\(\)\.endsWith\('\.pdf'\)\) \{/gm;
    const matches = [...out.matchAll(re)];
    if (matches.length !== 1) {
      report.push(`SKIP  ${path} (endswith anchor count=${matches.length}, need 1)`);
      skipped++;
      return;
    }
    const m = matches[0];
    const varName = m[1];
    out = out.slice(0, m.index) + guardSingle(varName) + '\n' + out.slice(m.index);
  }

  writeFileSync(path, out);
  changed++;
  report.push(`OK    ${path}`);
}

for (const p of RULE_BATCH) processFile(p, 'batch');
for (const p of RULE_ISPDF) processFile(p, 'ispdf');
for (const p of RULE_ENDSWITH) processFile(p, 'endswith');

console.log(report.join('\n'));
console.log(`\nchanged=${changed} skipped=${skipped}`);
