// CAMERA TEST — fake camera live scan + permission + no-camera. Resumable rows.
// cd /home/z/my-project && NODE_PATH=$PWD/node_modules timeout 560 node audit/scripts/camera-test.cjs --url=/qr-scanner [--expect=QRENDLESS|qrendless.pro]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const BASE = 'http://localhost:3000';
const A = '/home/z/my-project/audit';
const args = {};
process.argv.slice(2).forEach((s) => { const m = s.match(/^--([^=]+)(?:=(.*))?$/); if (m) args[m[1]] = m[2] === undefined ? true : m[2]; });
const URL_ = args.url || '/qr-scanner';
const EXPECT = args.expect || 'qrendless.pro';
const slug = URL_.replace(/\//g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');
const SHOTS = `${A}/shots/deep/${slug}-camera`;
fs.mkdirSync(SHOTS, { recursive: true });
function serverAlive() { try { execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf8' }); return true; } catch { return false; } }
async function ensureServer() {
  if (serverAlive()) return;
  spawn('setsid', ['bash', '-c', 'cd /home/z/my-project && NODE_OPTIONS=--max-old-space-size=1400 node node_modules/.bin/next dev -p 3000 --webpack >> dev.log 2>&1 < /dev/null'], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5000)); if (serverAlive()) return; }
  throw new Error('server did not come back');
}
const st = (s, d, shot, status, note) => fs.appendFileSync(`${A}/STATES.csv`, [URL_, s, d, shot, status, String(note).slice(0, 250)].join('|') + '\n');
(async () => {
  await ensureServer();
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=/home/z/my-project/audit/fixtures/cam-qr.y4m'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.grantPermissions(['camera'], { origin: BASE }).catch(() => {});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e).slice(0, 140)));
  await page.goto(BASE + URL_, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(1400);
  // find a camera entry point: tab, or button with camera/start.
  // Retries with panel-verification: heavy pages hydrate late — a click before
  // hydration silently does nothing (Radix handlers not yet attached).
  let camOpen = false;
  for (let i = 0; i < 6 && !camOpen; i++) {
    const camTab = page.locator('[role="tab"]').filter({ hasText: /camera|scan/i }).first();
    await camTab.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(900);
    // deterministic check: the clicked Radix tab is actually selected
    camOpen = (await camTab.getAttribute('aria-selected').catch(() => null)) === 'true';
  }
  const clicked = camOpen;
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/01-idle.png` });
  const videoBox = await page.locator('video').first().boundingBox().catch(() => null);
  st('camera-idle', '360x740', `shots/deep/${slug}-camera/01-idle.png`, videoBox ? 'PASS' : 'FLAG', `video present: ${!!videoBox} ${videoBox ? Math.round(videoBox.width) + 'x' + Math.round(videoBox.height) : ''} (camera panel open: ${clicked})`);
  // start camera with retry + verify via Stop button appearing (cameraActive UI state)
  let liveOn = false;
  let sb = null;
  for (let i = 0; i < 5 && !liveOn; i++) {
    const startBtn = page.locator('button', { hasText: /^\s*(Start|Starting\u2026)\s*$/i }).first();
    sb = await startBtn.boundingBox().catch(() => null);
    await startBtn.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1600);
    liveOn = await page.locator('button', { hasText: /\bstop\b/i }).first().isVisible().catch(() => false);
  }
  st('camera-before-start', '360x740', '', sb && sb.height >= 40 && liveOn ? 'PASS' : 'FLAG', `start button ${sb ? Math.round(sb.width) + 'x' + Math.round(sb.height) : 'not found'}; LIVE: ${liveOn}`);
  let scanned = false;
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(1000);
    // deterministic: the Results panel header renders "<N> scanned" — N>0 means
    // the decode callback actually added a result (no reliance on list selectors).
    const count = await page.evaluate(() => { const els = [...document.querySelectorAll('span,div')].filter((e) => /^\d+\s+scanned$/.test((e.textContent || '').trim())); const m = els.length ? (els[0].textContent || '').match(/(\d+)\s+scanned/) : null; return m ? parseInt(m[1], 10) : 0; }).catch(() => 0);
    const bodyHit = await page.evaluate(() => document.body.textContent.includes('qrendless.pro')).catch(() => false);
    if (count > 0 || bodyHit) { scanned = true; break; }
  }
  await page.screenshot({ path: `${SHOTS}/02-live-scan.png` });
  const urlAfter = page.url();
  st('camera-live-scan', '360x740', `shots/deep/${slug}-camera/02-live-scan.png`, scanned ? 'CAPTURED' : 'FLAG', `scan "${EXPECT}" ${scanned ? 'FOUND' : 'NOT FOUND'}; URL ${urlAfter.includes(URL_.replace(/\//g, '')) ? 'unchanged (not auto-opened)' : 'CHECK: ' + urlAfter}`);
  const live = await page.evaluate(() => {
    const v = document.querySelector('video');
    const out = { videoInContainer: null, offscreenButtons: 0, docOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, stopBox: null, stopInViewport: null };
    if (v) { const r = v.getBoundingClientRect(); const p = v.parentElement.getBoundingClientRect(); out.videoInContainer = r.width <= p.width + 4 && r.height <= p.height + 4; }
    const btns = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0);
    out.offscreenButtons = btns.filter((b) => { const r = b.getBoundingClientRect(); return r.right > window.innerWidth + 4 || r.left < -4; }).length;
    const stop = btns.find((b) => /stop/i.test(b.textContent || ''));
    if (stop) { const r = stop.getBoundingClientRect(); out.stopBox = `${Math.round(r.width)}x${Math.round(r.height)}`; out.stopInViewport = r.y >= 0 && r.bottom <= window.innerHeight; }
    return out;
  }).catch(() => ({}));
  st('camera-live-layout', '360x740', '', (live.videoInContainer && !live.offscreenButtons && (live.docOverflowX || 0) <= 2) ? 'PASS' : 'FLAG', JSON.stringify(live));
  const stopBtn = page.locator('button', { hasText: /stop/i }).first();
  await stopBtn.scrollIntoViewIfNeeded().catch(() => {});
  const stopBox = await stopBtn.boundingBox().catch(() => null);
  await page.screenshot({ path: `${SHOTS}/03-before-stop.png` });
  await stopBtn.click({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1100);
  const stopped = await page.locator('video').first().evaluate((v) => !v.srcObject).catch(() => null);
  await page.screenshot({ path: `${SHOTS}/04-after-stop.png` });
  st('camera-stop', '360x740', `shots/deep/${slug}-camera/04-after-stop.png`, stopped === true ? 'PASS' : 'FLAG', `stop ${stopBox ? Math.round(stopBox.width) + 'x' + Math.round(stopBox.height) : '?'}; stream stopped: ${stopped}`);
  await ctx.close(); await browser.close();
  // permission denied
  await ensureServer();
  const b2 = await chromium.launch({ args: ['--no-sandbox', '--use-fake-device-for-media-stream'] });
  const c2 = await b2.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p2 = await c2.newPage();
  await p2.goto(BASE + URL_, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p2.waitForTimeout(1100);
  for (let i = 0; i < 5; i++) {
    const t2 = p2.locator('[role="tab"]').filter({ hasText: /camera|scan/i }).first();
    await t2.click({ timeout: 3000 }).catch(() => {});
    await p2.waitForTimeout(800);
    if ((await t2.getAttribute('aria-selected').catch(() => null)) === 'true') break;
  }
  await p2.waitForTimeout(400);
  for (let i = 0; i < 4; i++) {
    await p2.locator('button', { hasText: /^\s*(Start|Starting\u2026)\s*$/i }).first().click({ timeout: 3000 }).catch(() => {});
    await p2.waitForTimeout(1200);
    const err = await p2.getByText('Camera permission denied. Please allow camera access in your browser settings.').first().isVisible().catch(() => false)
      || await p2.getByText(/Camera error:/i).first().isVisible().catch(() => false);
    if (err) break;
  }
  await p2.waitForTimeout(2500);
  const denied = /denied|permission|allow|not available|no camera|error|not supported/i.test((await p2.textContent('body').catch(() => '')) || '');
  await p2.screenshot({ path: `${SHOTS}/05-permission.png` });
  st('camera-permission', '360x740', `shots/deep/${slug}-camera/05-permission.png`, denied ? 'CAPTURED' : 'FLAG', `permission state message shown: ${denied}`);
  await b2.close();
  // no camera
  await ensureServer();
  const b3 = await chromium.launch({ args: ['--no-sandbox'] });
  const c3 = await b3.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await c3.grantPermissions(['camera'], { origin: BASE }).catch(() => {});
  const p3 = await c3.newPage();
  await p3.goto(BASE + URL_, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p3.waitForTimeout(1100);
  for (let i = 0; i < 5; i++) {
    const t3 = p3.locator('[role="tab"]').filter({ hasText: /camera|scan/i }).first();
    await t3.click({ timeout: 3000 }).catch(() => {});
    await p3.waitForTimeout(800);
    if ((await t3.getAttribute('aria-selected').catch(() => null)) === 'true') break;
  }
  await p3.waitForTimeout(400);
  for (let i = 0; i < 4; i++) {
    await p3.locator('button', { hasText: /^\s*(Start|Starting\u2026)\s*$/i }).first().click({ timeout: 3000 }).catch(() => {});
    await p3.waitForTimeout(1500);
    const err = await p3.getByText(/Camera error:/i).first().isVisible().catch(() => false);
    if (err) break;
  }
  await p3.waitForTimeout(2500);
  const noCam = /camera error|no camera|not found|requested device|denied|error|not supported/i.test((await p3.textContent('body').catch(() => '')) || '');
  await p3.screenshot({ path: `${SHOTS}/06-nocamera.png` });
  st('camera-notfound', '360x740', `shots/deep/${slug}-camera/06-nocamera.png`, noCam ? 'CAPTURED' : 'FLAG', `no-camera message shown: ${noCam}`);
  await b3.close();
  if (errors.length) fs.appendFileSync(`${A}/console-errors.txt`, `${URL_} CAMERA\n  ${errors.slice(0, 5).join('\n  ')}\n`);
  console.log('CAMERA TEST DONE', URL_, '| scanned:', scanned);
})().catch((e) => { console.error('CAMERA FAIL', String(e).slice(0, 150)); process.exit(1); });
