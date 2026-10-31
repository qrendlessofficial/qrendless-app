/* Gate D (PR-2b): stall bwip-js chunks forever → visible error must appear
 * between ~15s and ~25s (15s timer + hydration offset). Exit 0 = PASS. */
/* eslint-disable no-console -- console output IS the deliverable of this gate tool */
/* eslint-disable @typescript-eslint/no-require-imports -- plain-node gate tool, not bundled */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  // Never-responding handler = the request pends forever (no rejection, no
  // resolution) — exactly the stalled-chunk mode PR-2b guards against.
  await page.route(/node_modules_bwip-js/, () => { /* stall */ });

  const t0 = Date.now();
  await page.goto('http://localhost:3000/barcode-generator/ean-13/', { waitUntil: 'domcontentloaded' });

  let seenAt = null;
  while (Date.now() - t0 < 25000) {
    const visible = await page
      .locator('text=Barcode library failed to load')
      .first()
      .isVisible()
      .catch(() => false);
    if (visible) { seenAt = Date.now() - t0; break; }
    await page.waitForTimeout(500);
  }
  console.log('visible error appeared at ms:', seenAt);
  if (seenAt) {
    await page.screenshot({ path: '/tmp/gateb/pr2b-timeout-stall.png' });
    console.log('screenshot: /tmp/gateb/pr2b-timeout-stall.png');
  }
  const canvas = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    return c ? `w=${c.width} h=${c.height}` : 'no-canvas';
  });
  console.log('canvas state:', canvas);
  await browser.close();
  process.exit(seenAt && seenAt >= 10000 && seenAt <= 25000 ? 0 : 1);
})();
