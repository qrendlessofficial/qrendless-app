/* Final production browser smoke test:
 * /barcode-generator/code-128/ → fill 123456789012 → canvas ink > 0 →
 * click Download → download event with failure: null. Exit 0 = PASS. */
/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  });
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const jsErrors = [];
  page.on('pageerror', (e) => jsErrors.push(String(e)));

  await page.goto('https://qrendless.pro/barcode-generator/code-128/', { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle');

  // Fill the Data input (keyboard path — React value tracker safe)
  const data = page.locator('input').first();
  await data.click();
  await data.press('Control+a');
  await data.press('Backspace');
  await data.type('123456789012', { delay: 15 });
  await page.waitForTimeout(1200);

  // Canvas ink measurement (desktop canvas)
  const ink = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    if (!c) return -1;
    const ctx = c.getContext('2d');
    const { data: px } = ctx.getImageData(0, 0, c.width, c.height);
    let dark = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] < 128) dark++;
    }
    return dark;
  });
  console.log('canvas ink (dark px):', ink);

  // Download: click the visible Download button and await the download event
  const dlPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.getByText('Download GIF', { exact: false }).first().click();
  const dl = await dlPromise;
  const path = await dl.path();
  const fs = require('fs');
  const size = path ? fs.statSync(path).size : -1;
  console.log('download suggested filename:', dl.suggestedFilename());
  console.log('download file size bytes:', size);
  console.log('page JS errors:', JSON.stringify(jsErrors));

  await browser.close();
  const pass = ink > 0 && size > 0 && jsErrors.length === 0;
  console.log(pass ? 'SMOKE PASS' : 'SMOKE FAIL');
  process.exit(pass ? 0 : 1);
})();
