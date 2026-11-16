/**
 * Layout audit for calculator tool pages (chunked to avoid OOM).
 * Usage: node scripts/audit-calculators.mjs tool1 tool2 ...
 */
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';

const args = process.argv.slice(2);
const dirs = args.length ? args : readdirSync('src/app').filter((d) => d.endsWith('-calculator'));
const results = [];

const b2 = await chromium.launch({
  headless: true,
  executablePath: '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--disable-dev-shm-usage', '--disable-gpu'],
});
const page = await b2.newPage({ viewport: { width: 1440, height: 900 } });

for (const dir of dirs) {
  const entry = { tool: dir, problems: [], info: {} };
  try {
    await page.goto(`http://localhost:3000/${dir}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1500);

    const m = await page.evaluate(() => {
      const out = {};
      const tool = document.getElementById('tool');
      out.hasToolSection = !!tool;
      if (tool) {
        const grids = Array.from(tool.querySelectorAll('div')).filter((d) => {
          const cls = d.className || '';
          return typeof cls === 'string' && /lg:grid-cols-2|lg:grid-cols-\[/.test(cls);
        });
        out.splitGridCount = grids.length;
        if (grids.length) {
          const g = grids[0];
          const kids = Array.from(g.children).filter((c) => c.offsetParent !== null);
          const gRect = g.getBoundingClientRect();
          if (kids.length >= 2) {
            const a = kids[0].getBoundingClientRect();
            const b = kids[1].getBoundingClientRect();
            out.twoColumns = b.left - a.right > 8 && a.width < gRect.width * 0.75;
            out.col1W = Math.round(a.width);
            out.col2W = Math.round(b.width);
            out.gridW = Math.round(gRect.width);
          } else {
            out.twoColumns = false;
            out.childCount = kids.length;
          }
        }
        out.svgInTool = tool.querySelectorAll('svg').length;
      }
      let bottom = 0;
      if (tool) {
        let el = tool.closest('section') || tool;
        let sib = el.nextElementSibling;
        while (sib) {
          const r = sib.getBoundingClientRect();
          bottom += r.height;
          sib = sib.nextElementSibling;
        }
        const footer = document.querySelector('footer');
        if (footer) bottom -= footer.getBoundingClientRect().height;
      }
      out.bottomPx = Math.round(Math.max(0, bottom));
      out.pageH = Math.round(document.documentElement.scrollHeight);
      out.hOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;
      return out;
    });
    entry.info = m;
    if (!m.hasToolSection) entry.problems.push('NO #tool section');
    if (m.hasToolSection && !m.twoColumns && (m.splitGridCount || 0) > 0) entry.problems.push(`split-grid not 2col (cols=${m.col1W}/${m.col2W})`);
    if (m.hasToolSection && !m.splitGridCount) entry.problems.push('no lg 2-col split grid in tool area');
    if (m.hOverflow) entry.problems.push('horizontal overflow on desktop');
    if (m.bottomPx > 3200) entry.problems.push(`BIG BOTTOM ${m.bottomPx}px`);
    await page.screenshot({ path: `/tmp/shots/${dir}-desktop.png`, fullPage: false });
  } catch (e) {
    entry.problems.push('ERROR: ' + String(e).slice(0, 120));
  }
  results.push(entry);
}

await b2.close();
console.log(JSON.stringify(results, null, 1));
