// Em-dash connector removal with context-aware rules + review log.
// Usage: node scripts/blogfix/emdash.mjs <slug> <outFile>
// Rules (body only; figures/pre/tables/attrs excluded):
//  - "<strong>X</strong> — Def"             -> "</strong>: Def"          (term-definition)
//  - paired spaced "x — y — z" in sentence  -> "x (y) z"                 (parenthetical)
//  - paired unspaced "x—y—z"                -> "x (y) z"                 (parenthetical)
//  - single spaced "x — y" (y lowercase)    -> "x, y"                    (comma)
//  - single unspaced "x—y" (y lowercase)    -> "x, y"                    (comma; log for splice review)
//  - capital-start after dash (spaced/unspaced) -> FLAG for manual review
import fs from 'fs';
import { readSrc, extractPost } from './lib.mjs';
const [, , slug, outFile] = process.argv;
let html = extractPost(readSrc(), slug);
if (html == null) { console.error('slug not found'); process.exit(1); }

const protectedRe = /<figure[\s\S]*?<\/figure>|<pre[\s\S]*?<\/pre>|<table[\s\S]*?<\/table>|(?:alt|title|aria-label)="[^"]*"/g;
const segments = [];
let last = 0, m;
while ((m = protectedRe.exec(html)) !== null) {
  segments.push({ prot: false, text: html.slice(last, m.index) });
  segments.push({ prot: true, text: m[0] });
  last = m.index + m[0].length;
}
segments.push({ prot: false, text: html.slice(last) });

const log = [];
const flags = [];
for (const seg of segments) {
  if (seg.prot || !seg.text.includes('—')) continue;
  let t = seg.text;
  t = t.replace(/<\/strong> — /g, () => { log.push('TERM: </strong> — => </strong>:'); return '</strong>: '; });
  t = t.replace(/([^\n.!?]) — ([^—.!?<>\n]{2,140}?) — /g, (full, pre, inner) => {
    log.push('PAIRs: ' + String(pre).slice(-30) + ' — ' + inner + ' — => ( ' + inner + ' )');
    return String(pre) + ' (' + inner + ') ';
  });
  t = t.replace(/([^\n.!?<>])—([^—.!?<>\n]{2,140}?)—/g, (full, pre, inner) => {
    log.push('PAIRu: ' + String(pre).slice(-30) + '—' + inner + '— => ( ' + inner + ' )');
    return String(pre) + ' (' + inner + ') ';
  });
  t = t.replace(/ — ([a-z])/g, (full, c) => { log.push('COMMAs: —' + c); return ', ' + c; });
  t = t.replace(/([^\s—])—([a-z])/g, (full, a, c) => {
    log.push('COMMAu: ' + a + '—' + c);
    return a + ', ' + c;
  });
  const flagRe = /([^\n]?) ?— ?([A-Z0-9"“(])/g;
  let fm;
  while ((fm = flagRe.exec(t)) !== null) {
    flags.push(t.slice(Math.max(0, fm.index - 70), fm.index + 70).replace(/\n/g, '⏎'));
  }
  seg.text = t;
}
html = segments.map(s => s.text).join('');
fs.writeFileSync(outFile, html);
const counts = { TERM: 0, PAIRs: 0, PAIRu: 0, COMMAs: 0, COMMAu: 0 };
log.forEach(l => { counts[l.slice(0, l.indexOf(':'))]++; });
console.log('REPLACEMENTS: ' + JSON.stringify(counts));
console.log('FLAGGED FOR REVIEW: ' + flags.length);
flags.forEach(f => console.log('FLAG: …' + f + '…'));
console.log('COMMAu (splice-review) instances:');
log.filter(l => l.startsWith('COMMAu')).forEach(l => console.log('  ' + l));
const body = html.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<table[\s\S]*?<\/table>/g, ' ');
console.log('remaining em-dashes outside protected zones: ' + (body.match(/—/g) || []).length);
