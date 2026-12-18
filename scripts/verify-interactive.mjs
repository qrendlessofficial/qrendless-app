/**
 * Interactive verification: live charts update on input; keypad tools work.
 * Usage: node scripts/verify-interactive.mjs tool1 tool2 ...
 */
import { chromium } from 'playwright-core';

const tools = process.argv.slice(2);
const exe = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const out = [];

for (const tool of tools) {
  const entry = { tool, checks: [], pass: true };
  try {
    await page.goto(`http://localhost:3000/${tool}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1500);

    if (tool === 'basic-calculator') {
      // press 1 2 × 8 = via keypad buttons (aria-label = "Calculator key X")
      const press = async (label) => {
        await page.locator(`#tool button[aria-label="Calculator key ${label}"]`).first().click();
        await page.waitForTimeout(120);
      };
      await press('1'); await press('2'); await press('×'); await press('8'); await press('=');
      const display = await page.evaluate(() => document.querySelector('#tool')?.textContent?.match(/96/) ? 'has-96' : 'no-96');
      const tapeRows = await page.locator('#tool [class*="max-h-64"] > div').count();
      entry.checks.push(`display:${display}`, `tapeRows:${tapeRows}`);
      if (display !== 'has-96' || tapeRows < 1) entry.pass = false;
      await page.screenshot({ path: `/tmp/shots/${tool}-after.png` });
    } else if (tool === 'scientific-calculator') {
      const press = async (label) => {
        await page.locator(`#tool button[aria-label="Calculator key ${label}"]`).first().click();
        await page.waitForTimeout(120);
      };
      await press('9'); await press('×'); await press('9'); await press('=');
      const has81 = await page.evaluate(() => document.querySelector('#tool')?.textContent?.includes('81') ? 'has-81' : 'no-81');
      const tapeRows = await page.locator('#tool [class*="max-h-64"] > div').count();
      entry.checks.push(`display:${has81}`, `tapeRows:${tapeRows}`);
      if (has81 !== 'has-81' || tapeRows < 1) entry.pass = false;
      await page.screenshot({ path: `/tmp/shots/${tool}-after.png` });
    } else {
      // generic: find first number input inside tool, read a chart/graph signature before+after change
      const before = await page.evaluate(() => {
        const t = document.getElementById('tool');
        const inp = t?.querySelector('input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]');
        const sig = t?.textContent?.slice(0, 4000) || '';
        return { inp: !!inp, sig };
      });
      if (!before.inp) {
        entry.checks.push('no-number-input-found (skip)');
      } else {
        // fill the first TWO visible number inputs (most tools need both operands)
        const nInputs = await page.locator('#tool input:visible').count();
        await page.locator('#tool input:visible').first().fill('7777');
        await page.waitForTimeout(150);
        if (nInputs > 1) {
          await page.locator('#tool input:visible').nth(1).fill('42');
        }
        await page.waitForTimeout(700);
        const after = await page.evaluate(() => {
          const t = document.getElementById('tool');
          return { sig: t?.textContent?.slice(0, 4000) || '' };
        });
        const changed = after.sig !== before.sig;
        entry.checks.push(`liveUpdate:${changed}`);
        if (!changed) entry.pass = false;
        await page.screenshot({ path: `/tmp/shots/${tool}-after.png` });
      }
    }
  } catch (e) {
    entry.pass = false;
    entry.checks.push('ERROR: ' + String(e).slice(0, 120));
  }
  out.push(entry);
  console.log((entry.pass ? 'PASS' : 'FAIL') + ' | ' + tool + ' | ' + entry.checks.join(' ; '));
}

await browser.close();
