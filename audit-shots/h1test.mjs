import { chromium } from 'playwright';
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await p.waitForTimeout(2500);
const r = await p.evaluate(() => {
  const doc = document.scrollingElement || document.documentElement;
  const bodyLocked = getComputedStyle(document.body).overflow;
  const htmlLocked = getComputedStyle(document.documentElement).overflow;
  // natural window scroll test
  window.scrollTo(0, 5000);
  const windowScrollY = window.scrollY;
  const h1 = Array.from(document.querySelectorAll('h1')).map(h => {
    const rect = h.getBoundingClientRect();
    return { text: h.textContent.slice(0, 60), top: Math.round(rect.top), inDoc: true };
  });
  // find the scroll container (overflow-y-auto)
  const scrollers = Array.from(document.querySelectorAll('div')).filter(d => {
    const s = getComputedStyle(d);
    return (s.overflowY === 'auto' || s.overflowY === 'scroll') && d.scrollHeight > d.clientHeight + 100;
  }).map(d => ({ cls: (d.className||'').toString().slice(0,50), sh: d.scrollHeight, ch: d.clientHeight, h1inside: !!d.querySelector('h1') }));
  return { bodyLocked, htmlLocked, windowScrollY, h1, scrollers, docScroll: `${doc.scrollWidth}/${doc.scrollHeight}` };
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
