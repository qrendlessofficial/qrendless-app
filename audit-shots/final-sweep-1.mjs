// FINAL SWEEP part 1 (pages 1-7) - localhost only, resilient to server crash.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/final';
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
];

const browser = await chromium.launch({ executablePath: exe });
const results = [];
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();

for (const [name, path] of pages) {
  try {
    await mPage.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await mPage.waitForTimeout(2200);
    const m = await mPage.evaluate(() => {
      const doc = document.scrollingElement || document.documentElement;
      const inputs = Array.from(document.querySelectorAll('input, textarea, select')).filter(i => {
        const t = i.type;
        if (['checkbox', 'radio', 'color', 'range', 'button', 'submit', 'reset', 'image', 'hidden'].includes(t)) return false;
        return parseInt(getComputedStyle(i).fontSize) < 16;
      });
      return { overflow: `${doc.scrollWidth}/${window.innerWidth}`, inputsUnder16: inputs.length };
    });
    await mPage.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    results.push({ name, path, ...m });
    console.log(`OK ${name} ${m.overflow} inputsUnder16=${m.inputsUnder16}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${String(e).slice(0, 110)}`);
    results.push({ name, path, error: String(e).slice(0, 200) });
  }
  await mPage.waitForTimeout(1200);
}
await mCtx.close();
fs.writeFileSync(`${OUT}/final-results-part1.json`, JSON.stringify(results, null, 2));
await browser.close();
console.log('PART1 DONE');
