// PHASE A SMOKE — all INVENTORY URLs x viewports. Resumable, self-healing, 3-worker pool.
// cd /home/z/my-project && NODE_PATH=$PWD/node_modules timeout 550 node audit/scripts/smoke.cjs --category="QR Codes" --tplFirst
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const BASE = 'http://localhost:3000';
const A = '/home/z/my-project/audit';
const SHOTS = `${A}/shots/smoke`;
const VPS = [{ w: 320, h: 568, d: 2 }, { w: 360, h: 740, d: 3, full: true }, { w: 375, h: 667, d: 2 }, { w: 390, h: 844, d: 3 }, { w: 412, h: 915, d: 2.6 }, { w: 430, h: 932, d: 3 }, { w: 768, h: 1024, d: 2 }, { w: 1366, h: 768, d: 1, full: true }];
const args = {};
process.argv.slice(2).forEach((s) => { const m = s.match(/^--([^=]+)(?:=(.*))?$/); if (m) args[m[1]] = m[2] === undefined ? true : m[2]; });
function serverAlive() { try { execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf8' }); return true; } catch { return false; } }
let bootPromise = null;
let navCount = 0;
let serverStart = Date.now();
function stopServer() { try { execSync('pkill -f "next dev" || true', { encoding: 'utf8' }); } catch {} try { execSync('pkill -f "next-server" || true', { encoding: 'utf8' }); } catch {} }
function serverRssMB() { try { const pid = execSync('pgrep -f next-server | head -1', { encoding: 'utf8' }).trim(); if (!pid) return 0; return parseInt(execSync(`ps -o rss= -p ${pid}`, { encoding: 'utf8' }).trim(), 10) / 1024; } catch { return 0; } }
async function ensureServer() {
  // bounded-lifetime server: recycle BEFORE out-of-heap RSS explodes (OOM guard)
  const stale = navCount >= 12 || (Date.now() - serverStart) > 180000 || serverRssMB() > 800;
  if (stale && serverAlive()) {
    console.log(`recycle server (navs=${navCount}, rss=${Math.round(serverRssMB())}MB)`);
    stopServer();
    serverStart = Date.now(); navCount = 0; bootPromise = null;
    await new Promise((resolve) => { let waited = 0; const die = () => { waited += 500; if (!serverAlive() || waited > 15000) return setTimeout(resolve, 2000); setTimeout(die, 500); }; die(); });
  }
  if (serverAlive()) return;
  if (bootPromise) { try { await bootPromise; return; } catch { bootPromise = null; } }
  bootPromise = new Promise((resolve, reject) => {
    spawn('setsid', ['bash', '-c', 'cd /home/z/my-project && NODE_OPTIONS=--max-old-space-size=1400 node node_modules/.bin/next dev -p 3000 --webpack >> dev.log 2>&1 < /dev/null'], { detached: true, stdio: 'ignore' }).unref();
    const poll = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5000)); if (serverAlive()) return resolve(); } bootPromise = null; reject(new Error('server did not come back')); };
    poll();
  });
  await bootPromise;
}
const invLines = fs.readFileSync(`${A}/INVENTORY.csv`, 'utf8').split('\n').filter(Boolean);
// purge stale harness-failure rows FIRST (never site verdicts) — before resume-set is computed
if (fs.existsSync(`${A}/STATES.csv`)) { const lines = fs.readFileSync(`${A}/STATES.csv`, 'utf8').split('\n').filter((l) => l && !l.includes('NAV_FAIL') && !l.includes('HARNESS')); fs.writeFileSync(`${A}/STATES.csv`, lines.join('\n') + '\n'); }
const hdr = invLines[0].split(',');
const iCat = hdr.indexOf('category'), iUrl = hdr.indexOf('URL'), iTpl = hdr.indexOf('template');
let urls = invLines.slice(1).map((l) => { const c = l.split(','); return { cat: c[iCat], url: c[iUrl], tpl: c[iTpl] }; });
if (args.category) urls = urls.filter((u) => u.cat === args.category);
if (args.template) urls = urls.filter((u) => u.tpl === args.template);
if (args.url) { const want = new Set(args.url.split(',')); urls = urls.filter((u) => want.has(u.url)); }
const done = new Set();
if (fs.existsSync(`${A}/STATES.csv`)) for (const l of fs.readFileSync(`${A}/STATES.csv`, 'utf8').split('\n').slice(1)) { const c = l.split('|'); if (c[1] === 'initial' && c[2] === '360x740') done.add(c[0]); }
urls = urls.filter((u) => !done.has(u.url) || args.force);
if (args.tplFirst) { const seen = new Set(); const first = [], rest = []; for (const u of urls) { if (!seen.has(u.tpl)) { seen.add(u.tpl); first.push(u); } else rest.push(u); } urls = first.concat(rest); }
if (args.limit) urls = urls.slice(0, parseInt(args.limit));
console.log('smoke urls:', urls.length, args.tplFirst ? '(template-first order)' : '');
const slug = (u) => u.replace(/\//g, '_').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 110) || 'home';
const ASSERT = () => {
  const out = { hOverflow: [], tinyInputs: 0, small: [], fixedOverlap: [], wideMedia: [], doubleScroll: false };
  const de = document.documentElement;
  if (de.scrollWidth > window.innerWidth + 2) {
    for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.right > window.innerWidth + 4) { out.hOverflow.push(el.tagName + '.' + String(el.className).slice(0, 40)); if (out.hOverflow.length >= 3) break; } }
  }
  for (const inp of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select')) {
    const r = inp.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (parseFloat(getComputedStyle(inp).fontSize) < 16) out.tinyInputs++;
  }
  const inter = document.querySelectorAll('button, a[href], summary, [role="button"], input, select, textarea');
  // FIXED/STICKY overlap — honest detection (v3): raw rect intersection produced false
  // positives from OFFSCREEN sticky elements (their natural in-flow position intersected
  // unrelated sections' boxes — e.g. PremiumHomePage demo card vs SEO link chips).
  // A real overlap = a tap at the target's center actually lands ON the overlay:
  // overlay must be viewport-visible AND elementFromPoint(center) must resolve inside it.
  // NOTE: runs BEFORE the SMALL loop because that loop scroll-probes below-fold targets
  // (scrollIntoViewIfNeeded also shifts nested scroll containers — never measured here).
  const vh0 = window.innerHeight, vw0 = window.innerWidth;
  const overlays = [];
  for (const f of document.querySelectorAll('body *')) {
    const st = getComputedStyle(f); if (st.position !== 'fixed' && st.position !== 'sticky') continue;
    const fr = f.getBoundingClientRect();
    if (!fr.width || !fr.height || fr.bottom <= 0 || fr.top >= vh0 || fr.right <= 0 || fr.left >= vw0) continue;
    if (st.visibility === 'hidden' || st.display === 'none' || parseFloat(st.opacity) < 0.05) continue;
    overlays.push(f);
  }
  for (const f of overlays) {
    for (const el of inter) {
      if (f.contains(el) || el.contains(f)) continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
      if (el.classList.contains('sr-only') || (r.width <= 2 && r.height <= 2)) continue; // invisible targets can't be meaningfully covered
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < 0 || cx >= vw0 || cy < 0 || cy >= vh0) continue; // target center must be on-screen
      const topEl = document.elementFromPoint(cx, cy);
      if (!topEl || topEl === el || el.contains(topEl) || topEl.contains(el)) continue; // reachable
      if (!f.contains(topEl)) continue; // covered by something else, not this overlay
      out.fixedOverlap.push(`${f.tagName}:${(f.textContent || '').trim().slice(0, 15)} covers ${el.tagName}:${(el.textContent || '').trim().slice(0, 15)}`);
      break;
    }
    if (out.fixedOverlap.length >= 3) break;
  }
  let n = 0; const s = [];
  const savedY = window.scrollY;
  for (const el of inter) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (getComputedStyle(el).visibility === 'hidden') continue;
    if (el.classList.contains('sr-only') || (r.width <= 2 && r.height <= 2)) continue; // a11y-only targets, not visual
    // Inline text links (HIG-exempt): an anchor with real text flowing inside a text
    // container (direct text-node siblings — p/li/SEO strips) is body-copy navigation;
    // icon-only links (no text flow) must still meet the floor via the hit-area probe.
    const par = el.parentElement;
    const inlineInText = !!par && Array.from(par.childNodes).some((nd) => nd.nodeType === 3 && nd.textContent.trim().length > 0);
    if (el.tagName === 'A' && inlineInText && (el.textContent || '').trim().length >= 8) continue;
    if (r.width < 44 || r.height < 44) {
      // Functional hit-area check (HIG-compliant): a visual box < 44px is fine when the
      // EFFECTIVE tap region extends beyond it (e.g. absolute ::before hit-area expansion).
      // Probe 14px above the visual box; if hit-testing still resolves to this element
      // (or a child), the tappable area is >= ~44px — not a defect.
      // Below-fold candidates: scroll into view first (elementFromPoint only works on-screen),
      // probe, and restore the page scroll so the 'initial' state semantics are kept.
      let rr = r;
      if (r.top < 0 || r.top >= window.innerHeight || r.bottom <= 0) {
        try { el.scrollIntoViewIfNeeded(true); } catch {}
        rr = el.getBoundingClientRect();
      }
      const px = Math.max(1, rr.left + rr.width / 2), py = Math.max(1, rr.top - 14);
      if (py > 1 && py < window.innerHeight) {
        const hit = document.elementFromPoint(px, py);
        if (hit === el || (hit && el.contains(hit))) continue;
      }
      n++; if (s.length < 3) s.push(`${el.tagName}:${(el.textContent || '').trim().slice(0, 18)}:${Math.round(r.width)}x${Math.round(r.height)}`);
    }
  }
  if (window.scrollY !== savedY) {
    document.documentElement.style.scrollBehavior = 'auto'; // instant, not smooth
    window.scrollTo(0, savedY);
    document.documentElement.style.scrollBehavior = '';
  }
  out.small = n ? [String(n), ...s] : [];
  for (const m of document.querySelectorAll('img, video, canvas, table, iframe, pre')) {
    const p = m.parentElement;
    if (!m.getBoundingClientRect().width || !p) continue;
    // a wide child inside an overflow-x:auto|scroll container is CORRECT design
    // (horizontal scroll container, e.g. shadcn Table wrapper) — not a defect
    const px = getComputedStyle(p).overflowX;
    if (m.scrollWidth > p.clientWidth + 4 && !/auto|scroll/.test(px)) { out.wideMedia.push(m.tagName); if (out.wideMedia.length >= 3) break; }
  }
  if (de.scrollHeight > window.innerHeight && document.body.scrollHeight > document.body.clientHeight + 4) out.doubleScroll = true;
  return out;
};
let navChain = Promise.resolve();
function runLocked(fn) { const p = navChain.then(fn, fn); navChain = p.catch(() => {}); return p; }
const VPSLite = [VPS[0], VPS[1], VPS[5], VPS[7]]; // 320, 360, 430, 1366 for variant sampling
function warm(url) { try { execSync(`curl -s -o /dev/null --max-time 60 ${BASE}${url}`, { encoding: 'utf8' }); } catch {} }
async function smokeOne(browser, u, idx) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  const errors = [], failed = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 140)); });
  page.on('requestfailed', (r) => { const x = r.url(); if (!x.includes('fonts.g') && !x.includes('google-analytics') && !x.includes('googletagmanager') && !x.includes('pagead') && !x.includes('crash/ingest')) failed.push(x.slice(0, 110)); });
  let ok = false;
  const vps = args.lite ? VPSLite : VPS;
  for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
    try {
      // warm-curl INSIDE the compile lock (compile happens here); goto runs unlocked & fast after
      await runLocked(async () => { await ensureServer(); if (!serverAlive()) return; warm(u.url); });
      await ensureServer();
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(BASE + u.url, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.waitForTimeout(800);
      ok = true;
    } catch (e) {
      console.log('NAVFAIL attempt', attempt, u.url);
      await new Promise((r) => setTimeout(r, 8000)); // let server breathe/recover
    }
  }
  if (!ok) {
    fs.appendFileSync(`${A}/STATES.csv`, `${u.url}|initial|360x740||FAIL|NAV_FAIL ${String(errors[0] || 'nav').slice(0, 60)}\n`);
    await ctx.close(); return;
  }
  navCount++;
  for (const vp of vps) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.waitForTimeout(vp.full ? 450 : 220);
    const a = await page.evaluate(ASSERT);
    const flags = [];
    if (a.hOverflow.length) flags.push('HOVERFLOW:' + a.hOverflow.join(';'));
    if (a.tinyInputs) flags.push('TINYINPUTS:' + a.tinyInputs);
    if (a.small.length) flags.push('SMALL:' + a.small.join(';'));
    if (a.fixedOverlap.length) flags.push('FIXEDOVERLAP:' + a.fixedOverlap.join(';'));
    if (a.wideMedia.length) flags.push('WIDEMEDIA:' + a.wideMedia.join(','));
    if (a.doubleScroll) flags.push('DOUBLESCROLL');
    let shot = '';
    if (vp.full || vp.w === 320) { shot = `shots/smoke/${slug(u.url)}-${vp.w}x${vp.h}.png`; try { await page.screenshot({ path: `${A}/${shot}` }); } catch {} }
    const notes = (flags.join(' ') + (errors.length ? ' CONSOLE:' + errors.slice(0, 2).join(';').slice(0, 140) : '') + (failed.length ? ' REQFAIL:' + failed.slice(0, 2).join(';').slice(0, 100) : '')).replace(/\|/g, '/').slice(0, 420);
    fs.appendFileSync(`${A}/STATES.csv`, `${u.url}|initial|${vp.w}x${vp.h}|${shot}|${flags.length ? 'FLAG' : 'PASS'}|${notes}\n`);
  }
  await ctx.close();
  if (idx % 10 === 0) console.log('done', idx + 1, '/', urls.length, u.url);
}
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const W = args.workers ? parseInt(args.workers, 10) : 1;
  let cursor = 0;
  async function worker(wid) {
    while (true) {
      const i = cursor++;
      if (i >= urls.length) break;
      if (!browser.isConnected()) { console.log('BROWSER DIED — stopping all workers'); break; }
      try { await smokeOne(browser, urls[i], i); } catch (e) {
        if (!browser.isConnected()) { console.log('BROWSER DIED — stopping all workers'); break; }
        console.log('WORKER-ERR', urls[i].url, String(e).slice(0, 90));
        fs.appendFileSync(`${A}/STATES.csv`, `${urls[i].url}|initial|360x740||FAIL|HARNESS ${String(e).slice(0, 80)}\n`);
      }
    }
  }
  await ensureServer();
  await Promise.all(Array.from({ length: W }, (_, k) => worker(k)));
  await browser.close();
  console.log('SMOKE BATCH COMPLETE:', urls.length);
})();
