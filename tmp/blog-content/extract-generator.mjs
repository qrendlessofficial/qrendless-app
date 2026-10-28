// Task 47: extract current qr-code-generator post content (read-only)
import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const file = readFileSync('/home/z/my-project/src/lib/blog-post-content.ts', 'utf8');
const KEY = '"free-qr-code-generator": ';
const keyIdx = file.indexOf(KEY);
if (keyIdx === -1) { console.error('KEY NOT FOUND'); process.exit(1); }
const start = keyIdx + KEY.length;

// raw context before/after to confirm exact source formatting
console.log('--- RAW BEFORE (120 chars) ---');
console.log(JSON.stringify(file.slice(keyIdx - 40, start + 60)));
console.log('--- KEY INDEX:', keyIdx, '| VALUE START:', start);

// value ends at first `",` followed by real newline (quotes inside value are escaped)
let endIdx = file.indexOf('",\n', start);
let closing = '",\n';
if (endIdx === -1) { endIdx = file.indexOf('",', start); closing = '",'; }
console.log('--- VALUE END INDEX:', endIdx, '| CLOSING MARKER:', JSON.stringify(closing));
console.log('--- RAW AFTER (80 chars) ---');
console.log(JSON.stringify(file.slice(endIdx, endIdx + 80)));

const rawBody = file.slice(start, endIdx);
const content = JSON.parse('"' + rawBody + '"');
console.log('--- PARSED CONTENT LENGTH:', content.length);
console.log('--- CONTENT FIRST 300 CHARS ---');
console.log(content.slice(0, 300));
console.log('--- CONTENT LAST 300 CHARS ---');
console.log(content.slice(-300));

mkdirSync('/home/z/my-project/tmp/blog-content', { recursive: true });
writeFileSync('/home/z/my-project/tmp/blog-content/qr-code-generator-current.html', content);
writeFileSync(
  '/home/z/my-project/tmp/blog-content/qr-code-generator-current-pretty.html',
  content.replace(/></g, '>\n<')
);
console.log('--- WROTE current + pretty files OK');
