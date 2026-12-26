// E2E_06 verifier — parses a saved PDF binary with pdf-lib and extracts text
// with pdf.js. Prints a JSON verdict: { ok, pages, chars, missing }.
// Usage: bun scripts/e2e-verify-export.mjs <file.pdf> <expectedPages> <minChars> [needle...]
import { PDFDocument } from 'pdf-lib';
import fs from 'node:fs';

const [, , file, expPagesArg, minCharsArg, ...needles] = process.argv;
const bytes = new Uint8Array(fs.readFileSync(file));
const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
const pages = doc.getPageCount();
const expPages = parseInt(expPagesArg, 10);
const minChars = parseInt(minCharsArg, 10);

let text = '';
try {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: false });
  const pdf = await task.promise;
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    text += tc.items.map((it) => (typeof it.str === 'string' ? it.str : '')).join(' ') + '\n';
    try { await page.cleanup(); } catch { /* ignore */ }
  }
} catch (e) {
  console.log(JSON.stringify({ ok: false, pages, error: 'pdfjs: ' + String(e) }));
  process.exit(1);
}

const flat = text.replace(/\s+/g, ' ');
const missing = needles.filter((n) => !flat.includes(n));
const chars = flat.length;
const ok = pages === expPages && chars >= minChars && missing.length === 0;
console.log(JSON.stringify({ ok, pages, expectedPages: expPages, chars, minChars, missing }));
process.exit(ok ? 0 : 1);
