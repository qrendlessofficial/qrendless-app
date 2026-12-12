import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const routes = [[process.env.NAME1, process.env.NAME1], [process.env.NAME2, process.env.NAME2]];
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [name, route] of routes) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  try { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 45000 }); } catch {}
  await page.waitForTimeout(1200);
  const a = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    const sc = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; })[0];
    return { vw, sw, innerSH: sc ? sc.scrollHeight : null };
  });
  const slug = name.replace(/^\//, '').replaceAll('/', '-') || 'root';
  await page.screenshot({ path: `/home/z/my-project/audit-shots/mobile-before/${slug}.png` });
  console.log(`${route} sw=${a.sw}/${a.vw} innerH=${a.innerSH}`);
  await ctx.close();
}
await browser.close();
console.log('PAIR DONE');
