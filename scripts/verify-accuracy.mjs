/**
 * Deep accuracy + layout + mobile verification for all calculator tools.
 * Usage: node scripts/verify-accuracy.mjs tool1 tool2 ...
 * Per tool: fills real inputs, asserts real expected outputs, checks left/right
 * split, bottom size, desktop overflow, mobile overflow.
 */
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';

const RECIPES = {
  'age-calculator': {
    actions: [{ t: 'date', i: 0, v: '1990-05-15' }],
    expect: (now) => [{ re: new RegExp('(?<!\\d)' + Math.floor((now - new Date('1990-05-15')) / 31557600000) + '(?!\\d)') }],
  },
  'auto-loan-calculator': {
    actions: [{ t: 'fill', i: 0, v: '20000' }, { t: 'fill', i: 1, v: '2000' }, { t: 'fill', i: 2, v: '0' }, { t: 'fill', i: 3, v: '6' }, { t: 'fill', i: 4, v: '5' }],
    expect: () => [{ re: /347\.9/ }],
  },
  'basic-calculator': {
    actions: [{ t: 'keys', i: 0, v: ['1', '2', '×', '8', '='] }],
    expect: () => [{ re: /96/ }],
  },
  'bmi-calculator': {
    actions: [{ t: 'fill', i: 0, v: '170' }, { t: 'fill', i: 1, v: '65' }],
    expect: () => [{ re: /22\.5/ }],
  },
  'check-digit-calculator': {
    actions: [{ t: 'fill', i: 0, v: '400638133393' }],
    expect: () => [{ re: /4006381333931/ }],
  },
  'compound-interest-calculator': {
    actions: [{ t: 'fill', i: 0, v: '10000' }, { t: 'fill', i: 1, v: '7' }, { t: 'fill', i: 2, v: '20' }, { t: 'fill', i: 3, v: '250' }],
    expect: () => [{ re: /170,61\d/ }],
  },
  'concrete-calculator': {
    actions: [{ t: 'clickText', v: 'ft' }, { t: 'fill', i: 0, v: '10' }, { t: 'fill', i: 1, v: '10' }, { t: 'fill', i: 2, v: '0.5' }],
    expect: () => [{ re: /1\.85/ }],
  },
  'date-calculator': {
    actions: [{ t: 'date', i: 0, v: '2000-01-01' }, { t: 'date', i: 1, v: '2010-01-01' }],
    expect: () => [{ re: /3,653/ }],
  },
  'discount-calculator': {
    actions: [],
    expect: () => [{ re: /80(\.00)?/ }, { re: /20(\.00)?/ }],
  },
  'fraction-calculator': {
    actions: [],
    expect: () => [{ re: /5\/6/ }, { re: /0\.833333/ }],
  },
  'fuel-cost-calculator': {
    actions: [{ t: 'fill', i: 0, v: '500' }, { t: 'fill', i: 1, v: '25' }, { t: 'fill', i: 2, v: '3.5' }],
    expect: () => [{ re: /70(\.00)?/ }],
  },
  'gpa-calculator': { sanity: true, actions: [] },
  'income-calculator': { sanity: true, actions: [] },
  'loan-calculator': {
    actions: [{ t: 'fill', i: 0, v: '25000' }, { t: 'fill', i: 1, v: '7.5' }, { t: 'fill', i: 2, v: '5' }],
    expect: () => [{ re: /500\.95/ }, { re: /5,056\.92/ }],
  },
  'markup-calculator': {
    actions: [],
    expect: () => [{ re: /37\.5/ }, { re: /80(\.00)?/ }],
  },
  'mortgage-calculator': {
    actions: [{ t: 'fill', i: 0, v: '300000' }, { t: 'fill', i: 1, v: '0' }, { t: 'fill', i: 2, v: '30' }, { t: 'fill', i: 3, v: '6' }],
    expect: () => [{ re: /1,798\.6/ }],
  },
  'percentage-calculator': {
    actions: [{ t: 'fill', i: 0, v: '15' }, { t: 'fill', i: 1, v: '200' }],
    expect: () => [{ re: /(^|[^0-9])30([^0-9%]|$)/ }],
  },
  'quadratic-equation-calculator': {
    actions: [{ t: 'fill', i: 0, v: '1' }, { t: 'fill', i: 1, v: '-5' }, { t: 'fill', i: 2, v: '6' }],
    expect: () => [{ re: /x[₁1]\s*=\s*3/ }, { re: /x[₂2]\s*=\s*2/ }],
  },
  'retirement-calculator': { sanity: true, actions: [] },
  'roi-calculator': {
    actions: [{ t: 'fill', i: 0, v: '10000' }, { t: 'fill', i: 1, v: '18500' }, { t: 'fill', i: 2, v: '5' }],
    expect: () => [{ re: /85(\.0)?%?/ }, { re: /13\.09/ }],
  },
  'salary-calculator': { sanity: true, actions: [] },
  'sales-tax-calculator': {
    actions: [],
    expect: () => [{ re: /107\.25/ }],
  },
  'scientific-calculator': {
    actions: [{ t: 'keys', i: 0, v: ['9', '×', '9', '='] }],
    expect: () => [{ re: /81/ }],
  },
  'square-footage-calculator': {
    actions: [{ t: 'fill', i: 0, v: '12' }, { t: 'fill', i: 1, v: '10' }],
    expect: () => [{ re: /120/ }],
  },
  'statistics-calculator': {
    actions: [{ t: 'textarea', i: 0, v: '12, 7, 3, 19, 25, 8, 14' }],
    expect: () => [{ re: /12\.571/ }, { re: /(^|[^0-9])88([^0-9]|$)/ }],
  },
  'time-card-calculator': {
    actions: [{ t: 'time', i: 0, v: '09:00' }, { t: 'time', i: 1, v: '17:30' }],
    expect: () => [{ re: /8\.00h/ }],
  },
  'tip-calculator': {
    actions: [{ t: 'fill', i: 0, v: '100' }, { t: 'fill', i: 1, v: '1' }],
    expect: () => [{ re: /118\.00/ }, { re: /18\.00/ }],
  },
};

const now = Date.now();
const tools = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });

for (const tool of tools) {
  const r = RECIPES[tool] || { actions: [], expect: () => [] };
  const entry = { tool, acc: [], layout: {}, mobile: {}, pass: true };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`http://localhost:3000/${tool}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1400);

    // layout metrics (desktop)
    entry.layout = await page.evaluate(() => {
      const out = {};
      const toolEl = document.getElementById('tool');
      out.hasTool = !!toolEl;
      if (toolEl) {
        const grids = Array.from(toolEl.querySelectorAll('div')).filter((d) => {
          const cls = d.className || '';
          return typeof cls === 'string' && /lg:grid-cols-2|lg:grid-cols-\[/.test(cls);
        });
        out.splitGrids = grids.length;
        if (grids.length) {
          const g = grids[0];
          const kids = Array.from(g.children).filter((c) => c.offsetParent !== null);
          const gr = g.getBoundingClientRect();
          out.twoColumns = kids.length >= 2 && (kids[1].getBoundingClientRect().left - kids[0].getBoundingClientRect().right > 8) && kids[0].getBoundingClientRect().width < gr.width * 0.75;
        }
      }
      let bottom = 0;
      if (toolEl) {
        let sib = (toolEl.closest('section') || toolEl).nextElementSibling;
        while (sib) { bottom += sib.getBoundingClientRect().height; sib = sib.nextElementSibling; }
        const f = document.querySelector('footer');
        if (f) bottom -= f.getBoundingClientRect().height;
      }
      out.bottomPx = Math.round(Math.max(0, bottom));
      out.desktopOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;
      return out;
    });

    // accuracy: perform actions then assert expectations
    let text = '';
    if (r.actions?.length) {
      for (const a of r.actions) {
        if (a.t === 'fill') {
          await page.locator('#tool input:visible').nth(a.i).fill(a.v);
        } else if (a.t === 'clickText') {
          await page.locator('#tool button:visible', { hasText: a.v }).first().click();
        } else if (a.t === 'date') {
          await page.locator('#tool input[type="date"]:visible').nth(a.i).fill(a.v);
        } else if (a.t === 'time') {
          await page.locator('#tool input[type="time"]:visible').nth(a.i).fill(a.v);
        } else if (a.t === 'textarea') {
          await page.locator('#tool textarea:visible').nth(a.i).fill(a.v);
        } else if (a.t === 'keys') {
          for (const k of a.v) {
            await page.locator(`#tool button[aria-label="Calculator key ${k}"]`).first().click();
            await page.waitForTimeout(110);
          }
        }
        await page.waitForTimeout(220);
      }
      await page.waitForTimeout(600);
    }
    text = await page.evaluate(() => document.getElementById('tool')?.textContent || '');
    if (r.sanity) {
      const bad = /NaN|Infinity|undefined/.test(text);
      entry.acc.push(bad ? 'SANITY-FAIL: NaN/Infinity/undefined in output' : 'sanity-ok');
      if (bad) entry.pass = false;
    }
    for (const e of r.expect ? r.expect(now) : []) {
      const ok = e.re.test(text);
      entry.acc.push(`${ok ? 'OK' : 'FAIL'}:/${e.re.source.slice(0, 40)}/`);
      if (!ok) entry.pass = false;
    }
    await page.screenshot({ path: `/tmp/shots/${tool}-acc.png` });
    await page.close();

    // mobile viewport
    const mpage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mpage.goto(`http://localhost:3000/${tool}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await mpage.waitForTimeout(1000);
    entry.mobile = await mpage.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      hasTool: !!document.getElementById('tool'),
    }));
    await mpage.screenshot({ path: `/tmp/shots/${tool}-mobile.png` });
    await mpage.close();
  } catch (e) {
    entry.pass = false;
    entry.acc.push('ERROR: ' + String(e).slice(0, 140));
  }
  const l = entry.layout;
  console.log(
    (entry.pass ? 'PASS' : 'FAIL') + ' | ' + tool.padEnd(30)
    + ' | 2col:' + (l.twoColumns === undefined ? '-' : l.twoColumns) + ' grids:' + (l.splitGrids ?? '-')
    + ' | bottom:' + (l.bottomPx ?? '-') + 'px'
    + ' | deskOvf:' + (l.desktopOverflow ?? '-')
    + ' | mobOvf:' + (entry.mobile.overflow ?? '-')
    + ' | ' + entry.acc.join(' ; ')
  );
}

await browser.close();
