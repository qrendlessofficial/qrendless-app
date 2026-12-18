// Blog post content extraction/ injection helpers + audit.
// Usage: node scripts/blogfix/lib.mjs <command> [args]
import fs from 'fs';
const ROOT = '/home/z/my-project';
const CONTENT_PATH = ROOT + '/src/lib/blog-post-content.ts';
const META_PATH = ROOT + '/src/lib/blog-data-meta.ts';

export function readSrc() { return fs.readFileSync(CONTENT_PATH, 'utf8'); }
export function readMetas() {
  const metaSrc = fs.readFileSync(META_PATH, 'utf8');
  return [...metaSrc.matchAll(/slug:\s*"([^"]+)"[^}]*?title:\s*"([^"]+)"[^}]*?category:\s*"([^"]+)"[^}]*?readTime:\s*"([^"]+)"[^}]*?publishedAt:\s*"([^"]+)"/gs)]
    .map(m => ({ slug: m[1], title: m[2], cat: m[3], readTime: m[4], pub: m[5] }));
}
export function unescapeTS(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '\\') {
      const n = raw[i + 1];
      out += n === 'n' ? '\n' : n === '"' ? '"' : n === '\\' ? '\\' : n === 't' ? '\t' : n;
      i++;
    } else out += raw[i];
  }
  return out;
}
export function escapeTS(html) {
  return html.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r');
}
// Extract post HTML (content between the opening quote and closing quote of the value).
export function extractPost(src, slug) {
  const key = '  "' + slug + '": "';
  const start = src.indexOf(key);
  if (start < 0) return null;
  let i = start + key.length;
  let out = '';
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') { out += c + src[i + 1]; i += 2; continue; }
    if (c === '"') break;
    out += c; i++;
  }
  return unescapeTS(out);
}
// Replace post HTML. Returns new full file content.
export function replacePost(src, slug, html) {
  const key = '  "' + slug + '": "';
  const start = src.indexOf(key);
  if (start < 0) throw new Error('slug not found: ' + slug);
  let i = start + key.length;
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '"') break;
    i++;
  }
  const end = i; // index of closing quote
  return src.slice(0, start + key.length) + escapeTS(html) + src.slice(end);
}
export function auditPost(html) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text.split(' ').filter(Boolean).length;
  const hasToc = /<h2[^>]*>Table of Contents<\/h2>/i.test(html);
  let tocAnchors = [], tocText = '';
  if (hasToc) {
    const h2Idx = html.toLowerCase().indexOf('table of contents');
    const olStart = html.indexOf('<ol>', h2Idx);
    const olEnd = html.indexOf('</ol>', olStart);
    if (olStart >= 0 && olEnd > olStart) {
      tocAnchors = [...html.slice(olStart, olEnd).matchAll(/href="#([^"]+)"/g)].map(x => x[1]);
      tocText = html.slice(olStart, olEnd);
    }
  }
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(x => x[1]);
  const brokenAnchors = tocAnchors.filter(a => !ids.includes(a));
  const h2texts = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  const faqId = /<h2[^>]*id="[^"]*faq[^"]*"/i.test(html);
  const hrefs = [...html.matchAll(/href="(https?:\/\/[^"]+|\/[^"#]*)"/g)].map(x => x[1]);
  const imgs = [...html.matchAll(/<img\s[^>]*src="([^"]+)"/g)].map(x => x[1]);
  return {
    words, hasToc, tocCount: tocAnchors.length, broken: brokenAnchors.length, brokenList: brokenAnchors,
    emdash: (html.match(/—/g) || []).length,
    firstP: (text.match(/\bI\b/g) || []).length,
    faqId, hasFaqH2: /<h2[^>]*>\s*FAQ\s*<\/h2>/i.test(html),
    h2: h2texts.length, h2list: h2texts,
    hrefs, hrefCount: hrefs.length, imgCount: imgs.length, imgs,
    len: html.length,
  };
}
if (process.argv[2] === 'audit') {
  const src = readSrc();
  const metas = readMetas();
  console.log('TOTAL POSTS FOUND: ' + metas.length);
  for (const m of metas) {
    const html = extractPost(src, m.slug);
    const a = auditPost(html);
    const ok = a.hasToc && a.tocCount > 0 && a.broken === 0 && a.faqId;
    console.log([m.slug.padEnd(38), ok ? 'COMPLIANT' : 'NEEDS   ', 'w:' + String(a.words).padStart(5), 'toc:' + String(a.tocCount).padStart(3), 'brk:' + a.broken, 'em:' + String(a.emdash).padStart(3), 'I:' + String(a.firstP).padStart(3), a.faqId ? 'faqid' : '-----', 'lnk:' + String(a.hrefCount).padStart(2), 'img:' + a.imgCount].join(' '));
  }
}
if (process.argv[2] === 'extract') {
  fs.writeFileSync(process.argv[4], extractPost(readSrc(), process.argv[3]));
  console.log('written ' + process.argv[4]);
}
if (process.argv[2] === 'replace') {
  const src = readSrc();
  const html = fs.readFileSync(process.argv[4], 'utf8');
  const next = replacePost(src, process.argv[3], html);
  if (process.argv[5] === '--write') { fs.writeFileSync(CONTENT_PATH, next); console.log('REPLACED ' + process.argv[3]); }
  else console.log('dry-run ok, add --write to apply');
}
if (process.argv[2] === 'verify') {
  // verify new html (file arg 3) against old html (file arg 4)
  const newHtml = fs.readFileSync(process.argv[3], 'utf8');
  const oldHtml = fs.readFileSync(process.argv[4], 'utf8');
  const na = auditPost(newHtml), oa = auditPost(oldHtml);
  const oldHrefs = [...new Set(oa.hrefs)];
  const newHrefs = new Set(na.hrefs);
  const lostLinks = oldHrefs.filter(h => !newHrefs.has(h));
  const oldImgs = [...new Set(oa.imgs)];
  const newImgs = new Set(na.imgs);
  const lostImgs = oldImgs.filter(h => !newImgs.has(h));
  const badNewLinks = [...new Set(na.hrefs.filter(h => h.startsWith('/') && !h.startsWith('/#')))];
  console.log('== VERIFY ==');
  console.log('words old->new:', oa.words, '->', na.words);
  console.log('toc anchors:', na.tocCount, 'broken:', na.broken, na.brokenList.join(','));
  console.log('faqid:', na.faqId, '| emdash:', na.emdash, '| firstP I:', na.firstP);
  console.log('hrefs old->new:', oa.hrefCount, '->', na.hrefCount);
  console.log('LOST LINKS:', lostLinks.length ? lostLinks : 'none');
  console.log('LOST IMAGES:', lostImgs.length ? lostImgs : 'none');
  console.log('img srcs:', na.imgs.join(' | '));
  console.log('h2 headings:', JSON.stringify(na.h2list));
  console.log('internal links used:', badNewLinks.join(', '));
  const issues = [];
  if (lostLinks.length) issues.push('LOST LINKS');
  if (lostImgs.length) issues.push('LOST IMAGES');
  if (na.broken) issues.push('BROKEN ANCHORS');
  if (!na.faqId) issues.push('NO FAQ ID');
  if (na.words < 1200) issues.push('TOO SHORT');
  console.log(issues.length ? 'FAIL: ' + issues.join(', ') : 'ALL CHECKS PASS');
}
