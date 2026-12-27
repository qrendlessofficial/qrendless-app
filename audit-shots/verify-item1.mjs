// ITEM 1 VERIFICATION - localhost:3000 only.
// Proves: 16px inputs kept, 8px->12px floor on phones only, bg-attachment scroll on phones / fixed on desktop,
// no horizontal overflow at 375/390, screenshots 390x844 (3 pages) + desktop 1440x900 baseline.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/item1';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const pages = [
  ['home', '/'],
  ['qr-type', '/qr-generator/communication/website-url/'],
  ['mortgage', '/mortgage-calculator/'],
];

const browser = await chromium.launch({ executablePath: exe });
const report = {};

// ---- Mobile checks ----
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();

async function probe() {
  return await mPage.evaluate(() => {
    const body = getComputedStyle(document.body);
    const inp = document.querySelector('input[type="text"], input[type="url"], input[type="tel"], input[type="number"], input[type="email"]');
    let tiny = null;
    for (const cls of ['text-[8px]', 'text-[7px]', 'text-[6px]']) {
      const el = document.querySelector('.' + CSS.escape(cls));
      if (el) { tiny = { cls, fs: getComputedStyle(el).fontSize }; break; }
    }
    const doc = document.scrollingElement || document.documentElement;
    return {
      bgAttach: body.backgroundAttachment,
      inputFont: inp ? getComputedStyle(inp).fontSize : 'no-input-found',
      tiny,
      overflow: `${doc.scrollWidth}/${window.innerWidth}`,
    };
  });
}

for (const [name, path] of pages) {
  try {
    await mPage.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await mPage.waitForTimeout(2200);
    report[name] = { mobile390: await probe() };
    await mPage.screenshot({ path: `${OUT}/${name}-mobile390.png`, fullPage: false });
    // 375px overflow check
    await mPage.setViewportSize({ width: 375, height: 812 });
    await mPage.waitForTimeout(400);
    const doc = await mPage.evaluate(() => {
      const d = document.scrollingElement || document.documentElement;
      return `${d.scrollWidth}/${window.innerWidth}`;
    });
    report[name].overflow375 = doc;
    console.log(`${name}: mobile390 bg=${report[name].mobile390.bgAttach} input=${report[name].mobile390.inputFont} tiny=${JSON.stringify(report[name].mobile390.tiny)} ovf390=${report[name].mobile390.overflow} ovf375=${doc}`);
    await mPage.setViewportSize({ width: 390, height: 844 });
    await mPage.waitForTimeout(600);
  } catch (e) {
    console.log(`FAIL ${name}: ${String(e).slice(0, 120)}`);
    report[name] = { error: String(e).slice(0, 200) };
  }
  await mPage.waitForTimeout(1000);
}
await mCtx.close();

// ---- Desktop proof (1440x900, home) ----
const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dPage = await dCtx.newPage();
try {
  await dPage.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await dPage.waitForTimeout(2200);
  const d = await dPage.evaluate(() => {
    const body = getComputedStyle(document.body);
    let tiny = null;
    const el = document.querySelector('.' + CSS.escape('text-[8px]'));
    if (el) tiny = { fs: getComputedStyle(el).fontSize };
    const inp = document.querySelector('input[type="text"], input[type="url"]');
    return {
      bgAttach: body.backgroundAttachment,
      tiny,
      inputFont: inp ? getComputedStyle(inp).fontSize : 'no-input-found',
      overflow: `${(document.scrollingElement || document.documentElement).scrollWidth}/${window.innerWidth}`,
    };
  });
  report.desktopHome = d;
  await dPage.screenshot({ path: `${OUT}/home-desktop1440.png`, fullPage: false });
  console.log(`desktop: bg=${d.bgAttach} tiny=${JSON.stringify(d.tiny)} input=${d.inputFont} ovf=${d.overflow}`);
} catch (e) {
  console.log(`FAIL desktop: ${String(e).slice(0, 120)}`);
  report.desktopHome = { error: String(e).slice(0, 200) };
}
await dCtx.close();
await browser.close();

fs.writeFileSync(`${OUT}/verify-report.json`, JSON.stringify(report, null, 2));
console.log('DONE');
