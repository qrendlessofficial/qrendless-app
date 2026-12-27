import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
import fs from 'fs';
const OUT = '/home/z/my-project/audit-shots/mobile-before';
const routes = [
  ['blog', '/blog'],
  ['loan-calculator', '/loan-calculator'],
  ['pdf-merger', '/pdf-merger'],
  ['image-resizer', '/image-resizer'],
  ['about', '/about'],
  ['qr-scanner', '/qr-scanner'],
];
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [name, route] of routes) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 45000 }); } catch {}
  await page.waitForTimeout(1800);
  const a = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, title: document.title.slice(0,50) }));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`${route} sw=${a.sw} vw=${a.vw} title=${a.title}`);
  await ctx.close();
}
await browser.close();
console.log('DONE');
