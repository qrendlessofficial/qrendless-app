import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const routes = ['/bulk-qr/communication', '/qr-customize/communication'];
for (const route of routes) {
  for (let i = 0; i < 2; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 250)); });
    page.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 400)));
    try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
    await page.waitForTimeout(3000);
    const crashed = await page.evaluate(() => /Something went wrong/.test(document.body.innerText));
    console.log(`=== ${route} try${i + 1} crashed=${crashed}`);
    if (errs.length) console.log(errs.slice(0, 6).join('\n'));
    await ctx.close();
    if (!crashed) break;
  }
}
await browser.close();
