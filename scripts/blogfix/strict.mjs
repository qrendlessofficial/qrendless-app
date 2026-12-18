// STRICT blog audit — full checklist, not just TOC presence.
// Usage: node scripts/blogfix/strict.mjs [slugFilter]
import fs from 'fs';
import { readSrc, readMetas, extractPost } from './lib.mjs';

const AI_TELLS = [
  /let'?s dive in/i, /let'?s get started/i, /delve into/i, /in today'?s fast[- ]paced/i,
  /game[- ]chang/i, /seamless(ly)?\b/i, /elevate your/i, /unleash/i, /in the realm of/i,
  /harness the/i, /robust solution/i, /treasure trove/i, /it'?s important to note/i,
  /as we wrap up/i, /in conclusion\b/i, /whether you'?re a seasoned/i, /navigating the landscape/i,
  /revolutioniz/i, /cutting[- ]edge/i, /powerful tool/i, /must[- ]have\b/i, /a world where/i,
  /when it comes to\b/i, /look no further/i, /buckle up/i, /dive deep/i, /comprehensive guide/i,
];

function stripTags(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
}
// em-dashes OUTSIDE preserved blocks (pre, figure, alt/title/figcaption attrs)
function bodyEmdash(html) {
  let h = html.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<figure[\s\S]*?<\/figure>/g, ' ');
  h = h.replace(/(alt|title|aria-label)="[^"]*"/g, ' ');
  return (h.match(/—/g) || []).length;
}
function auditStrict(html) {
  const text = stripTags(html);
  const words = text.split(' ').filter(Boolean).length;
  // TOC
  const hasToc = /<h2[^>]*>Table of Contents<\/h2>/i.test(html);
  let tocAnchors = [];
  if (hasToc) {
    const h2Idx = html.toLowerCase().indexOf('table of contents');
    const olStart = html.indexOf('<ol>', h2Idx);
    const olEnd = html.indexOf('</ol>', olStart);
    if (olStart >= 0 && olEnd > olStart) tocAnchors = [...html.slice(olStart, olEnd).matchAll(/href="#([^"]+)"/g)].map(x => x[1]);
  }
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(x => x[1]);
  const broken = tocAnchors.filter(a => !ids.includes(a));
  // H2s without ids (the "Table of Contents" h2 itself legitimately has none)
  const h2NoId = [...html.matchAll(/<h2(?![^>]*id=)[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim()).filter(t => !/^table of contents$/i.test(t));
  // numbered h3/h4 template headings
  const numH = [...html.matchAll(/<h[34][^>]*>\s*(?:\d+[.)]\s|- )/g)].length;
  // AI tells
  const tellHits = AI_TELLS.map(re => ({ re: re.source, n: (text.match(new RegExp(re.source, re.source.includes('i') ? 'g' : 'gi')) || []).length })).filter(x => x.n > 0);
  // first person in BODY (before FAQ h2)
  const faqIdx = (html.match(/<h2[^>]*id="[^"]*faq[^"]*"/i) || { index: html.length }).index;
  const bodyText = stripTags(html.slice(0, faqIdx));
  const bodyI = (bodyText.match(/\b(I|my|me|we|our)\b/gi) || []).length;
  const bodyFirstPerson = (bodyText.match(/\b(I|my|me)\b/g) || []).length;
  // long paragraphs (>3 sentences)
  const paras = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => stripTags(m[1]));
  const longParas = paras.filter(p => p.split(/\.\s|\.\u00a0/).filter(s => s.trim().length > 15).length > 3).length;
  // end-of-post link dump: last <ul> before FAQ with >=3 link-only <li>s near end
  const tailZone = html.slice(Math.max(0, faqIdx - 2500), faqIdx);
  const tailUls = [...tailZone.matchAll(/<ul>([\s\S]*?)<\/ul>/g)].map(m => m[1]);
  const linkDump = tailUls.filter(u => {
    const lis = [...u.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1].trim());
    return lis.length >= 3 && lis.filter(li => /^<a\s/.test(li) || (li.match(/<a\s/g) || []).length >= 1 && stripTags(li).length < 90).length >= lis.length - 1;
  }).length;
  // duplicate h2 texts
  const h2texts = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim().toLowerCase());
  const dupH2 = h2texts.filter((t, i) => h2texts.indexOf(t) !== i);
  const faqId = /<h2[^>]*id="[^"]*faq[^"]*"/i.test(html);
  return {
    words, hasToc, tocCount: tocAnchors.length, broken: broken.length,
    h2NoId, numH, tellHits, bodyI, bodyFirstPerson,
    longParas, linkDump, dupH2, faqId,
    emdashBody: bodyEmdash(html), emdashAll: (html.match(/—/g) || []).length,
  };
}

const src = readSrc();
const metas = readMetas();
const filter = process.argv[2];
console.log('TOTAL POSTS FOUND: ' + metas.length);
const rows = [];
for (const m of metas) {
  if (filter && m.slug !== filter) continue;
  const html = extractPost(src, m.slug);
  if (html == null) { rows.push([m.slug, 'MISSING CONTENT']); continue; }
  const a = auditStrict(html);
  const fails = [];
  if (!a.hasToc || a.tocCount === 0) fails.push('no-TOC');
  if (a.broken) fails.push('broken:' + a.broken);
  if (a.h2NoId.length) fails.push('h2-no-id:' + a.h2NoId.length);
  if (!a.faqId) fails.push('no-faq-id');
  if (a.emdashBody > 0) fails.push('emdash:' + a.emdashBody);
  if (a.bodyFirstPerson < 3) fails.push('no-1st-person:' + a.bodyFirstPerson);
  if (a.tellHits.length) fails.push('ai-tell:' + a.tellHits.map(t => t.re.slice(0, 12) + 'x' + t.n).join('|'));
  if (a.linkDump) fails.push('linkdump');
  if (a.dupH2.length) fails.push('dup-h2');
  if (a.words < 800) fails.push('short:' + a.words);
  // advisory (judgment at edit time): numH (numbered h3/h4), longParas
  const adv = [];
  if (a.numH) adv.push('numH:' + a.numH);
  if (a.longParas > 2) adv.push('longP:' + a.longParas);
  rows.push([m.slug, fails.length ? 'NEEDS FIX' : 'COMPLIANT', fails.join(' '), a, adv]);
}
for (const r of rows) {
  if (r[1] === 'MISSING CONTENT') { console.log(r[0].padEnd(38), r[1]); continue; }
  const a = r[3];
  console.log(r[0].padEnd(38), r[1].padEnd(11), 'w:' + String(a.words).padStart(5), 'em:' + String(a.emdashBody).padStart(3), '1p:' + String(a.bodyFirstPerson).padStart(3), '|', r[2] ? r[2].slice(0, 150) : 'all checks pass', r[4] && r[4].length ? '| adv:' + r[4].join(',') : '');
}
const needs = rows.filter(r => r[1] === 'NEEDS FIX').length;
console.log('\nSTRICT AUDIT: ' + needs + ' of ' + rows.length + ' posts NEED FIX');
