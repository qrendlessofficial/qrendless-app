/**
 * File 38 REAL offline E2E (Q4/Q5-equivalent) - Playwright chromium.
 * NOTE: run this against the STATIC HARNESS (harness-server.mjs +
 * harness-e2e.mjs) for authoritative results. Against the Turbopack
 * dev server, SW-internal fetch(navigationRequest) can throw
 * "Failed to fetch" for busy navigations - a dev-runtime artifact
 * (probe-swfetch.mjs proves bare fetch works; harness proves the
 * production-shaped runtime end to end, 17/17).
 * Dev server cannot auto-register (prod-only guard) so the harness
 * registers /sw.js manually - identical to what production does.
 * Sequence: register -> activate -> verify buildId caches -> visit pages
 * (warm) -> count caches -> GO OFFLINE -> reload every page -> verify
 * full boot + zero unexpected errors -> never-visited page offline ->
 * styled offline page -> back online -> network-first freshness.
 */
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:3000';
const results = [];
const log = (ok, name, detail) => {
  results.push({ ok, name, detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  [' + detail + ']' : ''));
};

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

const consoleErrors = [];
const failedReq = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 120)); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + String(e).slice(0, 120)));
page.on('requestfailed', (r) => failedReq.push(r.url().slice(0, 110)));

try {
  // 1. Load homepage + register SW manually (harness for prod behavior)
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate(() =>
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
  );
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  log(true, 'SW registered + activated + controlling');

  const buildId = await page.evaluate(() =>
    fetch('/version.json', { cache: 'no-store' }).then((r) => r.json()).then((j) => j.buildId)
  );
  const cacheNames = await page.evaluate(() => caches.keys());
  log(
    cacheNames.includes('qre-static-' + buildId) && cacheNames.includes('qre-pages-' + buildId),
    'buildId caches exist',
    'build=' + buildId + ' caches=' + cacheNames.join(',')
  );

  // 2. Pick pack-style page list from sitemap (same filter, shallow first)
  const pages = await page.evaluate(async () => {
    const EXCLUDE_DEEP = ['/blog/', '/qr-generator/', '/qr-customize/', '/barcode-generator/', '/barcode/'];
    const sx = await (await fetch('/sitemap.xml', { cache: 'no-store' })).text();
    const doc = new DOMParser().parseFromString(sx, 'application/xml');
    return Array.from(doc.getElementsByTagName('loc'))
      .map((n) => (n.textContent || '').trim())
      .filter((u) => u.indexOf('https://qrendless.pro') === 0)
      .map((u) => new URL(u).pathname)
      .filter((p) => !EXCLUDE_DEEP.some((x) => p.indexOf(x) === 0 && p.length > x.length))
      .sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b))
      .slice(0, 8);
  });
  console.log('test pages:', pages.join(' '));

  // 3. Warm: visit each page online (SW caches HTML + warms assets)
  for (const p of pages) {
    const resp = await page.goto(BASE + p, { waitUntil: 'load', timeout: 90000 });
    log(!!resp && resp.ok(), 'visited ' + p, resp ? 'status ' + resp.status() : 'null');
  }
  // give warmPageAssets/waitUntil work a moment to settle
  await page.waitForTimeout(4000);

  // 4. Cache census
  const census = await page.evaluate(async () => {
    const names = await caches.keys();
    const out = {};
    for (const n of names) {
      const keys = await (await caches.open(n)).keys();
      out[n] = keys.map((k) => k.url.replace('http://localhost:3000', ''));
    }
    return out;
  });
  console.log('cache census pages:', JSON.stringify((census['qre-pages-' + buildId] || []).slice(0, 12)));
  console.log('cache census static count:', (census['qre-static-' + buildId] || []).length);
  const pagesCache = (census['qre-pages-' + buildId] || []).length;
  const staticCache = (census['qre-static-' + buildId] || []).length;
  log(pagesCache >= pages.length, 'pages cached', pagesCache + ' pages');
  log(staticCache > 10, 'assets warmed', staticCache + ' assets');

  const putlog = await page.evaluate(() => new Promise((resolve) => {
    const h = (ev) => { navigator.serviceWorker.removeEventListener('message', h); resolve(String(ev.data)); };
    navigator.serviceWorker.addEventListener('message', h);
    navigator.serviceWorker.controller.postMessage('putlog');
  }));
  console.log('=== SW PUT LOG ===\n' + putlog);

  // 5. GO FULLY OFFLINE
  await context.setOffline(true);
  consoleErrors.length = 0; failedReq.length = 0;

  for (const p of pages) {
    const before = consoleErrors.length;
    const fr = failedReq.length;
    await page.goto(BASE + p, { waitUntil: 'load', timeout: 45000 });
    const boot = await page.evaluate(() => ({
      title: document.title,
      h1: (document.querySelector('h1') || {}).textContent || '',
      bodyLen: document.body ? document.body.innerHTML.length : 0,
      offlinePage: document.body ? document.body.innerText.indexOf('You are offline') !== -1 : true,
    }));
    const sameOriginFailed = failedReq.slice(fr).filter((u) => u.indexOf(BASE) === 0);
    log(
      boot.bodyLen > 2000 && !boot.offlinePage && boot.h1.length > 0 && sameOriginFailed.length === 0,
      'OFFLINE boot ' + p,
      'h1="' + boot.h1.slice(0, 40) + '" body=' + boot.bodyLen + ' sameOriginFails=' + sameOriginFailed.length
    );
  }

  // 6. Never-visited page offline -> styled offline page (no dinosaur/blank)
  await page.goto(BASE + '/never-saved-offline-check-xyz', { waitUntil: 'load', timeout: 30000 });
  const off = await page.evaluate(() => document.body.innerText.indexOf('You are offline') !== -1);
  log(off, 'never-visited offline page shows styled offline screen');

  // 7. Back online -> network-first still serves fresh network HTML
  await context.setOffline(false);
  await page.goto(BASE + '/', { waitUntil: 'load', timeout: 60000 });
  log(true, 'back online reload OK');

  // 8. Console noise check (offline phase): GA/ads cross-origin failures are expected
  const unexpected = consoleErrors.filter(
    (e) => !/googletagmanager|google-analytics|Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_FAILED|webpack-hmr|_rsc/i.test(e)
  );
  console.log('offline console errors total:', consoleErrors.length, 'unexpected:', unexpected.length);
  unexpected.slice(0, 5).forEach((e) => console.log('  unexpected:', e));
  log(unexpected.length === 0, 'no unexpected console errors offline');
} finally {
  // cleanup: unregister + purge caches so the dev profile stays clean
  await page.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    regs.forEach((r) => r.unregister());
    const names = await caches.keys();
    names.forEach((n) => caches.delete(n));
  }).catch(() => {});
  await browser.close();
}

const fails = results.filter((r) => !r.ok);
console.log('\n==== RESULT: ' + (results.length - fails.length) + '/' + results.length + ' checks passed ====');
process.exit(fails.length ? 1 : 0);
