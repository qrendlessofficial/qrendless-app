// Task 47: compose + replace unlimited-free-qr-code-generator entry (Task 46 pattern)
import { readFileSync, writeFileSync } from 'fs';

const path = '/home/z/my-project/src/lib/blog-post-content.ts';
const SLUG = 'unlimited-free-qr-code-generator';

// 1. import module = current state; snapshot ALL entry lengths for neighbor verification
const mod = await import(path);
const posts = mod.BLOG_POST_CONTENT;
const lengthsBefore = {};
for (const [k, v] of Object.entries(posts)) lengthsBefore[k] = v.length;
writeFileSync('/home/z/my-project/tmp/blog-content/lengths-before.json', JSON.stringify(lengthsBefore, null, 1));
console.log('snapshot: ' + Object.keys(lengthsBefore).length + ' entries, old len[' + SLUG + ']:', lengthsBefore[SLUG]);

const current = posts[SLUG];
const figMatch = current.match(/<figure[\s\S]*?<\/figure>/);
if (!figMatch) throw new Error('figure not found in current entry');
const figureHtml = figMatch[0];
console.log('figure extracted:', figureHtml.length, 'chars, src ok:', figureHtml.includes('/blog/' + SLUG + '-content.png'));

// 2. compose new html = draft with figure injected at marker
let html = readFileSync('/home/z/my-project/tmp/blog-content/unlimited-new.html', 'utf8').trim();
if (!html.includes('<!--FIGURE-->')) throw new Error('figure marker missing in draft');
html = html.replace('<!--FIGURE-->', figureHtml);
if (html.toUpperCase().includes('REPLACE THIS PARAGRAPH')) throw new Error('placeholder leaked');
if (html.includes('Publishing Checklist')) throw new Error('checklist leaked');
if (html.includes('<!--FIGURE-->')) throw new Error('marker not replaced');

// 3. splice source file (quote-safe: start = opening quote, endIdx = closing quote)
const file = readFileSync(path, 'utf8');
const KEY = '"' + SLUG + '": ';
const keyIdx = file.indexOf(KEY);
if (keyIdx === -1) throw new Error('KEY NOT FOUND');
const start = keyIdx + KEY.length;
if (file[start] !== '"') throw new Error('sanity fail: start not on opening quote');
const endIdx = file.indexOf('",\n', start);
if (endIdx === -1) throw new Error('END MARKER NOT FOUND');
if (file[endIdx] !== '"') throw new Error('sanity fail: endIdx not on closing quote');

const newValue = '\n' + html + '\n';
const next = file.slice(0, start) + JSON.stringify(newValue) + file.slice(endIdx + 1);

// 4. reparse sanity before writing
const rs = next.indexOf(KEY) + KEY.length;
const re = next.indexOf('",\n', rs);
const reparsed = JSON.parse('"' + next.slice(rs + 1, re) + '"');
if (reparsed !== newValue) throw new Error('sanity fail: reparse mismatch');

writeFileSync(path, next);
console.log('REPLACED OK | new decoded len:', newValue.length, '(old:', lengthsBefore[SLUG] + ')');
