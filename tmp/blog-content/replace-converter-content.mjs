/**
 * Replace the qr-code-converter blog post content (content-only refinement).
 * Keeps everything else in blog-post-content.ts byte-identical.
 */
import { readFileSync, writeFileSync } from 'fs';

const BLOG_FILE = '/home/z/my-project/src/lib/blog-post-content.ts';
const HTML_FILE = '/home/z/my-project/tmp/blog-content/qr-code-converter.html';
const KEY = '"qr-code-converter": ';

const html = readFileSync(HTML_FILE, 'utf8').trim();
let file = readFileSync(BLOG_FILE, 'utf8');

const keyIdx = file.indexOf(KEY);
if (keyIdx === -1) throw new Error('key not found');
const bodyStart = keyIdx + KEY.length; // points at the opening "

// Value ends at the first `",\n` sequence (impossible inside a valid
// double-quoted JS string: quotes are escaped, newlines are \n escapes).
const endIdx = file.indexOf('",\n', bodyStart);
if (endIdx === -1) throw new Error('end not found');

const oldValue = file.slice(bodyStart + 1, endIdx); // strip quotes
const newValue = '\n' + html + '\n    ';

file =
  file.slice(0, bodyStart) +
  JSON.stringify(newValue) +
  file.slice(endIdx + 1); // skips the old closing quote — JSON.stringify supplies its own

writeFileSync(BLOG_FILE, file, 'utf8');
console.log(`old: ${oldValue.length} chars | new: ${newValue.length} chars | replaced OK`);
