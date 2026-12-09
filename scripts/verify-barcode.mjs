// Barcode tool verification: split layout rects, header logo, ToolMoreNav, overflow, key interactions
// usage: node scripts/verify-barcode.mjs <slug>
import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slug = process.argv[2];
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });

for (const width of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
  await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1600);

  const m = await page.evaluate((vw) => {
    const out = { hOverflow: Math.max(0, document.documentElement.scrollWidth - vw) };
    const tool = document.querySelector('#tool') || document.querySelector('#embed-tool') || document.querySelector('#labels-tool');
    out.hasTool = !!tool;
    if (tool) {
      const g = tool.querySelector('.grid');
      out.gridW = g ? Math.round(g.getBoundingClientRect().width) : 0;
      const panels = tool.querySelectorAll('.grid > div');
      out.panel2 = panels.length >= 2 ? Math.round(panels[1].getBoundingClientRect().width) : 0;
    }
    // header logo tile
    const headerSection = document.querySelector('section');
    out.logoTile = !!document.querySelector('section .h-10.w-10');
    out.starBtn = !!Array.from(document.querySelectorAll('button, a')).find((b) => (b.getAttribute('aria-label') || '').toLowerCase().includes('star') || (b.className || '').toString().includes('Star'));
    // ToolMoreNav
    out.moreNav = !!Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && /^More in Barcode Tools/.test((el.textContent || '').trim()));
    out.prevNext = !!Array.from(document.querySelectorAll('a')).find((a) => /Previous|Next tool/i.test(a.getAttribute('aria-label') || a.textContent || ''));
    // overflow offenders inside tool
    out.offenders = [];
    if (tool) {
      for (const el of tool.querySelectorAll('*')) {
        if (el.offsetParent === null) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > vw + 2) out.offenders.push(`${el.tagName}.${(el.className || '').toString().slice(0, 30)}@${Math.round(r.right)}`);
      }
      out.offenders = out.offenders.slice(0, 6);
    }
    return out;
  }, width);

  const el = await page.$('#tool') || await page.$('#embed-tool') || await page.$('#labels-tool');
  if (el) await el.screenshot({ path: `/tmp/barcode/${width}-${slug}.png` });
  const header = await page.$('section');
  if (header && width === 1440) await header.screenshot({ path: `/tmp/barcode/header-${slug}.png` });
  console.log(`${width} ${slug}: ${JSON.stringify({ ...m, errors: errors.slice(0, 3) })}`);
  await ctx.close();
}
await browser.close();
console.log('OK');
