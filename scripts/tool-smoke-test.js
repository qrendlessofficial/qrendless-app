/**
 * 1-by-1 Tool Smoke Test — visits every tool route in a mobile viewport,
 * captures console errors, page errors, failed requests, duplicate-key
 * React warnings, and basic interactivity counts.
 *
 * Dev-server memory management: Turbopack dev accumulates compiled state and
 * the sandbox OOM-kills next-server at ~3.2GB RSS after ~100-200 route
 * compiles. This script therefore (a) warms routes in chunks of CHUNK=40,
 * (b) proactively restarts the dev server between chunks, and (c) retries
 * each nav a few times to survive a death.
 *
 * Output: audit-reports/tool-smoke-results.json
 * Usage: node scripts/tool-smoke-test.js [concurrency]
 */
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';
const CONCURRENCY = parseInt(process.argv[2] || '2', 10);
const CHUNK = 15;               // routes per server lifetime (OOM guard)
const OUT = path.join(__dirname, '..', 'audit-reports', 'tool-smoke-results.json');
const PROJECT = path.join(__dirname, '..');

// ── Route inventory ─────────────────────────────────────────────────────────
function extractRoutes() {
  const rc = fs.readFileSync(path.join(PROJECT, 'src', 'lib', 'route-config.ts'), 'utf-8');
  const tools = [...rc.matchAll(/\{ mode:\s*'[^']*',\s*path:\s*'([^']+)',\s*priority:\s*([\d.]+)\s*\}/g)].map(m => m[1]);
  const utilMatch = rc.match(/UTILITY_ROUTES[\s\S]*?=\s*\[([\s\S]*?)\n\]/);
  const utils = utilMatch ? [...utilMatch[1].matchAll(/path:\s*'([^']+)'/g)].map(m => m[1]) : [];
  return [...tools, ...utils];
}

const DYNAMIC_SAMPLES = [
  '/qr-generator/text/', '/qr-generator/url/', '/qr-generator/wifi/', '/qr-generator/vcard/',
  '/barcode-generator/ean-13/', '/barcode-generator/code-128/', '/barcode-generator/qr-code/',
  '/barcode-generator/upc-a/', '/barcode-generator/code-39/', '/barcode-generator/itf-14/',
  '/qr-customize/logo/', '/bulk-qr/url/', '/qr-generator/pdf-documents/',
];

const IGNORED_REQ = ['/cdn-cgi/trace', 'fonts.googleapis', 'favicon', 'google-analytics', 'googletagmanager', 'gtag'];
const IGNORED_CONSOLE = ['Download the React DevTools', '[fast-refresh]', 'Image was detected as the direct child'];

// ── Dev server lifecycle ────────────────────────────────────────────────────
function serverAlive() {
  try {
    const out = execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf-8' });
    return out.trim() === '200';
  } catch { return false; }
}
let serverProc = null;
function freeMemMB() {
  try {
    const out = execSync('free -m | awk "/^Mem:/ {print $7}"', { encoding: 'utf-8' });
    return parseInt(out.trim(), 10);
  } catch { return 4096; }
}
function startServer() {
  // wait for enough free memory before booting (OOM guard)
  for (let i = 0; i < 20 && freeMemMB() < 2200; i++) execSync('sleep 2');
  serverProc = spawn('./node_modules/.bin/next', ['dev', '-p', '3000'], {
    cwd: PROJECT,
    detached: false,
    stdio: ['ignore', 'ignore', 'ignore'],
    env: process.env,
  });
  serverProc.unref();
  // wait for readiness
  for (let i = 0; i < 45; i++) {
    if (serverAlive()) return true;
    execSync('sleep 1');
  }
  return false;
}
function restartServer() {
  try { execSync('pkill -f "next dev" 2>/dev/null || true'); } catch {}
  try { execSync('pkill -f "next-server" 2>/dev/null || true'); } catch {}
  execSync('sleep 2');
  return startServer();
}

async function testRoute(browser, route) {
  const url = BASE + route;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  const warnings = [];
  const failedReqs = [];
  let pageError = null;
  let inputCount = 0, buttonCount = 0, bodyTextLen = 0, title = '';

  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (IGNORED_CONSOLE.some(i => text.includes(i))) return;
    if (type === 'error') errors.push(text.slice(0, 300));
    else if (type === 'warning' && /same key|deprecat|act\(/.test(text)) warnings.push(text.slice(0, 300));
  });
  page.on('pageerror', (err) => { pageError = String(err).slice(0, 400); });
  page.on('requestfailed', (req) => {
    const u = req.url();
    if (IGNORED_REQ.some(i => u.includes(i))) return;
    failedReqs.push(`${req.failure()?.errorText || 'fail'} ${u.slice(0, 160)}`);
  });
  page.on('response', (res) => {
    const u = res.url();
    if (IGNORED_REQ.some(i => u.includes(i))) return;
    if (res.status() >= 400 && u.startsWith(BASE)) failedReqs.push(`${res.status()} ${u.slice(0, 160)}`);
  });

  try {
    let lastErr = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await page.goto(url, { waitUntil: 'load', timeout: 60000 });
        lastErr = null;
        break;
      } catch (e) {
        lastErr = e;
        // server may have died — restart and retry
        if (!serverAlive()) await restartServer();
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    if (lastErr) throw lastErr;
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => ({
      inputs: document.querySelectorAll('input, textarea, select').length,
      buttons: document.querySelectorAll('button').length,
      textLen: (document.body.innerText || '').length,
      title: document.title,
      h1: document.querySelector('h1')?.innerText?.slice(0, 80) || '',
    }));
    inputCount = m.inputs; buttonCount = m.buttons; bodyTextLen = m.textLen; title = m.title;
  } catch (e) {
    pageError = pageError || ('NAV: ' + String(e).slice(0, 300));
  }
  await ctx.close();
  const issues = [];
  if (pageError) issues.push('PAGEERROR: ' + pageError);
  for (const e of errors) issues.push('CONSOLE: ' + e);
  for (const w of warnings) issues.push('REACT-WARN: ' + w);
  for (const r of failedReqs) issues.push('REQ: ' + r);
  if (bodyTextLen < 200 && !pageError) issues.push(`THIN-CONTENT: ${bodyTextLen} chars`);
  if (inputCount === 0 && buttonCount === 0 && !route.startsWith('/blog') && !pageError) issues.push('NO-INTERACTIVE');
  return { route, status: issues.length ? 'ISSUES' : 'OK', issues, meta: { inputCount, buttonCount, bodyTextLen, title: title.slice(0, 70) } };
}

async function main() {
  let routes;
  if (fs.existsSync('/tmp/routes-browser.txt')) {
    routes = fs.readFileSync('/tmp/routes-browser.txt', 'utf-8').trim().split('\n').filter(Boolean);
    console.log('Using custom route list from /tmp/routes-browser.txt');
  } else {
    routes = [...extractRoutes(), ...DYNAMIC_SAMPLES];
  }
  console.log(`Testing ${routes.length} routes, concurrency ${CONCURRENCY}, chunk ${CHUNK}`);
  if (!serverAlive()) {
    if (!await startServer()) { console.error('Cannot start dev server'); process.exit(1); }
  }
  const browser = await chromium.launch();
  const results = [];
  let idx = 0;
  let restarting = false;
  async function worker() {
    while (idx < routes.length) {
      const my = idx++;
      const r = await testRoute(browser, routes[my]);
      results.push(r);
      const bad = r.status === 'ISSUES' ? ` → ${r.issues.length} issue(s): ${r.issues[0]?.slice(0, 90)}` : '';
      console.log(`  [${results.length}/${routes.length}] ${r.route}${bad}`);
      // proactive restart between chunks (guarded against double-fire)
      if (results.length % CHUNK === 0 && results.length < routes.length) {
        if (!restarting) {
          restarting = true;
          console.log('  — chunk boundary: restarting dev server to bound memory —');
          await restartServer();
          restarting = false;
        } else {
          // another worker is restarting; wait until it is done
          while (restarting) await new Promise(r2 => setTimeout(r2, 1000));
        }
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await browser.close();
  const bad = results.filter(r => r.status === 'ISSUES');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ testedAt: new Date().toISOString(), total: results.length, ok: results.length - bad.length, issues: bad, all: results }, null, 2));
  console.log(`\nDone. ${results.length} routes, ${bad.length} with issues → ${OUT}`);
  const byIssue = {};
  for (const b of bad) for (const i of b.issues) { const k = i.split(':')[0]; byIssue[k] = (byIssue[k] || 0) + 1; }
  console.log('Issue summary:', JSON.stringify(byIssue, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
