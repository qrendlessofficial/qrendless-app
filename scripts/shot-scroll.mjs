import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const name = process.argv[2] || 'home';
const route = process.argv[3] || '/';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(1500);
// slow scroll to bottom to trigger lazy sections
const h = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < h; y += 600) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(180); }
await page.waitForTimeout(1200);
const H = await page.evaluate(() => document.body.scrollHeight);
console.log('scrollHeight:', H);
// shots: hero bottom area
await page.evaluate(() => document.querySelector('main')?.scrollIntoView());
await page.waitForTimeout(400);
await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${name}-s0.png` });
// mid
await page.evaluate((yy) => window.scrollTo(0, yy), Math.floor(H * 0.5));
await page.waitForTimeout(400);
await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${name}-smid.png` });
// bottom viewport (footer)
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(600);
await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${name}-sbottom.png` });
await browser.close();
console.log('DONE');
