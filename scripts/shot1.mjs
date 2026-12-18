import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const [name, route] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(1800);
const ok = await page.evaluate(() => document.title !== 'localhost' && document.body.innerText.length > 80);
const a = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${name}.png`, fullPage: true });
console.log(JSON.stringify({ route, ok, sw: a.sw, vw: a.vw }));
await browser.close();
process.exit(ok ? 0 : 1);
