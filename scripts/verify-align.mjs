// Precise alignment verifier for task 2-a (equal-height two-column tool grid)
// usage: node scripts/verify-align.mjs <slug> <width>
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slug = process.argv[2];
const width = parseInt(process.argv[3] || '1440', 10);

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width, height: 900 } });
const page = await ctx.newPage();
await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2000);
const m = await page.evaluate(() => {
  const tool = document.querySelector('#tool');
  if (!tool) return { error: 'no #tool' };
  const grid = tool.querySelector('.grid.gap-4.lg\\:grid-cols-2.lg\\:items-stretch')
    || Array.from(tool.querySelectorAll('.grid')).find(g => /lg:grid-cols-2/.test(g.className) && /lg:items-stretch/.test(g.className));
  if (!grid) return { error: 'no stretch grid' };
  const kids = Array.from(grid.children);
  const rects = kids.map(el => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), h: Math.round(r.height) };
  });
  // overflow / clip check inside both cards
  const overflows = kids.map(el => {
    const r = el.getBoundingClientRect();
    let worst = 0;
    el.querySelectorAll('*').forEach(c => {
      const cr = c.getBoundingClientRect();
      if (cr.height === 0 || cr.width === 0) return;
      const over = Math.max(0, cr.bottom - r.bottom, r.top - cr.top);
      if (over > worst) worst = over;
    });
    return Math.round(worst);
  });
  // right card: chart rendered + centering wrapper active
  const right = kids[kids.length - 1];
  const chartEl = right.querySelector('[role="img"], svg, canvas');
  const wrapper = right.querySelector(':scope > div.flex.flex-col.justify-center');
  const wStyle = wrapper ? getComputedStyle(wrapper) : null;
  return { nKids: kids.length, rects, overflows, docH: (document.querySelector('main') || document.documentElement).scrollHeight,
    chartRendered: !!chartEl, wrapperFlex: wStyle ? wStyle.flexGrow : null, wrapperJustify: wStyle ? wStyle.justifyContent : null,
    rightText: right.innerText.slice(0, 60).replace(/\n/g, ' | ') };
});
console.log(`${width} ${slug}: ${JSON.stringify(m)}`);
if (m.error) { console.log('FAIL', m.error); await browser.close(); process.exit(1); }
const [a, b] = m.rects;
const topDelta = Math.abs(a.top - b.top);
const botDelta = Math.abs(a.bottom - b.bottom);
const pass = m.nKids === 2 && topDelta <= 1 && botDelta <= 1 && Math.max(...m.overflows) <= 1 && m.docH > 1500 && m.chartRendered && m.wrapperJustify === 'center';
console.log(`${pass ? 'PASS' : 'FAIL'} topDelta=${topDelta.toFixed(1)} botDelta=${botDelta.toFixed(1)} maxOverflow=${Math.max(...m.overflows)}px docH=${m.docH} chart=${m.chartRendered} wrapperFlex=${m.wrapperFlex} justify=${m.wrapperJustify} right="${m.rightText}"`);
await browser.close();
process.exit(pass ? 0 : 1);
