// Normal-state mobile screenshot — no extreme inputs
import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slug = process.argv[2];
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(1500);
const el = await page.$('#tool');
if (el) await el.screenshot({ path: `/tmp/align/m-${slug}.png` });
console.log('OK ' + slug);
await browser.close();
