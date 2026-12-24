// Screenshot tool areas — single tool per invocation (OOM-safe)
// usage: node scripts/shot-one.mjs <slug> <width>
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slug = process.argv[2];
const width = parseInt(process.argv[3] || '1440', 10);

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width, height: 900 } });
const page = await ctx.newPage();
await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(1500);
const m = await page.evaluate(() => {
  const tool = document.querySelector('#tool');
  if (!tool) return null;
  const g = tool.querySelector('.grid');
  const gr = g ? g.getBoundingClientRect() : null;
  const panels = tool.querySelectorAll(':scope .grid > div');
  const p = panels.length ? Array.from(panels).slice(0, 2).map(el => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), x: Math.round(r.x), top: Math.round(r.top) }; }) : [];
  let wrap = g ? g.parentElement : null;
  return { gridW: gr ? Math.round(gr.width) : 0, panels: p, wrapClass: wrap ? wrap.className : '', nPanels: panels.length };
});
console.log(`${width} ${slug}: ${JSON.stringify(m)}`);
const el = await page.$('#tool');
if (el) await el.screenshot({ path: `/tmp/align/${width}-${slug}.png` });
await browser.close();
console.log('OK');
