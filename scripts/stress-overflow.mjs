// Stress-test calculators with extreme long-number inputs.
// Detects: (1) page horizontal overflow, (2) elements extending past viewport,
// (3) long digit strings clipped/overflowing their container (scrollWidth > clientWidth).
// usage: node scripts/stress-overflow.mjs <slug> <width>
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slug = process.argv[2];
const width = parseInt(process.argv[3] || '390', 10);
const HUGE = ['999999999999', '999999999997', '999999999983', '999999999979', '888888888888', '777777777777'];

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width, height: 860 } });
const page = await ctx.newPage();
await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(1500);

// Fill all visible inputs with extreme values (skip date/time/range/hidden)
const filled = await page.evaluate((HUGE) => {
  const inputs = Array.from(document.querySelectorAll('#tool input, #tool textarea'))
    .filter((el) => el.offsetParent !== null);
  const t = ['INPUT', 'TEXTAREA'];
  let i = 0;
  for (const el of inputs) {
    if (el instanceof HTMLTextAreaElement) {
      el.value = '999999999999, 888888888888, 777777777777, 999999999997, 666666666666, 555555555555, 444444444444';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      i++; continue;
    }
    if (el instanceof HTMLInputElement) {
      const ty = el.type;
      if (ty === 'date' || ty === 'time' || ty === 'range' || ty === 'checkbox' || ty === 'radio' || ty === 'hidden') continue;
      const v = HUGE[i % HUGE.length];
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      i++;
    }
  }
  return i;
}, HUGE);

// basic/scientific: drive keypad with a huge multiplication
const keypadDone = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('#tool button')).filter((b) => b.offsetParent !== null);
  const find = (label) => btns.find((b) => b.textContent.trim() === label);
  const nine = find('9'), mul = find('×'), eq = find('=');
  if (!nine || !mul || !eq) return false;
  for (let k = 0; k < 12; k++) { nine.click(); }
  mul.click();
  for (let k = 0; k < 12; k++) { nine.click(); }
  eq.click();
  return true;
});
await page.waitForTimeout(900);

const report = await page.evaluate((vw) => {
  const out = { pageOverflow: 0, offenders: [], clipped: [] };
  out.pageOverflow = Math.max(0, document.documentElement.scrollWidth - vw);
  const tool = document.querySelector('#tool');
  if (!tool) return out;
  const all = Array.from(tool.querySelectorAll('*'));
  for (const el of all) {
    if (el.offsetParent === null) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 2 && r.width > 0) {
      const txt = (el.textContent || '').trim().slice(0, 40);
      out.offenders.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 60), txt, right: Math.round(r.right), w: Math.round(r.width) });
    }
    const ownText = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join('');
    if (/[\d$.,%/\-]{16,}/.test(ownText) && el.scrollWidth > el.clientWidth + 2) {
      out.clipped.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 60), txt: ownText.trim().slice(0, 44), sw: el.scrollWidth, cw: el.clientWidth });
    }
  }
  out.offenders = out.offenders.slice(0, 12);
  out.clipped = out.clipped.slice(0, 12);
  return out;
}, width);

const el = await page.$('#tool');
if (el) await el.screenshot({ path: `/tmp/stress/${width}-${slug}.png` });
console.log(JSON.stringify({ slug, width, filled, keypadDone, ...report }));
await browser.close();
