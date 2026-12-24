import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/image-upscaler/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2500);
const footer = await page.evaluate(() => {
  const f = document.querySelector('footer');
  if (!f) return null;
  f.scrollIntoView({ block: 'end' });
  const reddit = f.querySelector('a[href*="reddit"]');
  return { found: !!reddit, href: reddit?.href || null, ariaLabel: reddit?.getAttribute('aria-label') || null };
});
await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/align/footer-reddit.png' });
console.log(JSON.stringify(footer));
await browser.close();
