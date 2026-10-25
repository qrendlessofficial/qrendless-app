/* Minimal probe 2: per-path fetch(navigateRequest) behavior map */
import { chromium } from '@playwright/test';
const BASE = 'http://localhost:3000';
const PATHS = ['/', '/about/', '/age-calculator/', '/xprobe/anything', '/barcode-embed/'];
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
const reg = await page.evaluate(async () => {
  const old = await navigator.serviceWorker.getRegistrations();
  for (const r of old) await r.unregister();
  const r = await navigator.serviceWorker.register('/test-sw.js', { scope: '/' });
  const sw = r.installing || r.waiting || r.active;
  if (sw.state !== 'activated') {
    await new Promise((res) => {
      sw.addEventListener('statechange', function h(e) {
        if (e.target.state === 'activated') { sw.removeEventListener('statechange', h); res(); }
      });
      setTimeout(res, 8000);
    });
  }
  return 'registered scope=' + r.scope + ' state=' + (r.active && r.active.state);
});
console.log(reg);
await page.waitForTimeout(1500);

for (const p of PATHS) {
  try {
    const resp = await page.goto(BASE + p, { waitUntil: 'load', timeout: 20000 });
    const body = await page.evaluate(() => document.body.innerText.slice(0, 120).replace(/\n/g, ' '));
    console.log(p, '->', resp && resp.status(), '|', body);
  } catch (e) {
    console.log(p, '-> GOTO FAILED:', String(e).slice(0, 90));
  }
}

await page.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  regs.forEach((r) => r.unregister());
}).catch(() => {});
await browser.close();
