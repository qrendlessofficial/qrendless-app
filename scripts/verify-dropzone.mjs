// Dropzone unification sweep — verifies every image/PDF tool upload box
// matches the unified reference design.
// usage: node scripts/verify-dropzone.mjs slug1 slug2 ...
// Per slug: PASS/FAIL + reason. Checks (within the upload box):
//   1. page loads (HTTP 200, non-empty render)
//   2. mono format line present ("processed locally, never uploaded")
//   3. the line sits inside a dashed-border box (border-style dashed)
//   4. box contains an icon tile with an svg glyph
//   5. box contains a file input (functional wiring preserved)
//   6. NO browse button inside the box
//   7. no page-level horizontal overflow at 390px
import { chromium } from 'playwright-core';

const EXE = '/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell';
const slugs = process.argv.slice(2);
if (slugs.length === 0) { console.error('usage: node scripts/verify-dropzone.mjs slug...'); process.exit(2); }

const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const results = [];

for (const slug of slugs) {
  let verdict;
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 860 } });
    const page = await ctx.newPage();
    const resp = await page.goto(`http://localhost:3000/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1200);
    if (!resp || resp.status() !== 200) {
      verdict = { slug, pass: false, why: `HTTP ${resp ? resp.status() : 'null'}` };
    } else {
      const m = await page.evaluate(() => {
        const out = { monoLine: false, dashed: false, iconSvg: false, fileInput: false, browseBtn: false, hOverflow: 0, boxText: '' };
        out.hOverflow = Math.max(0, document.documentElement.scrollWidth - 390);
        // locate the mono format line
        const el = Array.from(document.querySelectorAll('p')).find((p) => /processed locally, never uploaded/.test(p.textContent || ''));
        if (!el) return out;
        out.monoLine = true;
        // walk up to the dashed box
        let box = el.closest('div');
        while (box && !getComputedStyle(box).borderStyle.includes('dashed')) box = box.parentElement;
        if (!box) return out;
        out.dashed = true;
        out.boxText = (box.querySelector('h3')?.textContent || '').trim().slice(0, 60);
        out.iconSvg = !!box.querySelector('svg');
        out.fileInput = !!box.querySelector('input[type="file"]');
        out.browseBtn = /browse/i.test(Array.from(box.querySelectorAll('span,button')).map((b) => b.textContent || '').join(' ')) && !/click to browse/i.test(box.querySelector('h3')?.textContent || '');
        return out;
      });
      const pass = m.monoLine && m.dashed && m.iconSvg && m.fileInput && !m.browseBtn && m.hOverflow === 0;
      const why = !m.monoLine ? 'no mono format line' : !m.dashed ? 'mono line not in dashed box' : !m.iconSvg ? 'no icon svg' : !m.fileInput ? 'no file input' : m.browseBtn ? 'browse button still present' : m.hOverflow > 0 ? `h-overflow ${m.hOverflow}px` : 'ok';
      verdict = { slug, pass, why, title: m.boxText };
    }
    await ctx.close();
  } catch (e) {
    verdict = { slug, pass: false, why: `ERROR ${String(e).slice(0, 90)}` };
  }
  results.push(verdict);
  console.log(`${verdict.pass ? 'PASS' : 'FAIL'} | ${slug} | ${verdict.why} | "${verdict.title || ''}"`);
}

await browser.close();
const fails = results.filter((r) => !r.pass);
console.log(`\n${results.length - fails.length}/${results.length} PASS`);
process.exit(fails.length ? 1 : 0);
