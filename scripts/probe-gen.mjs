import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1200 } })).newPage();
await page.goto('http://localhost:3000/barcode-generator/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2500);
const info = await page.evaluate(() => {
  const grids = Array.from(document.querySelectorAll('.grid')).filter(g => /lg:grid-cols-2/.test(g.className));
  return grids.map(g => ({ cls: g.className.slice(0, 80), kids: g.children.length, parent: g.parentElement?.tagName, inMain: !!g.closest('main') }));
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
