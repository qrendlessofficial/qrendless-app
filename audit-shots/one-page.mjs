// One-page mobile sweep - usage: node one-page.mjs <name> <path>
import { chromium } from 'playwright';
import fs from 'fs';

const name = process.argv[2] || 'page';
const path = process.argv[3] || '/';
const BASE = 'http://localhost:3000';
const OUT = '/home/z/my-project/audit-shots/final';
fs.mkdirSync(OUT, { recursive: true });
const exe = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

const browser = await chromium.launch({ executablePath: exe });
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mPage = await mCtx.newPage();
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
  console.log(`RESULT ${name} ${m.overflow} inputsUnder16=${m.inputsUnder16} OK`);
} catch (e) {
  console.log(`RESULT ${name} FAIL ${String(e).slice(0, 100)}`);
}
await mCtx.close();
await browser.close();
