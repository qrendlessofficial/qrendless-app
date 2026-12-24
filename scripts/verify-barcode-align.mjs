// Barcode two-column parity — measures the top/bottom deltas of the two cards
// inside the first lg:grid-cols-2 grid of the tool area.
// usage: node scripts/verify-barcode-align.mjs slug1 slug2 ...
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slugs = process.argv.slice(2);
if (slugs.length === 0) { console.error('usage: node scripts/verify-barcode-align.mjs slug...'); process.exit(2); }

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
let fails = 0;

for (const slug of slugs) {
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 } });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1800);
    const m = await page.evaluate(() => {
      const grid = Array.from(document.querySelectorAll('main .grid, section .grid, div > .grid'))
        .find(g => /lg:grid-cols-2/.test(g.className) && /lg:items-stretch/.test(g.className));
      if (!grid) return { error: 'no stretch grid' };
      const kids = Array.from(grid.children);
      if (kids.length !== 2) return { error: `kids=${kids.length}` };
      const rects = kids.map(el => { const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bot: +r.bottom.toFixed(1) }; });
      const [a, b] = rects;
      return { topDelta: +Math.abs(a.top - b.top).toFixed(1), botDelta: +Math.abs(a.bot - b.bot).toFixed(1) };
    });
    const pass = !m.error && m.topDelta <= 1 && m.botDelta <= 1;
    if (!pass) fails++;
    console.log(`${pass ? 'PASS' : 'FAIL'} | ${slug} | ${m.error || `topDelta=${m.topDelta} botDelta=${m.botDelta}`}`);
    await ctx.close();
  } catch (e) {
    fails++;
    console.log(`FAIL | ${slug} | ERROR ${String(e).slice(0, 80)}`);
  }
}
await browser.close();
console.log(`\n${slugs.length - fails}/${slugs.length} PASS`);
process.exit(fails ? 1 : 0);
