// BATCH 3 VERIFICATION v2 - localhost only.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/batch3';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const browser = await chromium.launch({ executablePath: exe });
const report = {};
const OVF = "(document.scrollingElement || document.documentElement).scrollWidth + '/' + window.innerWidth";

async function shoot(ctx, name, path, checksSrc) {
  const page = await ctx.newPage();
  try {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(2200);
    const data = await page.evaluate(new Function('return (' + checksSrc + ')()'));
    report[name] = data;
    await page.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    console.log(name, JSON.stringify(data).slice(0, 200));
  } catch (e) {
    console.log(`FAIL ${name}: ${String(e).slice(0, 130)}`);
    report[name] = { error: String(e).slice(0, 200) };
  }
  await page.close();
}

const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

await shoot(mCtx, 'qr-type-tool', '/qr-generator/communication/website-url/', `() => {
  const chips = Array.from(document.querySelectorAll('a')).filter(a => a.className.includes('min-h-[44px]'));
  return { overflow: ${OVF}, chips44: chips.length, firstChipH: chips[0] ? Math.round(chips[0].getBoundingClientRect().height) : null };
}`);

await shoot(mCtx, 'qr-customize', '/qr-customize/communication/', `() => ({ overflow: ${OVF} })`);

await shoot(mCtx, 'bulk-qr-cat', '/bulk-qr/communication/', `() => {
  const fades = Array.from(document.querySelectorAll('div')).filter(d => (d.className||'').toString().includes("after:content-['']") && (d.className||'').toString().includes('max-md:after:w-10'));
  return { overflow: ${OVF}, tableFadeWrappers: fades.length };
}`);
await mCtx.close();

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
