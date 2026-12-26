#!/usr/bin/env node
/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QREndless — Build-time inline-script externalizer (A+ security-headers path)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * WHY THIS EXISTS (the only viable zero-silent-failure A+ path):
 *  securityheaders.com caps the grade at A while script-src carries
 *  'unsafe-inline'. Next.js App Router delivers RSC hydration data as
 *  12-17 PAGE-UNIQUE inline <script> blocks per page (~10k-30k unique bodies
 *  site-wide), so per-page hash CSPs are impossible:
 *    - Cloudflare Pages silently DROPS any header value > ~1740 bytes
 *      (proven P3 incident 2026-11-10 — 2008-byte CSP vanished live), and
 *    - the 20,000-file deployment limit rules out one file per script chunk.
 *  Solution: move every executable inline <script> into a content-addressed
 *  external file under /_next/static/inline/ (immutable-cached, SW
 *  cache-first, nosniff — same treatment as Next's own chunks), then ship a
 *  script-src WITHOUT 'unsafe-inline'. Flight chunks are contiguous in the
 *  built HTML (verified on 10 real pages), so each page's run merges into
 *  ONE file placed exactly at the run's first position — order and execution
 *  semantics preserved. ~2 new files per page ⇒ ~7-9k files total, inside
 *  the 20k budget.
 *
 *  The QR generator's print-window script (about:blank inherits the page
 *  CSP) is a RUNTIME-created inline script that no build-time scanner can
 *  externalize — it is allow-listed by a single SHA-256 pin in script-src
 *  (PRINT_SCRIPT_PIN). The pin is re-derived from src/lib/qr-generator.ts on
 *  every build: if the tool's print string ever changes, the build FAILS
 *  loudly instead of silently breaking window.print().
 *
 * SELF-TESTS (all hard-fail with exit 1 — no silent failure, ever):
 *  T1  zero executable inline <script> blocks remain in any processed HTML
 *  T2  every written file re-reads; sha256(content) == its filename hash
 *  T3  per-page order preservation: rewritten page references the external
 *      files in the exact original order; file content == original chunks
 *  T4  script-tag accounting: before == after (external + data + merged-1)
 *  T5  CSP transform is surgical: ONLY script-src changes; no unsafe-inline/
 *      unsafe-eval/data:/blob: in script-src; pin present exactly once;
 *      style-src-elem/attr keep their 'unsafe-inline'; value ≤ 1700 bytes
 *      (proven working threshold ~1740)
 *  T6  data blocks (ld+json / importmap / speculationrules) untouched
 *  T7  deployment file budget: out/ total ≤ 19,000 (hard limit 20,000)
 *  T8  print-script pin matches src/lib/qr-generator.ts byte-for-byte
 *  T9  hard attributes: any executable inline script carrying async/defer/
 *      nonce/integrity aborts the build (execution-order hazards)
 *
 * IDEMPOTENT: a second run finds nothing to externalize and re-validates
 * everything (verified by the fixture self-test suite).
 *
 * Usage:
 *   node scripts/externalize-inline-scripts.js [--out=<dir>] [--verbose]
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ─── Constants ───────────────────────────────────────────────────────────────
const INLINE_DIR = '_next/static/inline';
const INLINE_PREFIX = '/_next/static/inline/';

/** The QR print-window script pin — MUST equal the sha256 of the exact
 *  `script.textContent = '...'` literal in src/lib/qr-generator.ts (T8). */
const PRINT_SCRIPT_PIN = 'sha256-8G3CRgBcBzRJHkwuMk7MNapBQTTjVh0eWNhCMhe2F7I=';

const EXEC_TYPES = new Set(['', 'text/javascript', 'application/javascript', 'module',
  'text/ecmascript', 'application/ecmascript']);
const DATA_TYPES = new Set(['application/ld+json', 'importmap', 'speculationrules',
  'application/json']);
const FLIGHT_RE = /^\(?self\.__next_f/; // push chunks AND the buffer-init push([0])
// Valueless attrs like <script async> must be caught too; lookarounds avoid
// false positives on data-* names (e.g. data-defer).
const HARD_ATTR_RE = /(?<![\w-])(async|defer|nonce|integrity)(?![\w-])/i;
const MAX_CSP_BYTES = 1700;
const MAX_TOTAL_FILES = 19000;
const GROUP_GAP = 40; // max chars between </script> and next <script> to stay contiguous

// ─── CLI ─────────────────────────────────────────────────────────────────────
let OUT_DIR = path.join(process.cwd(), 'out');
let REPO_ROOT = path.resolve(__dirname, '..');
let VERBOSE = false;
for (const a of process.argv.slice(2)) {
  if (a.startsWith('--out=')) OUT_DIR = path.resolve(a.slice(6));
  else if (a.startsWith('--repo-root=')) REPO_ROOT = path.resolve(a.slice(12));
  else if (a === '--verbose') VERBOSE = true;
}

let failures = 0;
/** Record a failure when `test` is truthy; returns `test` so callers can
 *  use `if (bad(cond, 'msg')) return;` — returns true ONLY on failure. */
function bad(test, msg) { if (test) { console.error('❌ ' + msg); failures++; } return test; }
function ok(msg) { if (VERBOSE) console.log('   ✅ ' + msg); }
function info(msg) { console.log('   ' + msg); }

// ─── Helpers ─────────────────────────────────────────────────────────────────
function sha256hex(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

function walkFiles(dir, filter) {
  const out = [];
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full, filter));
    else if (filter(full, e.name)) out.push(full);
  }
  return out;
}

function parseAttrs(attrsRaw) {
  const tm = attrsRaw.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const type = tm ? (tm[1] !== undefined ? tm[1] : tm[2]).trim().toLowerCase() : null;
  const hasSrc = /\bsrc\s*=/i.test(attrsRaw);
  return { type, hasSrc, attrsRaw };
}

/** Scan an HTML string → structured script-tag list in document order. */
function scanScripts(html) {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const list = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    const { type, hasSrc, attrsRaw } = parseAttrs(m[1]);
    const content = m[2];
    let kind;
    if (hasSrc) kind = 'external';
    else if (type !== null && !EXEC_TYPES.has(type)) kind = 'data';
    else kind = 'inline';
    list.push({
      kind, type, attrsRaw, content,
      full: m[0], start: m.index, end: m.index + m[0].length,
      flight: kind === 'inline' && FLIGHT_RE.test(content.trim()),
      hardAttr: kind === 'inline' && HARD_ATTR_RE.test(m[1]),
    });
  }
  return list;
}

// ─── Read pin source (T8) ────────────────────────────────────────────────────
function verifyPrintPin() {
  const srcPath = path.join(REPO_ROOT, 'src', 'lib', 'qr-generator.ts');
  let src;
  try { src = fs.readFileSync(srcPath, 'utf8'); } catch (e) {
    bad(true, 'T8: cannot read ' + srcPath + ': ' + e.message);
    return;
  }
  const m = src.match(/script\.textContent\s*=\s*'([^']*)'/);
  if (bad(!m, 'T8: print-script literal not found in qr-generator.ts')) return;
  const pin = 'sha256-' + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64');
  if (bad(pin !== PRINT_SCRIPT_PIN,
    'T8: print-script pin drifted! source="' + m[1].slice(0, 60) + '..." derives ' + pin +
    ' but policy pins ' + PRINT_SCRIPT_PIN + ' — update PRINT_SCRIPT_PIN in this script AND public/_headers together')) return;
  ok('T8 print-script pin matches qr-generator.ts (' + pin.slice(0, 24) + '...)');
}

// ─── CSP transform (T5) ──────────────────────────────────────────────────────
function transformCsp(headersPath, stats) {
  if (!fs.existsSync(headersPath)) {
    bad(true, 'T5: ' + headersPath + ' not found');
    return;
  }
  const text = fs.readFileSync(headersPath, 'utf8');
  const lines = text.split('\n');
  // _headers header lines are INDENTED under their path pattern (2 spaces in
  // public/_headers). Match and preserve the indentation.
  const cspIdx = lines.findIndex((l) => /^\s*Content-Security-Policy: /.test(l));
  if (bad(cspIdx === -1, 'T5: enforcing Content-Security-Policy line not found in _headers')) return;
  const nEnf = lines.filter((l) => /^\s*Content-Security-Policy: /.test(l)).length;
  if (bad(nEnf !== 1, 'T5: expected exactly 1 enforcing CSP line, found ' + nEnf)) return;

  const before = lines[cspIdx];
  const indent = before.match(/^\s*/)[0];
  const beforeValue = before.slice(indent.length + 'Content-Security-Policy: '.length);
  const beforeBytes = Buffer.byteLength(beforeValue, 'utf8');

  // Directive-level split — transform ONLY script-src.
  const directives = beforeValue.split('; ').map((d) => d.trim()).filter(Boolean);
  let scriptSrcIdx = directives.findIndex((d) => /^script-src /.test(d));
  if (bad(scriptSrcIdx === -1, 'T5: script-src directive missing')) return;

  let tokens = directives[scriptSrcIdx].split(/\s+/); // ['script-src', ...sources]
  const nonScript = directives.filter((_, i) => i !== scriptSrcIdx);

  tokens = tokens.filter((t) => t !== "'unsafe-inline'"); // the whole point
  const PIN_QUOTED = "'" + PRINT_SCRIPT_PIN + "'"; // CSP token carries quotes
  if (!tokens.includes(PIN_QUOTED)) {
    // Insert right after 'self' (or as first source) — converges the stale-
    // source path byte-identically to the canonical public/_headers policy.
    const selfIdx = tokens.indexOf("'self'");
    tokens.splice(selfIdx >= 0 ? selfIdx + 1 : 1, 0, PIN_QUOTED);
  }
  const newScriptSrc = tokens.join(' ');

  const afterValue = [...nonScript.slice(0, scriptSrcIdx), newScriptSrc, ...nonScript.slice(scriptSrcIdx)].join('; ');
  const after = indent + 'Content-Security-Policy: ' + afterValue;

  // Surgical assertions — every other directive byte-identical.
  const origMap = new Map();
  for (const d of directives) origMap.set(d.split(/\s+/)[0], d);
  const newMap = new Map();
  for (const d of afterValue.split('; ').map((d) => d.trim()).filter(Boolean)) newMap.set(d.split(/\s+/)[0], d);
  let surgical = origMap.size === newMap.size;
  for (const [k, v] of origMap) if (k !== 'script-src' && newMap.get(k) !== v) surgical = false;
  if (bad(!surgical, 'T5: non-script-src directives changed — CSP transform must be surgical')) return;

  // script-src invariants.
  if (bad(/'unsafe-inline'|'unsafe-eval'|data:|blob:/.test(newScriptSrc),
    'T5: script-src still carries an unsafe token: ' + newScriptSrc)) return;
  if (bad((newScriptSrc.match(/sha256-/g) || []).length !== 1,
    'T5: script-src must carry EXACTLY ONE sha256 pin (the print script)')) return;
  if (bad(!newScriptSrc.includes(PRINT_SCRIPT_PIN), 'T5: print pin missing from script-src')) return;

  // style invariants (React inline style attrs + fonts).
  const styleElem = newMap.get('style-src-elem') || '';
  const styleAttr = newMap.get('style-src-attr') || '';
  if (bad(!styleAttr.includes("'unsafe-inline'"),
    "T5: style-src-attr lost 'unsafe-inline' — 184 React style attrs would break")) return;
  if (bad(!styleElem.includes("'unsafe-inline'"),
    "T5: style-src-elem lost 'unsafe-inline' — runtime <style> would break")) return;

  const afterBytes = Buffer.byteLength(afterValue, 'utf8');
  if (bad(afterBytes > MAX_CSP_BYTES,
    'T5: CSP value is ' + afterBytes + ' bytes — over the proven-working ' + MAX_CSP_BYTES +
    ' threshold (Cloudflare silently drops oversized headers, P3 incident)')) return;

  lines[cspIdx] = after;
  fs.writeFileSync(headersPath, lines.join('\n'));
  stats.cspBefore = beforeBytes; stats.cspAfter = afterBytes;
  ok('T5 CSP: ' + beforeBytes + ' → ' + afterBytes + ' bytes; script-src unsafe-token-free, pin present, transform surgical');
}

// ─── Core ────────────────────────────────────────────────────────────────────
function processHtmlFile(file, stats, writeFile) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = scanScripts(html);
  const beforeCount = scripts.length;

  // T9 — hard attributes on executable inline scripts are build-aborting.
  for (const s of scripts) {
    if (s.kind === 'inline' && s.hardAttr) {
      bad(true, 'T9: ' + file + ' has an executable inline <script' + s.attrsRaw.slice(0, 60) +
        '> with async/defer/nonce/integrity — cannot externalize safely. ABORTING.');
      return false;
    }
  }

  // Build units: merge contiguous bare flight runs; everything else standalone.
  const units = [];
  let group = null;
  let groupEnd = -1;
  for (const s of scripts) {
    if (s.kind !== 'inline') continue;
    const joinable =
      group !== null &&
      s.flight && s.attrsRaw.trim() === '' &&
      s.start - groupEnd <= GROUP_GAP;
    if (joinable) {
      group.chunks.push(s);
      group.end = s.end; // keep the group's span in sync — rewrite slices depend on it
      groupEnd = s.end;
    } else {
      if (group) units.push(group);
      group = { chunks: [s], start: s.start, end: s.end, attrsRaw: s.attrsRaw, type: s.type };
      groupEnd = s.end;
    }
  }
  if (group) units.push(group);

  if (units.length === 0) {
    stats.unchanged++;
    // T1/T4 still validated for this file below via re-scan.
    return { html, beforeCount, scripts };
  }

  // Materialize unit files (content-addressed, deduped) + rewrite positions.
  let out = html;
  let rewritten = '';
  let cursor = 0;
  const refs = []; // ordered src refs for T3
  for (const u of units) {
    const content = u.chunks.map((c) => c.content).join('\n');
    if (bad(content.trim().length === 0, 'unit with empty content in ' + file)) return false;
    const hash = sha256hex(content);
    const rel = INLINE_DIR + '/' + hash + '.js';
    // ALWAYS write to the OUT ROOT (site-root URL space): /_next/static/ is a
    // top-level dir — nested pages (out/pdf-merger/index.html) must NOT nest it.
    const abs = path.join(OUT_DIR, INLINE_DIR, hash + '.js');
    writeFile(abs, content, hash);
    refs.push({ abs, content });
    const srcAttr = ' src="' + INLINE_PREFIX + hash + '.js"';
    // Preserve the first script's attrs verbatim (id=, type=module, ...);
    // merged groups are bare by construction (attrsRaw === '').
    const attrs = u.attrsRaw;
    const tag = '<script' + attrs + srcAttr + '></script>';
    rewritten += out.slice(cursor, u.start) + tag;
    cursor = u.end;
  }
  rewritten += out.slice(cursor);
  out = rewritten;

  // T4 accounting.
  const afterScripts = scanScripts(out);
  const expectedAfter = beforeCount - scripts.filter((s) => s.kind === 'inline').length + units.length;
  if (bad(afterScripts.length !== expectedAfter,
    'T4: ' + file + ' script-tag count ' + afterScripts.length + ' != expected ' + expectedAfter)) return false;

  // T1 — zero executable inline scripts remain.
  const leftover = afterScripts.filter((s) => s.kind === 'inline');
  if (bad(leftover.length !== 0,
    'T1: ' + file + ' still has ' + leftover.length + ' executable inline script(s)')) return false;

  // T6 — data blocks untouched (count preserved).
  const dataBefore = scripts.filter((s) => s.kind === 'data').length;
  const dataAfter = afterScripts.filter((s) => s.kind === 'data').length;
  if (bad(dataBefore !== dataAfter, 'T6: data-block count changed in ' + file)) return false;

  // T3 — order/content preservation: referenced files, in tag order, must
  // reconstruct the exact original inline content sequence.
  const refOrder = [];
  for (const m of out.matchAll(/<script\b[^>]*src="\/_next\/static\/inline\/([0-9a-f]{64})\.js"[^>]*>/g)) {
    refOrder.push(m[1]);
  }
  if (bad(refOrder.length !== units.length,
    'T3: ' + file + ' references ' + refOrder.length + ' inline files, expected ' + units.length)) return false;
  for (let i = 0; i < units.length; i++) {
    const content = fs.readFileSync(refs[i].abs, 'utf8');
    if (bad(content !== units[i].chunks.map((c) => c.content).join('\n'),
      'T3: ' + file + ' unit ' + i + ' content mismatch')) return false;
    if (bad(refOrder[i] !== sha256hex(content),
      'T3: ' + file + ' unit ' + i + ' out of order (ref hash != content hash)')) return false;
  }

  fs.writeFileSync(file, out);
  stats.pagesChanged++;
  stats.inlineScripts += units.reduce((n, u) => n + u.chunks.length, 0);
  stats.units += units.length;
  stats.mergedAway += units.reduce((n, u) => n + u.chunks.length - 1, 0);
  return true;
}

// ─── Main ────────────────────────────────────────────────────────────────────
function main() {
  console.log('🔒 externalize-inline-scripts — out="' + OUT_DIR + '"');
  const stats = { pagesScanned: 0, pagesChanged: 0, unchanged: 0, inlineScripts: 0, units: 0, mergedAway: 0, filesWritten: 0, cspBefore: 0, cspAfter: 0 };

  if (bad(!fs.existsSync(OUT_DIR), 'ABORT: ' + OUT_DIR + ' does not exist')) process.exit(1);

  verifyPrintPin();
  if (failures > 0) process.exit(1);

  const htmlFiles = walkFiles(OUT_DIR, (_f, n) => n.endsWith('.html'));
  if (bad(htmlFiles.length === 0, 'no .html files found in ' + OUT_DIR)) process.exit(1);
  stats.pagesScanned = htmlFiles.length;

  const written = new Map(); // hash → abs path (dedupe)
  const writeFile = (abs, content, hash) => {
    if (written.has(hash)) { stats.dedupe = (stats.dedupe || 0) + 1; return; }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
    written.set(hash, abs);
    stats.filesWritten++;
  };

  for (const f of htmlFiles) {
    const res = processHtmlFile(f, stats, writeFile);
    if (res === false) process.exit(1);
  }

  // T2 — every written file re-reads; filename hash == content hash.
  let t2ok = true;
  for (const [hash, abs] of written) {
    const content = fs.readFileSync(abs, 'utf8');
    if (content.trim().length === 0 || sha256hex(content) !== hash) { t2ok = false; break; }
  }
  bad(!t2ok, 'T2: written file hash/content mismatch');
  ok('T2 all ' + written.size + ' unique files verified');

  // T5 — CSP transform (out/_headers).
  transformCsp(path.join(OUT_DIR, '_headers'), stats);

  // T7 — deployment file budget.
  const totalFiles = walkFiles(OUT_DIR, () => true).length;
  info('   out/ total files: ' + totalFiles + ' (limit 20,000, gate 19,000)');
  bad(totalFiles > MAX_TOTAL_FILES, 'T7: out/ has ' + totalFiles + ' files — over the 19,000 gate');

  // ─── Report ───
  console.log('────────────────────────────────────────────');
  console.log('   pages scanned:        ' + stats.pagesScanned);
  console.log('   pages changed:        ' + stats.pagesChanged);
  console.log('   pages unchanged:      ' + (stats.unchanged || 0));
  console.log('   inline scripts:       ' + stats.inlineScripts + ' → ' + stats.units + ' external files (' + (stats.mergedAway || 0) + ' merged away)');
  console.log('   unique files written: ' + stats.filesWritten + (stats.dedupe ? ' (+' + stats.dedupe + ' dedupe hits)' : ''));
  console.log('   CSP value bytes:      ' + stats.cspBefore + ' → ' + stats.cspAfter);
  console.log('────────────────────────────────────────────');

  if (failures > 0) {
    console.error('RESULT: ❌ ' + failures + ' self-test failure(s) — BUILD MUST FAIL (deploying would silently break tools or silently keep grade A).');
    process.exit(1);
  }
  console.log('RESULT: ✅ all self-tests passed — pages are externalized and CSP is hash-mode (A+ path).');
}

main();
