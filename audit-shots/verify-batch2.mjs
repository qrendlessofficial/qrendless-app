// BATCH 2 VERIFICATION - localhost only. Home (H1 reach + hero + stats), qr-type chips, blog pills.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/batch2';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const browser = await chromium.launch({ executablePath: exe });
const report = {};

async function shoot(page, name, path, checks) {
  try {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(2200);
    const data = await page.evaluate(checks);
    report[name] = data;
    await page.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    console.log(name, JSON.stringify(data).slice(0, 220));
  } catch (e) {
    console.log(`FAIL ${name}: ${String(e).slice(0, 130)}`);
    report[name] = { error: String(e).slice(0, 200) };
  }
}

const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();

// 1. home: check H1 inside scroller + overflow + stats grid
await shoot(mPage, 'home', '/', () => {
  const doc = document.scrollingElement || document.documentElement;
  const scroller = document.querySelector('div.relative.flex-1.min-h-0.overflow-y-auto');
  const h1 = document.querySelector('h1');
  const h1InScroller = scroller && h1 ? scroller.contains(h1) : false;
  const statsGrid = Array.from(document.querySelectorAll('section.lg\\:hidden grid, section.lg\\:hidden *')).length > 0;
  return {
    overflow: `${doc.scrollWidth}/${window.innerWidth}`,
    h1Text: h1 ? h1.textContent.slice(0, 40) : 'none',
    h1InScroller,
  };
});

// scroll to bottom of inner scroller to verify H1 reachable by scroll
try {
  const reach = await mPage.evaluate(() => {
    const scroller = document.querySelector('div.relative.flex-1.min-h-0.overflow-y-auto');
    if (!scroller) return 'no-scroller';
    scroller.scrollTop = scroller.scrollHeight;
    const h1 = document.querySelector('h1');
    const r = h1 ? h1.getBoundingClientRect() : null;
    return { scrollTop: Math.round(scroller.scrollTop), scrollHeight: scroller.scrollHeight, h1Top: r ? Math.round(r.top) : null, h1Visible: r ? r.top < window.innerHeight && r.bottom > 0 : false };
  });
  await mPage.waitForTimeout(400);
  report.h1Reachable = reach;
  console.log('h1Reachable:', JSON.stringify(reach));
  await mPage.screenshot({ path: `${OUT}/home-bottom-h1-390.png`, fullPage: false });
} catch (e) { console.log('reach fail', String(e).slice(0, 100)); }

// 2. qr-type page chips
await shoot(mPage, 'qr-type', '/qr-generator/communication/website-url/', () => {
  const doc = document.scrollingElement || document.documentElement;
  const chips = Array.from(document.querySelectorAll('a')).filter(a => a.className.includes('min-h-[44px]'));
  const firstChip = chips[0];
  return {
    overflow: `${doc.scrollWidth}/${window.innerWidth}`,
    chipsWith44: chips.length,
    firstChipH: firstChip ? Math.round(firstChip.getBoundingClientRect().height) : null,
  };
});

// 3. blog index pills
await shoot(mPage, 'blog', '/blog/', () => {
  const doc = document.scrollingElement || document.documentElement;
  const pills = Array.from(document.querySelectorAll('button')).filter(b => b.className.includes('min-h-[44px]'));
  return {
    overflow: `${doc.scrollWidth}/${window.innerWidth}`,
    pills44: pills.length,
    firstPillH: pills[0] ? Math.round(pills[0].getBoundingClientRect().height) : null,
  };
});
await mCtx.close();

// desktop proof
const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dPage = await dCtx.newPage();
try {
  await dPage.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await dPage.waitForTimeout(2200);
  await dPage.screenshot({ path: `${OUT}/home-desktop1440.png`, fullPage: false });
  console.log('desktop shot saved');
} catch (e) { console.log('FAIL desktop:', String(e).slice(0, 120)); }
await dCtx.close();
await browser.close();
fs.writeFileSync(`${OUT}/verify-report.json`, JSON.stringify(report, null, 2));
console.log('DONE');
