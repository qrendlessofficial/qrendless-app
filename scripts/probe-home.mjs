import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
page.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 160)));
try { await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(2500);
let info = await page.evaluate(() => ({
  h: document.body.scrollHeight,
  footer: !!document.querySelector('footer'),
  footerH: document.querySelector('footer')?.getBoundingClientRect().height ?? null,
  sections: [...document.querySelectorAll('main section, section')].length,
  lastText: document.body.innerText.slice(-300),
}));
console.log('BEFORE SCROLL', JSON.stringify(info));
// slow real scroll
for (let y = 0; y < 12000; y += 300) {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(120);
}
await page.waitForTimeout(1500);
info = await page.evaluate(() => ({
  h: document.body.scrollHeight,
  footer: !!document.querySelector('footer'),
  footerH: document.querySelector('footer')?.getBoundingClientRect().height ?? null,
}));
console.log('AFTER SCROLL', JSON.stringify(info));
console.log('ERRORS:', JSON.stringify(errs.slice(0, 6)));
await browser.close();
