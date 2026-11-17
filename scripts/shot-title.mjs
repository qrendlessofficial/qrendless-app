// Capture the TITLE/HERO section (top of page) for visual audit.
// usage: node scripts/shot-title.mjs slug1 slug2 ...   (width fixed 1440)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slugs = process.argv.slice(2);
if (slugs.length === 0) { console.error('usage: node scripts/shot-title.mjs slug...'); process.exit(2); }
mkdirSync('/tmp/align', { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });

for (const slug of slugs) {
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `/tmp/align/title-${slug}.png`, clip: { x: 0, y: 0, width: 1440, height: 620 } });
    console.log(`OK ${slug}`);
    await ctx.close();
  } catch (e) {
    console.log(`FAIL ${slug} ${String(e).slice(0, 80)}`);
  }
}
await browser.close();
