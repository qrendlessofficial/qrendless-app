import { chromium } from 'playwright-core';
const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const tools = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
for (const t of tools) {
  try {
    await page.goto(`http://localhost:3000/${t}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1200);
    const info = await page.evaluate(() => {
      const t = document.getElementById('tool');
      const inputs = Array.from(t.querySelectorAll('input')).map((i, idx) => ({
        idx, type: i.type || '?', ph: i.placeholder || '', aria: i.getAttribute('aria-label') || '',
        val: i.value, vis: i.offsetParent !== null,
      }));
      const tas = Array.from(t.querySelectorAll('textarea')).map((x, idx) => ({ idx, vis: x.offsetParent !== null, aria: x.getAttribute('aria-label') || '' }));
      return { inputs: inputs.filter(i => i.vis), tas: tas.filter(x => x.vis) };
    });
    console.log('=== ' + t + ' ===');
    for (const i of info.inputs) console.log(`  [${i.idx}] type=${i.type} ph="${i.ph}" aria="${i.aria}" val="${i.val}"`);
    for (const x of info.tas) console.log(`  TA[${x.idx}] aria="${x.aria}"`);
  } catch (e) { console.log('=== ' + t + ' === ERROR ' + String(e).slice(0, 80)); }
}
await browser.close();
