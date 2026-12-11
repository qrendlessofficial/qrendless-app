import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const [name, route] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(1800);
const ok = await page.evaluate(() => document.title !== 'localhost' && document.body.innerText.length > 80);
await page.screenshot({ path: `/home/z/my-project/audit-shots/after-desktop-${name}.png` });
console.log(JSON.stringify({ route, ok }));
await browser.close();
process.exit(ok ? 0 : 1);
