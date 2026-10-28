// Task 48: extract one blog post's current content to a pretty file.
// Usage: node tmp/blog-audit/extract.mjs <slug>
import fs from 'fs';

const slug = process.argv[2];
if (!slug) throw new Error('usage: node extract.mjs <slug>');
const FILE = 'src/lib/blog-post-content.ts';
const file = fs.readFileSync(FILE, 'utf8');

const KEY = `"${slug}": `;
const i = file.indexOf(KEY);
if (i < 0) throw new Error('slug not found: ' + slug);
const s = i + KEY.length;
if (file[s] !== '"') throw new Error('sanity fail: expected opening quote at ' + s);
const e = file.indexOf('",\n', s);
if (e < 0) throw new Error('no closing quote found');

const content = JSON.parse('"' + file.slice(s + 1, e) + '"');
const pretty = content.replace(/></g, '>\n<');
fs.writeFileSync(`tmp/blog-audit/${slug}-current.html`, pretty);

const words = (content.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;
console.log(`extracted ${slug}: ${content.length} chars, ~${words} words`);
