// READ-ONLY local audit screenshots + horizontal overflow measurement.
// localhost:3000 ONLY. Never touches any live site.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/before';
fs.mkdirSync(OUT, { recursive: true });

const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const pages = [
  ['01-home', '/'],
  ['02-qr-generator-landing', '/qr-generator/'],
  ['03-qr-type-website-url', '/qr-generator/communication/website-url/'],
  ['04-barcode-generator-landing', '/barcode-generator/'],
  ['05-barcode-type-code128', '/barcode-generator/code-128/'],
  ['06-blog-post', '/blog/how-qr-codes-work/'],
  ['07-blog-index', '/blog/'],
  ['08-qr-customize-communication', '/qr-customize/communication/'],
  ['09-bulk-qr-communication', '/bulk-qr/communication/'],
  ['10-mortgage-calculator', '/mortgage-calculator/'],
  ['11-pdf-merger', '/pdf-merger/'],
  ['12-image-resizer', '/image-resizer/'],
  ['13-qr-scanner', '/qr-scanner/'],
];

const browser = await chromium.launch({ executablePath: exe });

// ---- Mobile shots 390x844 ----
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();
const overflowReport = [];

for (const [name, path] of pages) {
  try {
    await mPage.goto(BASE + path, { waitUntil: 'networkidle', timeout: 45000 });
    await mPage.waitForTimeout(700);
    await mPage.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    // overflow measurement at 375 / 390 / 430
    const widths = [375, 390, 430];
    const res = [];
    for (const w of widths) {
      await mPage.setViewportSize({ width: w, height: 844 });
      await mPage.waitForTimeout(250);
      const m = await mPage.evaluate(() => {
        const doc = document.scrollingElement || document.documentElement;
        const vw = window.innerWidth;
        // find first offenders wider than viewport
        const offenders = [];
        document.querySelectorAll('body *').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width > vw + 1 && r.right > vw + 1 && offenders.length < 5) {
            const cls = (el.className && typeof el.className === 'string') ? el.className.slice(0, 80) : '';
            offenders.push({ tag: el.tagName, cls, w: Math.round(r.width) });
          }
        });
        return { scrollW: doc.scrollWidth, vw, offenders };
      });
      res.push({ w, ...m });
    }
    overflowReport.push({ name, path, res });
    console.log(`OK mobile ${name}  overflow@375=${res[0].scrollW}/${res[0].vw} @390=${res[1].scrollW}/${res[1].vw} @430=${res[2].scrollW}/${res[2].vw}`);
  } catch (e) {
    console.log(`FAIL mobile ${name}: ${String(e).slice(0, 140)}`);
    overflowReport.push({ name, path, error: String(e).slice(0, 200) });
  }
}
await mCtx.close();

// ---- Desktop baseline 1440x900 (home only) ----
const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dPage = await dCtx.newPage();
try {
  await dPage.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 45000 });
  await dPage.waitForTimeout(700);
  await dPage.screenshot({ path: `${OUT}/00-home-desktop1440.png`, fullPage: false });
  console.log('OK desktop home');
} catch (e) {
  console.log(`FAIL desktop: ${String(e).slice(0, 140)}`);
}
await dCtx.close();
await browser.close();

fs.writeFileSync('/home/z/my-project/audit-shots/before-overflow-report.json', JSON.stringify(overflowReport, null, 2));
console.log('DONE. Report at audit-shots/before-overflow-report.json');
