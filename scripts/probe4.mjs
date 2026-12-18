import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
try { await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 60000 }); } catch {}
await page.waitForTimeout(2500);
const info = await page.evaluate(() => {
  const sc = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; })[0];
  // find the "Download Free" label inside hero
  const dl = [...sc.querySelectorAll('p')].find((e) => /download free/i.test(e.textContent || ''));
  // its card ancestor (the glass panel)
  let card = dl; for (let i = 0; i < 8 && card; i++) { card = card.parentElement; if (card && /rounded/.test(String(card.className))) break; }
  const cardRect = card.getBoundingClientRect();
  // what's the last visible element inside the card?
  const kids = [...card.querySelectorAll('a,button')];
  const last = kids[kids.length - 1];
  return {
    cardCls: String(card.className).slice(0, 110),
    cardTop: Math.round(cardRect.top), cardBottom: Math.round(cardRect.bottom), cardH: Math.round(cardRect.height),
    scrollPastCard: Math.round(cardRect.bottom + sc.scrollTop - sc.clientHeight),
    dlTopRelCard: Math.round(dl.getBoundingClientRect().top - cardRect.top),
    lastBtnText: last ? last.textContent.slice(0, 30) : null,
    lastBtnBottomRelCard: last ? Math.round(last.getBoundingClientRect().bottom - cardRect.top) : null,
  };
});
console.log(JSON.stringify(info, null, 1));
// scroll so the card bottom is at viewport bottom
await page.evaluate(() => {
  const sc = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 50; })[0];
  const dl = [...sc.querySelectorAll('p')].find((e) => /download free/i.test(e.textContent || ''));
  let card = dl; for (let i = 0; i < 8 && card; i++) { card = card.parentElement; if (card && /rounded/.test(String(card.className))) break; }
  const target = card.getBoundingClientRect().bottom + sc.scrollTop - sc.getBoundingClientRect().top - sc.clientHeight + 30;
  sc.scrollTop = Math.max(0, target);
});
await page.waitForTimeout(700);
await page.screenshot({ path: '/home/z/my-project/audit-shots/mobile-before/home-card-bottom.png' });
await browser.close();
console.log('DONE');
