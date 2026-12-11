import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(2500);
const scrollers = await page.evaluate(() => {
  return [...document.querySelectorAll('*')]
    .filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; })
    .slice(0, 5)
    .map((e) => ({ tag: e.tagName, cls: String(e.className).slice(0, 80), sh: e.scrollHeight, ch: e.clientHeight }));
});
console.log('scrollers:', JSON.stringify(scrollers, null, 1));
// scroll the biggest one to bottom
await page.evaluate(() => {
  const els = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; });
  els.sort((a, b) => b.scrollHeight - a.scrollHeight);
  const el = els[0];
  if (el) { window.__scroller = el; el.scrollTop = el.scrollHeight; }
});
await page.waitForTimeout(1500);
await page.screenshot({ path: '/home/z/my-project/audit-shots/mobile-before/home-real-bottom.png' });
// also scroll to download buttons area precisely
await page.evaluate(() => {
  const el = window.__scroller;
  if (!el) return;
  const ps = [...el.querySelectorAll('p')].find((e) => /download free/i.test(e.textContent || ''));
  if (ps) el.scrollTop = ps.getBoundingClientRect().top + el.scrollTop - el.getBoundingClientRect().top + 80;
});
await page.waitForTimeout(800);
await page.screenshot({ path: '/home/z/my-project/audit-shots/mobile-before/home-dl-buttons.png' });
await browser.close();
console.log('DONE');
