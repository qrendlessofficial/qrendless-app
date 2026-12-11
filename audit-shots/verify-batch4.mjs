import { chromium } from 'playwright';
import fs from 'fs';
const OUT = '/home/z/my-project/audit-shots/batch4';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe });
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await mCtx.newPage();
try {
  await page.goto('http://localhost:3000/barcode-generator/code-128/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => {
    const data = document.querySelector('#bc-data');
    const dl = Array.from(document.querySelectorAll('button, a')).find(b => /download/i.test(b.textContent || '') && (b.textContent || '').length < 30);
    // customize scroll box: the max-h-[360px] element
    const cust = Array.from(document.querySelectorAll('div')).find(d => (d.className || '').toString().includes('max-h-[360px]'));
    const top = el => el ? Math.round(el.getBoundingClientRect().top + (document.querySelector('div[class*="overflow-y-auto"]')?.scrollTop || 0)) : null;
    const doc = document.scrollingElement || document.documentElement;
    return {
      overflow: doc.scrollWidth + '/' + window.innerWidth,
      dataTop: data ? Math.round(data.getBoundingClientRect().top) : null,
      downloadTop: dl ? Math.round(dl.getBoundingClientRect().top) : null,
      customizeTop: cust ? Math.round(cust.getBoundingClientRect().top) : null,
      orderOK: data && dl && cust ? (dl.getBoundingClientRect().top < cust.getBoundingClientRect().top) : 'unclear',
    };
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: OUT + '/barcode-tool-390.png', fullPage: false });
} catch (e) { console.log('FAIL barcode:', String(e).slice(0, 150)); }
await page.close();
const p2 = await mCtx.newPage();
try {
  await p2.goto('http://localhost:3000/barcode-scanner/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p2.waitForTimeout(2000);
  const r2 = await p2.evaluate(() => {
    const doc = document.scrollingElement || document.documentElement;
    const tabs = Array.from(document.querySelectorAll('[role="tablist"]'));
    const t = tabs[0];
    return { overflow: doc.scrollWidth + '/' + window.innerWidth, tablistCols: t ? getComputedStyle(t).gridTemplateColumns.split(' ').length : 'none' };
  });
  console.log('scanner:', JSON.stringify(r2));
  await p2.screenshot({ path: OUT + '/barcode-scanner-390.png', fullPage: false });
} catch (e) { console.log('FAIL scanner:', String(e).slice(0, 150)); }
await p2.close();
await mCtx.close();
// desktop barcode shot (after-reference only)
const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dp = await dCtx.newPage();
try {
  await dp.goto('http://localhost:3000/barcode-generator/code-128/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await dp.waitForTimeout(2500);
  await dp.screenshot({ path: OUT + '/barcode-desktop1440.png', fullPage: false });
  console.log('desktop barcode shot saved');
} catch (e) { console.log('FAIL desktop:', String(e).slice(0, 120)); }
await dp.close(); await dCtx.close();
await browser.close();
console.log('DONE');
