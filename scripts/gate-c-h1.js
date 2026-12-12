/* Gate C (production, browser-rendered DOM):
 * 7 PR-C pages must have exactly ONE <h1>; 6 known-good pages must stay at 1.
 * Googlebot executes JS — the rendered DOM is what counts for SEO.
 * Exit 0 = PASS. */
/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');

const PR_C = [
  'https://qrendless.pro/qr-generator/',
  'https://qrendless.pro/qr-customize/',
  'https://qrendless.pro/qr-scanner/',
  'https://qrendless.pro/bulk-qr/',
  'https://qrendless.pro/qr-expiry-checker/',
  'https://qrendless.pro/qr-decoder/',
  'https://qrendless.pro/qr-enhancer/',
];
const KNOWN_GOOD = [
  'https://qrendless.pro/',
  'https://qrendless.pro/barcode-generator/',
  'https://qrendless.pro/pdf/',
  'https://qrendless.pro/image-resizer/',
  'https://qrendless.pro/basic-calculator/',
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let fail = 0;

  const check = async (url, expected) => {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(1500); // let hydration/mounted headings land
      const r = await page.evaluate(() => {
        const h1s = [...document.querySelectorAll('h1')];
        return { count: h1s.length, texts: h1s.map((h) => h.textContent.trim().slice(0, 70)) };
      });
      const ok = r.count === expected;
      if (!ok) fail++;
      console.log(
        `${ok ? 'PASS' : 'FAIL'}  h1=${r.count} (want ${expected})  ${url.replace('https://qrendless.pro', '')}`,
        ok ? '' : `  texts=${JSON.stringify(r.texts)}`
      );
    } catch (e) {
      fail++;
      console.log(`FAIL  navigation error  ${url}  ${String(e).slice(0, 120)}`);
    }
  };

  console.log('── PR-C pages (dup-h1 fix): want h1=1 ──');
  for (const u of PR_C) await check(u, 1);
  console.log('── known-good pages: want h1=1 ──');
  for (const u of KNOWN_GOOD) await check(u, 1);

  await browser.close();
  console.log(fail === 0 ? 'GATE C PASS' : `GATE C FAIL (${fail})`);
  process.exit(fail === 0 ? 0 : 1);
})();
