// Print em-dash contexts needing human judgment (unspaced + capital-start).
// Usage: node scripts/blogfix/review.mjs <slug>
import { readSrc, extractPost } from './lib.mjs';
const html = extractPost(readSrc(), process.argv[2]);
if (html == null) { console.error('slug not found'); process.exit(1); }
const body = html.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<table[\s\S]*?<\/table>/g, ' ').replace(/(alt|title|aria-label)="[^"]*"/g, ' ');
const spacedCap = [...body.matchAll(/.{45} — [A-Z0-9"“(.].{45}/gs)];
const unspaced = [...body.matchAll(/.{45}[^\s]—[^\s].{45}/gs)];
console.log('== SPACED-CAPITAL (' + spacedCap.length + ') ==');
spacedCap.forEach((m, i) => console.log('S' + i + ': ' + m[0].replace(/\n/g, '⏎')));
console.log('== UNSPACED (' + unspaced.length + ') ==');
unspaced.forEach((m, i) => console.log('U' + i + ': ' + m[0].replace(/\n/g, '⏎')));
