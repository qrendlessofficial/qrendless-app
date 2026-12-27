// BATCH 1 VERIFICATION - localhost only. Home: mobile 390 shot + drawer open + overflow 375/390 + desktop diff.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/batch1';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const browser = await chromium.launch({ executablePath: exe });
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();

try {
  await mPage.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await mPage.waitForTimeout(2500);
  const doc = await mPage.evaluate(() => `${(document.scrollingElement || document.documentElement).scrollWidth}/${window.innerWidth}`);
  console.log('home overflow@390:', doc);
  await mPage.screenshot({ path: `${OUT}/home-mobile390.png`, fullPage: false });

  // open the mobile drawer (hamburger)
  const burger = mPage.locator('button[aria-label*="menu" i], button[aria-label*="Menu" i]').first();
  let drawerOpened = false;
  try { await burger.click({ timeout: 4000 }); drawerOpened = true; } catch (e) {
    // fallback: click any button in header left of search? try aria-label variants
    try { await mPage.locator('header button').nth(1).click({ timeout: 3000 }); drawerOpened = true; } catch (e2) { drawerOpened = false; }
  }
  await mPage.waitForTimeout(800);
  console.log('drawer opened:', drawerOpened);
  if (drawerOpened) {
    await mPage.screenshot({ path: `${OUT}/home-drawer-open-390.png`, fullPage: false });
    // measure first drawer link height
    const linkH = await mPage.evaluate(() => {
      const panel = document.querySelector('nav');
      if (!panel) return 'no-nav';
      const a = panel.querySelector('a');
      if (!a) return 'no-link';
      return Math.round(a.getBoundingClientRect().height);
    });
    console.log('first drawer link height:', linkH);
    // close drawer via Escape / backdrop
    await mPage.keyboard.press('Escape').catch(() => {});
    await mPage.waitForTimeout(400);
  }
  // 375 overflow
  await mPage.setViewportSize({ width: 375, height: 812 });
  await mPage.waitForTimeout(400);
  const d375 = await mPage.evaluate(() => `${(document.scrollingElement || document.documentElement).scrollWidth}/${window.innerWidth}`);
  console.log('home overflow@375:', d375);
} catch (e) {
  console.log('FAIL mobile:', String(e).slice(0, 150));
}
await mCtx.close();

// footer bottom shot (mobile): scroll to bottom then screenshot
try {
  const mCtx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p2 = await mCtx2.newPage();
  await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p2.waitForTimeout(2000);
  const ok = await p2.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find(n => n.textContent && n.textContent.trim().startsWith('©'));
    if (el) { el.scrollIntoView({ block: 'center' }); return true; }
    return false;
  });
  await p2.waitForTimeout(600);
  console.log('scrolled to footer:', ok);
  await p2.screenshot({ path: `${OUT}/home-footer-390.png`, fullPage: false });
  await mCtx2.close();
} catch (e) {
  console.log('FAIL footer shot:', String(e).slice(0, 150));
}

// desktop unchanged proof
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
console.log('DONE');
