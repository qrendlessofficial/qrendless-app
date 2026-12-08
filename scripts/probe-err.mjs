import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const vp of [{ w: 390, h: 844 }, { w: 1440, h: 900 }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.w < 800, hasTouch: vp.w < 800 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 300)));
  try { await page.goto('http://localhost:3000/qr-generator/communication', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
  await page.waitForTimeout(3000);
  const crashed = await page.evaluate(() => /Something went wrong/.test(document.body.innerText));
  console.log(`viewport ${vp.w}: crashed=${crashed}`);
  console.log(errs.slice(0, 5).join('\n') || 'no console errors');
  await ctx.close();
}
await browser.close();
