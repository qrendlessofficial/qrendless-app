// PHASE A DEEP — per-tool state matrix + element ledger. Resumable rows, self-healing.
// cd /home/z/my-project && NODE_PATH=$PWD/node_modules timeout 560 node audit/scripts/deep.cjs --url=/x --arch=A
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const BASE = 'http://localhost:3000';
const A = '/home/z/my-project/audit';
const FX = `${A}/fixtures`;
const args = {};
process.argv.slice(2).forEach((s) => { const m = s.match(/^--([^=]+)(?:=(.*))?$/); if (m) args[m[1]] = m[2] === undefined ? true : m[2]; });
const URL_ = args.url || '/';
const ARCH = (args.arch || 'H').toUpperCase();
const slug = URL_.replace(/\//g, '_').replace(/[^a-zA-Z0-9_\-]/g, '') || 'home';
const SHOTDIR = `${A}/shots/deep/${slug}`;
fs.mkdirSync(SHOTDIR, { recursive: true });
function serverAlive() { try { execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf8' }); return true; } catch { return false; } }
async function ensureServer() {
  if (serverAlive()) return;
  spawn('setsid', ['bash', '-c', 'cd /home/z/my-project && NODE_OPTIONS=--max-old-space-size=1400 node node_modules/.bin/next dev -p 3000 --webpack >> dev.log 2>&1 < /dev/null'], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5000)); if (serverAlive()) return; }
  throw new Error('server did not come back');
}
const elRows = [], stRows = [];
const el = (state, sel, label, type, r, status, note) => elRows.push([URL_, state, sel.slice(0, 80), String(label).slice(0, 60), type, r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}` : '', status, String(note).slice(0, 100)].join('|'));
const st = (state, device, shot, status, note) => stRows.push([URL_, state, device, shot, status, String(note).slice(0, 220)].join('|'));
const ENUM = () => {
  const sel = 'button, a[href], input, select, textarea, summary, label, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="slider"], [tabindex], [onclick], [contenteditable], canvas';
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue;
    const st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none') continue;
    out.push({ tag: el.tagName.toLowerCase(), type: (el.getAttribute('type') || el.getAttribute('role') || '').slice(0, 20), label: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || '').trim().slice(0, 60), x: r.x, y: r.y, w: r.width, h: r.height });
  }
  return out;
};
(async () => {
  await ensureServer();
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 140)); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e).slice(0, 140)));
  await page.goto(BASE + URL_, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${SHOTDIR}/01-initial.png` });
  const els0 = await page.evaluate(ENUM);
  st('initial', '360x740', `shots/deep/${slug}/01-initial.png`, 'CAPTURED', `${els0.length} elements; console errors ${errors.length}`);
  for (const e of els0) el('initial', e.tag + (e.type ? `[${e.type}]` : ''), e.label, e.type || e.tag, e, 'FOUND', '');
  // tabs/toggles/accordions + recursive discovery
  const expanders = page.locator('[role="tab"], summary, button[aria-expanded="false"]');
  const n = Math.min(await expanders.count(), 12);
  for (let i = 0; i < n; i++) {
    try {
      const t = ((await expanders.nth(i).textContent()) || '').trim().slice(0, 30);
      await expanders.nth(i).scrollIntoViewIfNeeded({ timeout: 1500 });
      await expanders.nth(i).click({ timeout: 2000 });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTDIR}/02-toggle-${i}.png` });
      const els = await page.evaluate(ENUM);
      const newOnes = els.filter((e) => !els0.some((o) => Math.abs(o.x - e.x) < 4 && Math.abs(o.y - e.y) < 4 && o.label === e.label));
      st(`toggle:${t}`, '360x740', `shots/deep/${slug}/02-toggle-${i}.png`, 'CAPTURED', `+${newOnes.length} new elements`);
      for (const e of newOnes) el(`toggle:${t}`, e.tag, e.label, e.type || e.tag, e, 'FOUND', 'revealed');
      el('initial', `expander#${i}`, t, 'expander', null, 'OPERATED', `+${newOnes.length}`);
    } catch {}
  }
  // input focused + keyboard (user-like: scroll input into center first)
  try {
    const inp = page.locator('input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]), textarea').first();
    await inp.scrollIntoViewIfNeeded({ timeout: 2500 });
    await inp.focus({ timeout: 2000 });
    await page.setViewportSize({ width: 360, height: 407 });
    await page.waitForTimeout(400);
    const r = await inp.boundingBox();
    const vis = r && r.y >= 0 && r.y + r.height <= 407;
    await page.screenshot({ path: `${SHOTDIR}/03-input-focused-kbd.png` });
    st('input-focused-kbd', '360x407', `shots/deep/${slug}/03-input-focused-kbd.png`, vis ? 'PASS' : 'FLAG', `focused input ${vis ? 'visible' : 'NOT visible'} at 55% viewport (scrolled into view first)`);
    await page.setViewportSize({ width: 360, height: 740 });
  } catch (e) { st('input-focused-kbd', '360x407', '', 'SKIP', String(e).slice(0, 60)); }
  // data entered / file chosen
  try {
    if (['A', 'D'].includes(ARCH)) {
      const fi = page.locator('input[type=file]').first();
      const fx = { A: [`${FX}/sample-1p.pdf`, `${FX}/img-small.jpg`], D: [`${FX}/barcode-ean13-valid.png`, `${FX}/qr-url-valid.png`] };
      let ok = false;
      for (const f of fx[ARCH]) { try { await fi.setInputFiles(f, { timeout: 3000 }); ok = true; break; } catch {} }
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `${SHOTDIR}/04-data-entered.png` });
      st('data-entered', '360x740', `shots/deep/${slug}/04-data-entered.png`, ok ? 'CAPTURED' : 'SKIP', ok ? 'file chosen' : 'no usable file input on initial view');
    } else {
      const inp = page.locator('input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]), textarea').first();
      await inp.fill('Test input 12345', { timeout: 3000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SHOTDIR}/04-data-entered.png` });
      st('data-entered', '360x740', `shots/deep/${slug}/04-data-entered.png`, 'CAPTURED', 'typed sample text');
    }
  } catch (e) { st('data-entered', '360x740', '', 'SKIP', String(e).slice(0, 70)); }
  // main action
  try {
    const btn = page.locator('button:visible').first();
    if (await btn.count()) {
      const t = ((await btn.textContent()) || '').trim().slice(0, 30);
      await btn.click({ timeout: 2500 });
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${SHOTDIR}/05-after-main-action.png` });
      st('after-main-action', '360x740', `shots/deep/${slug}/05-after-main-action.png`, 'CAPTURED', `clicked "${t}"`);
      el('after-main-action', 'first-visible-button', t, 'button', await btn.boundingBox().catch(() => null), 'OPERATED', 'clicked');
    }
  } catch (e) { st('after-main-action', '360x740', '', 'SKIP', String(e).slice(0, 70)); }
  // bottom + error + refresh
  try {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTDIR}/06-bottom.png` });
    st('bottom-viewport', '360x740', `shots/deep/${slug}/06-bottom.png`, 'CAPTURED', 'page bottom');
    await page.evaluate(() => window.scrollTo(0, 0));
  } catch {}
  try {
    if (['A', 'D'].includes(ARCH)) {
      const fi = page.locator('input[type=file]').first();
      await fi.setInputFiles(`${FX}/wrong-type.jpg`, { timeout: 3000 });
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${SHOTDIR}/07-error-wrongtype.png` });
      st('error-wrongtype', '360x740', `shots/deep/${slug}/07-error-wrongtype.png`, 'CAPTURED', 'wrong-type given');
    }
  } catch (e) { st('error-wrongtype', '360x740', '', 'SKIP', String(e).slice(0, 60)); }
  try {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTDIR}/08-after-refresh.png` });
    st('after-refresh', '360x740', `shots/deep/${slug}/08-after-refresh.png`, 'CAPTURED', 'reloaded');
  } catch (e) { st('after-refresh', '360x740', '', 'FAIL', String(e).slice(0, 70)); }
  fs.appendFileSync(`${A}/ELEMENTS.csv`, elRows.join('\n') + '\n');
  fs.appendFileSync(`${A}/STATES.csv`, stRows.join('\n') + '\n');
  if (errors.length) fs.appendFileSync(`${A}/console-errors.txt`, `${URL_}\n  ${errors.slice(0, 5).join('\n  ')}\n`);
  await browser.close();
  console.log(`DEEP DONE ${URL_}: ${elRows.length} el rows, ${stRows.length} states, errors ${errors.length}`);
})().catch((e) => { console.error('DEEP FAIL', String(e).slice(0, 150)); process.exit(1); });
