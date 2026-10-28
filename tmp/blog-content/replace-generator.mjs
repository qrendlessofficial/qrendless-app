// Task 47: replace free-qr-code-generator entry (Task 46 pattern, quote-safe)
import { readFileSync, writeFileSync } from 'fs';

const path = '/home/z/my-project/src/lib/blog-post-content.ts';
const file = readFileSync(path, 'utf8');

const KEY = '"free-qr-code-generator": ';
const keyIdx = file.indexOf(KEY);
if (keyIdx === -1) throw new Error('KEY NOT FOUND');
const start = keyIdx + KEY.length; // position of the OPENING quote of the value
if (file[start] !== '"') throw new Error('sanity fail: start is not on an opening quote');

const endIdx = file.indexOf('",\n', start); // position of the CLOSING quote
if (endIdx === -1) throw new Error('END MARKER NOT FOUND');
if (file[endIdx] !== '"') throw new Error('sanity fail: endIdx is not on a closing quote');

const html = readFileSync('/home/z/my-project/tmp/blog-content/free-qr-code-generator.html', 'utf8').trim();
if (!html.startsWith('<h2>Table of Contents</h2>')) throw new Error('sanity fail: html must start with TOC');
if (!html.endsWith('</p>')) throw new Error('sanity fail: html must end with </p>');

const newValue = '\n' + html + '\n';
const next = file.slice(0, start) + JSON.stringify(newValue) + file.slice(endIdx + 1);

// sanity on the result before writing
const reparseStart = next.indexOf(KEY) + KEY.length;
const reparseEnd = next.indexOf('",\n', reparseStart);
const reparsed = JSON.parse('"' + next.slice(reparseStart + 1, reparseEnd) + '"');
if (reparsed !== newValue) throw new Error('sanity fail: reparse mismatch');

writeFileSync(path, next);
console.log('REPLACED OK');
console.log('old decoded len: 20563 | new decoded len:', newValue.length);
console.log('old source chars consumed:', endIdx - start + 1, '| new source chars inserted:', JSON.stringify(newValue).length);
