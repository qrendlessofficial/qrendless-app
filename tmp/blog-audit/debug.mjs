// Debug: tell breakdown, first-person matches, dump location for selected posts
import { readFileSync } from 'fs';
const ROOT = '/home/z/my-project';
const src = readFileSync(ROOT + '/src/lib/blog-post-content.ts', 'utf8');
const lines = src.split('\n');
const re = /^\s*"([a-z0-9-]+)": "(.*)",?\s*$/;
const map = {};
for (const line of lines) {
  const m = line.match(re);
  if (m && m[2].length > 200) { try { map[m[1]] = JSON.parse('"' + m[2] + '"'); } catch {} }
}
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&[a-z]+;/g, ' ');

const TELLS = [
  [/—/g, 'em-dash'], [/seamless(ly)?/gi, 'seamless'], [/streamlined/gi, 'streamlined'], [/game.?chang/gi, 'game-changer'],
  [/\belevat(e|ing|ed)\b/gi, 'elevate'], [/unlock(s|ed|ing)?/gi, 'unlock'], [/in today's digital/gi, "in-today's-digital"],
  [/look no further/gi, 'look-no-further'], [/whether you'?re a\b/gi, 'whether-youre-a'], [/it'?s important to note/gi, 'important-to-note'],
  [/in conclusion/gi, 'in-conclusion'], [/\bfurthermore\b/gi, 'furthermore'], [/\bmoreover\b/gi, 'moreover'],
  [/\bdelv(e|ing)\b/gi, 'delve'], [/leverag(e|ing|ed)\b/gi, 'leverage'], [/\brobust\b/gi, 'robust'],
  [/revolutioniz(e|ing|ed)\b/gi, 'revolutionize'], [/cutting.?edge/gi, 'cutting-edge'],
  [/in the (fast|ever).{0,20}(world|landscape)/gi, 'fast-paced-world'], [/took (it )?to the next level/gi, 'next-level'],
  [/the perfect (tool|solution|choice)/gi, 'the-perfect'],
];
const FP_RE = /\bI (built|tested|tried|made|added|removed|noticed|learned|wrote|designed|kept|changed|ran|scanned|generated|spent|picked|dropped|watched|counted|measured|stopped|wanted|decided|settled|refused|feel|got|cut|broke|fixed|shipped|deleted|renamed|found)\b|\bmy (tests?|testing|own|goal|rule|approach|take|first|team)\b|why i wrote|\bI've\b|\bI'm not\b|\bI don't\b|\bI got tired\b/gi;

for (const slug of process.argv.slice(2)) {
  const h = map[slug];
  if (!h) { console.log('NOT FOUND:', slug); continue; }
  const t = text(h);
  console.log('\n===== ' + slug + ' (decoded ' + h.length + ' chars) =====');
  const counts = {};
  for (const [rx, name] of TELLS) { const n = (t.match(rx) || []).length; if (n) counts[name] = n; }
  console.log('tells:', JSON.stringify(counts));
  const fps = t.match(FP_RE) || [];
  console.log('first-person hits (' + fps.length + '):', fps.slice(0, 12).join(' | '));
  // dump paragraph
  for (const p of h.split(/<\/p>/)) {
    const n = (p.match(/<a href="\//g) || []).length;
    if (n >= 3) { console.log('DUMP para (links=' + n + '):', p.replace(/<[^>]*>/g, ' ').trim().slice(0, 220)); break; }
  }
  console.log('head:', t.trim().slice(0, 240).replace(/\s+/g, ' '));
}
