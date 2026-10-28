// Task 48: site-wide blog content audit (read-only) — AdSense / E-E-A-T readiness
// Diagnoses all posts in BLOG_POST_CONTENT: TOC, anchors, FAQ, first-person signals,
// AI-tell phrases, internal links, link-dumps, thin content, template structure.
import { readFileSync, writeFileSync } from 'fs';

const ROOT = '/home/z/my-project';
const src = readFileSync(ROOT + '/src/lib/blog-post-content.ts', 'utf8');
const lines = src.split('\n');
const re = /^\s*"([a-z0-9-]+)": "(.*)",?\s*$/;
const posts = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(re);
  if (!m || m[2].length < 200) continue;
  let html = null, decodeErr = null;
  try { html = JSON.parse('"' + m[2] + '"'); } catch (e) { decodeErr = String(e); }
  posts.push({ slug: m[1], line: i + 1, rawLen: m[2].length, html, decodeErr });
}

// titles from meta file
const meta = readFileSync(ROOT + '/src/lib/blog-data-meta.ts', 'utf8');
const titles = {};
let pendingSlug = null;
for (const line of meta.split('\n')) {
  const s = line.match(/slug:\s*['"]([a-z0-9-]+)['"]/);
  if (s) pendingSlug = s[1];
  const t = line.match(/title:\s*['"]([^'"]+)['"]/);
  if (t && pendingSlug && !titles[pendingSlug]) { titles[pendingSlug] = t[1]; pendingSlug = null; }
}

const FP_RE = /\bI (built|tested|tried|made|added|removed|noticed|learned|wrote|designed|kept|changed|ran|scanned|generated|spent|picked|dropped|watched|counted|measured|stopped|wanted|decided|settled|refused|feel|got|cut|broke|fixed|shipped|deleted|renamed|found)\b|\bmy (tests?|testing|own|goal|rule|approach|take|first|team)\b|why i wrote|\bI've\b|\bI'm not\b|\bI don't\b|\bI got tired\b/gi;

const TELLS = [
  [/—/g, 'em-dash'],
  [/seamless(ly)?/gi, 'seamless'],
  [/streamlined/gi, 'streamlined'],
  [/game.?chang/gi, 'game-changer'],
  [/\belevat(e|ing|ed)\b/gi, 'elevate'],
  [/unlock(s|ed|ing)?/gi, 'unlock'],
  [/in today's digital/gi, "in-today's-digital"],
  [/look no further/gi, 'look-no-further'],
  [/whether you'?re a\b/gi, 'whether-youre-a'],
  [/it'?s important to note/gi, 'important-to-note'],
  [/in conclusion/gi, 'in-conclusion'],
  [/\bfurthermore\b/gi, 'furthermore'],
  [/\bmoreover\b/gi, 'moreover'],
  [/\bdelv(e|ing)\b/gi, 'delve'],
  [/leverag(e|ing|ed)\b/gi, 'leverage'],
  [/\brobust\b/gi, 'robust'],
  [/revolutioniz(e|ing|ed)\b/gi, 'revolutionize'],
  [/cutting.?edge/gi, 'cutting-edge'],
  [/in the (fast|ever).{0,20}(world|landscape)/gi, 'fast-paced-world'],
  [/took (it )?to the next level/gi, 'next-level'],
  [/the perfect (tool|solution|choice)/gi, 'the-perfect'],
];

const STOP = new Set(['qr', 'code', 'codes', 'the', 'a', 'an', 'in', 'to', 'for', 'with', 'how', 'what', 'why', 'vs', 'and', 'of', 'your', 'are', 'is', 'it', 'on', 'best', 'free', 'guide', 'complete', 'about', 's']);

function diag(html) {
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&[a-z]+;/g, ' ');
  const words = (text.match(/[A-Za-z0-9''-]+/g) || []).length;

  const h2 = (html.match(/<h2/g) || []).length;
  const h2ids = [...html.matchAll(/<h2[^>]*?\sid="([^"]+)"/g)].map(m => m[1]);
  const h3 = (html.match(/<h3/g) || []).length;

  const links = [...html.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]);
  const anchors = links.filter(h => h.startsWith('#'));
  const internal = links.filter(h => h.startsWith('/') && !h.startsWith('//'));
  const toolLinks = internal.filter(h => /^\/(qr-|bulk-)/.test(h));
  const blogLinks = internal.filter(h => h.startsWith('/blog/'));

  const headZone = html.slice(0, Math.max(1200, Math.floor(html.length * 0.1)));
  const hasTOC = /table of contents/i.test(html) || /<h2>table of contents<\/h2>/i.test(html) || (headZone.match(/<a href="#/g) || []).length >= 4;
  const hasFAQ = /frequently asked questions/i.test(html) || /id="faq"/i.test(html) || /<h2[^>]*>FAQ<\/h2>/i.test(html);

  const fp = (text.match(FP_RE) || []).length;

  const tells = {};
  for (const [rx, name] of TELLS) {
    const n = (text.match(rx) || []).length;
    if (n) tells[name] = n;
  }
  const tellsTotal = Object.values(tells).reduce((a, b) => a + b, 0);

  // link-dump: single paragraph with >=3 internal tool/page links
  let dump = false;
  for (const p of html.split(/<\/p>/)) {
    const n = (p.match(/<a href="\//g) || []).length;
    if (n >= 3) { dump = true; break; }
  }

  // paragraph length (3-sentence rule, mobile)
  const paras = html.split(/<\/p>/)
    .map(p => p.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, '. ').trim())
    .filter(p => p.length > 0);
  let longParas = 0;
  for (const p of paras) {
    const sent = (p.match(/[.!?](\s|$)/g) || []).length;
    if (sent > 5) longParas++;
  }

  // template headings: same first 3 words repeated in h2/h3
  const heads = [...html.matchAll(/<h[23][^>]*>([^<]+)<\/h[23]>/g)].map(m => m[1].trim().toLowerCase());
  const seen = {};
  for (const h of heads) {
    const k = h.split(/\s+/).slice(0, 3).join(' ');
    seen[k] = (seen[k] || 0) + 1;
  }
  let dupHeads = 0;
  for (const n of Object.values(seen)) if (n > 2) dupHeads++;

  let score = 0;
  const flags = [];
  if (!hasTOC) { score += 2; flags.push('no-TOC'); }
  if (fp === 0) { score += 3; flags.push('no-first-person'); }
  if (!hasFAQ) { score += 1; flags.push('no-FAQ'); }
  if (h2ids.length < 3) { score += 1; flags.push('few-anchors(' + h2ids.length + ')'); }
  if (tellsTotal > 3) { score += 1; flags.push('ai-tells(' + tellsTotal + ')'); }
  if (dump) { score += 1; flags.push('link-dump'); }
  if (words < 700) { score += 1; flags.push('thin(' + words + 'w)'); }
  if (longParas > 2) { score += 1; flags.push('long-paras(' + longParas + ')'); }
  if (dupHeads > 0) { score += 1; flags.push('template-heads'); }
  const hasFigure = /<figure/.test(html);
  // pattern-compliance = the approved rewrite pattern (TOC + experiential first-person + FAQ + anchors)
  const pass = hasTOC && fp > 0 && hasFAQ && h2ids.length >= 3;

  return { words, h2, h2ids, h3, toc: hasTOC, faq: hasFAQ, fp, tells, tellsTotal, dump, longParas, dupHeads,
    anchors: anchors.length, internal: internal.length, toolLinks: toolLinks.length, blogLinks: blogLinks.length,
    hasFigure, score, flags, pass };
}

// dead-pattern hrefs (known non-existent routes)
const DEAD = ['/qr-converter', '/qr-customizer/', '/bulk-qr-generator', 'error-correction-explained', '/qr-generator//'];
const deadHits = [];

const results = [];
for (const p of posts) {
  if (!p.html) {
    results.push({ slug: p.slug, title: titles[p.slug] || '', DECODE_ERROR: p.decodeErr, pass: false, score: 99, flags: ['DECODE-ERROR'] });
    continue;
  }
  const d = diag(p.html);
  for (const pat of DEAD) if (p.html.includes(pat)) deadHits.push({ slug: p.slug, pat });
  results.push({ slug: p.slug, title: titles[p.slug] || '', ...d });
}

const pass = results.filter(r => r.pass).sort((a, b) => a.slug.localeCompare(b.slug));
const fail = results.filter(r => !r.pass).sort((a, b) => b.score - a.score || a.words - b.words);

// cannibalization candidates: shared significant slug tokens
const groups = {};
for (const r of results) {
  const toks = r.slug.split('-').filter(t => !STOP.has(t) && t.length > 2);
  for (const t of toks) (groups[t] = groups[t] || []).push(r.slug);
}
const cannibal = Object.entries(groups).filter(([t, arr]) => arr.length > 1).sort((a, b) => b[1].length - a[1].length);

// snapshot for future neighbor checks
const snap = {};
for (const p of posts) snap[p.slug] = p.rawLen;
writeFileSync(ROOT + '/tmp/blog-audit/lengths-snapshot.json', JSON.stringify(snap, null, 1));

// distinct non-blog internal hrefs
const toolHrefs = {};
for (const p of posts) {
  if (!p.html) continue;
  for (const m of p.html.matchAll(/<a href="(\/[^"]+)"/g)) {
    const h = m[1];
    if (h.startsWith('/blog/')) continue;
    toolHrefs[h] = (toolHrefs[h] || 0) + 1;
  }
}

let md = `# Blog Content Audit — AdSense / E-E-A-T readiness (read-only)
Total posts: ${results.length} | PASS: ${pass.length} | NEEDS WORK: ${fail.length}

## PASS (already upgraded — ${pass.length})
| slug | words | 1st-person hits | AI-tells |
|---|---|---|---|
${pass.map(r => `| ${r.slug} | ${r.words} | ${r.fp} | ${r.tellsTotal} |`).join('\n')}

## NEEDS WORK — ranked by remediation priority
| # | slug | words | TOC | 1st-person | FAQ | anchors | tells | score | flags |
|---|---|---|---|---|---|---|---|---|---|
${fail.map((r, i) => `| ${i + 1} | ${r.slug} | ${r.words} | ${r.toc ? 'Y' : 'N'} | ${r.fp} | ${r.faq ? 'Y' : 'N'} | ${r.h2ids.length} | ${r.tellsTotal} | ${r.score} | ${r.flags.join(' ')} |`).join('\n')}

## Cannibalization candidate groups (shared significant slug tokens)
${cannibal.map(([t, arr]) => `- **${t}** (${arr.length}): ${arr.join(', ')}`).join('\n')}

## Distinct non-blog internal hrefs (across all posts)
${Object.entries(toolHrefs).sort((a, b) => b[1] - a[1]).map(([h, n]) => `- ${h} (${n}x)`).join('\n')}

## Known dead-pattern hrefs found
${deadHits.length ? deadHits.map(d => `- ${d.slug}: ${d.pat}`).join('\n') : '- none'}

## Decode errors
${results.filter(r => r.flags.includes('DECODE-ERROR')).map(r => '- ' + r.slug + ': ' + r.DECODE_ERROR).join('\n') || '- none'}
`;
writeFileSync(ROOT + '/tmp/blog-audit/report.md', md);

console.log('posts:', results.length, '| PASS:', pass.length, '| NEEDS WORK:', fail.length);
console.log('\nPASS:', pass.map(r => r.slug).join(', '));
console.log('\nFAIL queue:');
fail.forEach((r, i) => console.log(String(i + 1).padStart(3) + '  ' + r.slug.padEnd(42) + ' w=' + String(r.words).padStart(5) + ' score=' + r.score + '  ' + r.flags.join(' ')));
console.log('\ndead-pattern hrefs:', deadHits.length ? JSON.stringify(deadHits) : 'none');
