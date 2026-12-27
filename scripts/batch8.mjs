import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const routes = [
  ['qr-cat', '/qr-generator/communication'],
  ['bulk-cat', '/bulk-qr/communication'],
  ['customize-cat', '/qr-customize/communication'],
  ['barcode-type', '/barcode-generator/ean-13'],
  ['blog-post', '/blog/how-qr-codes-work'],
  ['qr-decoder', '/qr-decoder'],
  ['pdf-hub', '/pdf'],
  ['calculators-hub', '/calculators'],
];
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [name, route] of routes) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
  await page.waitForTimeout(1500);
  const a = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    const sc = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; })[0];
    return { vw, sw, innerSH: sc ? sc.scrollHeight : null, title: document.title.slice(0, 40) };
  });
  await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${name}.png`, fullPage: false });
  console.log(`${route} sw=${a.sw}/${a.vw} innerH=${a.innerSH} title="${a.title}"`);
  await ctx.close();
}
await browser.close();
console.log('DONE');
