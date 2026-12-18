import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(2000);
const r = await page.evaluate(() => {
  const a = [...document.querySelectorAll('footer a')].find((e) => e.textContent.trim() === 'Image Resizer');
  if (!a) return 'link not found';
  const s = getComputedStyle(a);
  const li = a.closest('li');
  const liS = li ? getComputedStyle(li) : null;
  return {
    aH: Math.round(a.getBoundingClientRect().height),
    aMinH: s.minHeight, aPad: s.padding, aLH: s.lineHeight, aFS: s.fontSize, aDisplay: s.display,
    liH: li ? Math.round(li.getBoundingClientRect().height) : null,
    liPad: liS?.padding, liMB: liS?.marginBottom,
    ulCls: a.closest('ul')?.className.slice(0, 60),
  };
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
