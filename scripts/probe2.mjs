import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(2500);
const root = await page.evaluate(() => {
  const el = document.querySelector('[data-scroll-root]');
  if (!el) return null;
  return { tag: el.tagName, cls: String(el.className).slice(0, 100), sh: el.scrollHeight, ch: el.clientHeight };
});
console.log('scrollRoot:', JSON.stringify(root));
// shot 1: the hero card "Download Free" area
const dl = await page.evaluate(() => {
  const ps = [...document.querySelectorAll('p, span, div')];
  const el = ps.find((e) => e.childElementCount === 0 && /download free/i.test(e.textContent || ''));
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  return true;
});
await page.waitForTimeout(600);
console.log('found dl:', dl);
await page.screenshot({ path: '/home/z/my-project/audit-shots/mobile-before/home-hero-dl.png' });
// shot 2: bottom of inner scroll (footer)
await page.evaluate(() => {
  const el = document.querySelector('[data-scroll-root]');
  if (el) el.scrollTop = el.scrollHeight;
  else window.scrollTo(0, 999999);
});
await page.waitForTimeout(1200);
const b = await page.evaluate(() => {
  const el = document.querySelector('[data-scroll-root]');
  return { st: el?.scrollTop, sh: el?.scrollHeight };
});
console.log('bottom:', JSON.stringify(b));
await page.screenshot({ path: '/home/z/my-project/audit-shots/mobile-before/home-inner-footer.png' });
await browser.close();
console.log('DONE');
