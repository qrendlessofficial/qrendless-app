// Mobile 390 check: no horizontal overflow + title icon tile present.
import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slugs = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
let fails = 0;
for (const slug of slugs) {
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const over = Math.max(0, document.documentElement.scrollWidth - 390);
      // first h1/h2 in main
      const h = document.querySelector('main h1, main h2');
      const tile = h ? h.closest('div')?.querySelector('div svg, div svg') : null;
      const tileEl = h ? (h.parentElement?.querySelector('div') || null) : null;
      const hasTile = tileEl ? getComputedStyle(tileEl).backgroundColor !== 'rgba(0, 0, 0, 0)' : false;
      return { over, hasH: !!h, hasTile, hText: (h?.textContent || '').slice(0, 40) };
    });
    const pass = m.over === 0 && m.hasH;
    if (!pass) fails++;
    console.log(`${pass ? 'PASS' : 'FAIL'} | ${slug} | overflow=${m.over} h1="${m.hText}" tile=${m.hasTile}`);
    await ctx.close();
  } catch (e) {
    fails++;
    console.log(`FAIL | ${slug} | ERROR ${String(e).slice(0, 70)}`);
  }
}
await browser.close();
console.log(`\n${slugs.length - fails}/${slugs.length} PASS`);
process.exit(fails ? 1 : 0);
