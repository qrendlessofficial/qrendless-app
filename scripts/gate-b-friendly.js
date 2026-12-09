/* Gate B (production, browser): friendly barcode errors on the REAL error path.
 * For ean-13 / itf-14 / code-39: type 'abc' -> visible friendly message,
 * MUST NOT contain 'bwipp' or '#<n>'. Clear field -> 'Enter data to encode'.
 * Screenshots per state. Exit 0 = PASS. */
/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');

const CASES = [
  { slug: 'ean-13', want: 'EAN-13 needs 12 or 13 digits (numbers only)' },
  { slug: 'itf-14', want: 'ITF-14 needs 13 or 14 digits (numbers only)' },
  { slug: 'code-39', want: 'Code 39 supports A-Z, 0-9 and the symbols - . $ / + % (and space)' },
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let fail = 0;

  for (const { slug, want } of CASES) {
    const url = `https://qrendless.pro/barcode-generator/${slug}/`;
    console.log(`── ${slug} ──`);
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2500); // lazy bwip-js chunk + hydration

      const data = page.locator('input').first();
      await data.click();
      await data.press('Control+a');
      await data.press('Backspace');
      await data.type('abc', { delay: 20 });
      await page.waitForTimeout(1500); // 80ms debounce + render

      const bodyText = (await page.evaluate(() => document.body.innerText)) || '';
      const hasWant = bodyText.includes(want);
      const hasBwipp = /bwipp/i.test(bodyText);
      const hasCodeNum = /#\d{3,}/.test(bodyText);
      console.log(`  typed 'abc':`);
      console.log(`    friendly text present: ${hasWant ? 'YES' : 'NO'}`);
      console.log(`    raw bwipp visible:     ${hasBwipp ? 'YES (FAIL)' : 'no'}`);
      console.log(`    raw #digits visible:   ${hasCodeNum ? 'YES (FAIL)' : 'no'}`);
      if (!hasWant || hasBwipp || hasCodeNum) {
        fail++;
        console.log(`    WANT: ${want}`);
      }
      await page.screenshot({ path: `scripts/gate-b-${slug}-abc.png`, fullPage: false });

      // Clear the field via keyboard -> live path must show the empty-state msg
      await data.click();
      await data.press('Control+a');
      await data.press('Backspace');
      await page.waitForTimeout(1200);
      const cleared = (await page.evaluate(() => document.body.innerText)) || '';
      const hasEmpty = cleared.includes('Enter data to encode');
      console.log(`  cleared field: 'Enter data to encode' present: ${hasEmpty ? 'YES' : 'NO'}`);
      if (!hasEmpty) fail++;
      await page.screenshot({ path: `scripts/gate-b-${slug}-cleared.png`, fullPage: false });
    } catch (e) {
      fail++;
      console.log(`  NAV/INTERACTION ERROR: ${String(e).slice(0, 160)}`);
    }
  }

  await browser.close();
  console.log(fail === 0 ? 'GATE B PASS' : `GATE B FAIL (${fail})`);
  process.exit(fail === 0 ? 0 : 1);
})();
