import { chromium } from 'playwright';
import fs from 'fs';
const OUT = '/home/z/my-project/audit-shots/batch5';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe });
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
for (const [name, path] of [['pdf-merger', '/pdf-merger/'], ['image-resizer', '/image-resizer/']]) {
  const page = await mCtx.newPage();
  try {
    await page.goto('http://localhost:3000' + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(2200);
    const r = await page.evaluate(() => (document.scrollingElement || document.documentElement).scrollWidth + '/' + window.innerWidth);
    console.log(name, 'overflow:', r);
    await page.screenshot({ path: `${OUT}/${name}-390.png`, fullPage: false });
  } catch (e) { console.log('FAIL', name, String(e).slice(0, 120)); }
  await page.close();
  await new Promise(res => setTimeout(res, 1200));
}
await mCtx.close();
await browser.close();
console.log('DONE');
