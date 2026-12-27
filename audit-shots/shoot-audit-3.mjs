// READ-ONLY local audit - last 3 shots, light settings. localhost:3000 ONLY.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/before';
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const pages = [
  ['12-image-resizer', '/image-resizer/'],
  ['13-qr-scanner', '/qr-scanner/'],
];

const browser = await chromium.launch({ executablePath: exe });
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();
const overflowReport = [];

for (const [name, path] of pages) {
  try {
    await mPage.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await mPage.waitForTimeout(2500);
    await mPage.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    const res = [];
    for (const w of [375, 390, 430]) {
      await mPage.setViewportSize({ width: w, height: 844 });
      await mPage.waitForTimeout(300);
      const m = await mPage.evaluate(() => {
        const doc = document.scrollingElement || document.documentElement;
        const vw = window.innerWidth;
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
    console.log(`OK ${name}  overflow@375=${res[0].scrollW}/${res[0].vw} @390=${res[1].scrollW}/${res[1].vw} @430=${res[2].scrollW}/${res[2].vw}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${String(e).slice(0, 120)}`);
    overflowReport.push({ name, path, error: String(e).slice(0, 200) });
  }
  await mPage.waitForTimeout(1500);
}
await mCtx.close();

const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dPage = await dCtx.newPage();
try {
  await dPage.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await dPage.waitForTimeout(2000);
  await dPage.screenshot({ path: `${OUT}/00-home-desktop1440.png`, fullPage: false });
  console.log('OK desktop home');
} catch (e) {
  console.log(`FAIL desktop: ${String(e).slice(0, 120)}`);
}
await dCtx.close();
await browser.close();

const prev = JSON.parse(fs.readFileSync('/home/z/my-project/audit-shots/before-overflow-report.json', 'utf8'));
// dedupe by name keeping latest
const map = new Map(prev.map(r => [r.name, r]));
overflowReport.forEach(r => map.set(r.name, r));
fs.writeFileSync('/home/z/my-project/audit-shots/before-overflow-report.json', JSON.stringify([...map.values()], null, 2));
console.log('DONE');
