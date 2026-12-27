// MI-3/MI-4 honest probe v2:
//  - SMALL: adopts smoke.cjs exemptions (sr-only, 1-2px decoys, inline A in p/li h>=16<44)
//  - OVERLAP: viewport-visible fixed/sticky only, elementFromPoint-verified at target center,
//             measured at scrollY=0 AND after scroll passes (sticky engage) — no offscreen false positives
//  - TINYINPUTS: sub-16px inputs at every width (iPad 768 residual check)
//  - HITAREA: verifies the breadcrumb Home link pseudo-expansion works
const { chromium, devices } = require('playwright');
const { execSync, spawn } = require('child_process');
const BASE = 'http://localhost:3000';

function serverAlive() {
  try { execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf8' }); return true; } catch { return false; }
}
async function ensureServer() {
  if (serverAlive()) return;
  console.log('[server] spawning (webpack, heap-capped)...');
  const child = spawn('node', ['node_modules/.bin/next', 'dev', '-p', '3000', '--webpack'], {
    cwd: '/home/z/my-project',
    env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=1400' },
    stdio: 'ignore', detached: true,
  });
  child.unref();
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 5000)); if (serverAlive()) { console.log('[server] ready'); return; } }
  throw new Error('server never came up');
}

const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : ['/bulk-qr/automotive', '/qr-customize', '/'];

(async () => {
  await ensureServer();
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });

  for (const t of PAGES) {
    for (const [w, h, dev] of [[360, 740, 'Pixel 5'], [320, 568, 'iPhone SE'], [768, 1024, 'iPad Mini']]) {
      const isPad = w >= 768;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: true, userAgent: isPad ? devices['iPad Mini'].userAgent : devices[dev].userAgent });
      const page = await ctx.newPage();
      try {
        await page.goto(BASE + t, { waitUntil: 'domcontentloaded', timeout: 90000 });
      } catch (e) { console.log('NAV-ERR', t, String(e).slice(0, 60)); await ctx.close(); continue; }
      await page.waitForTimeout(1800);

      console.log(`\n=== ${t} @${w} ===`);

      const audit = () => page.evaluate(() => {
        const vh = window.innerHeight, vw = window.innerWidth;
        const out = { small: [], overlap: [], tiny: [], hitarea: '' };
        const isVis = (el, r) => {
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
            && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
        };
        // SMALL (same exemptions as smoke.cjs)
        for (const el of document.querySelectorAll('button, a[href], summary, [role="button"]')) {
          const r = el.getBoundingClientRect();
          if (!isVis(el, r)) continue;
          if (el.classList.contains('sr-only') || (r.width <= 2 && r.height <= 2)) continue;
          if (el.tagName === 'A' && el.closest('p, li') && (el.textContent || '').trim().length >= 8) continue;
          const parEl = el.parentElement;
          const inlineInText = !!parEl && Array.from(parEl.childNodes).some((nd) => nd.nodeType === 3 && nd.textContent.trim().length > 0);
          if (el.tagName === 'A' && inlineInText && (el.textContent || '').trim().length >= 8) continue;
          if (r.width < 44 || r.height < 44) {
            // functional hit-area exemption (same rule as smoke.cjs)
            const px = Math.max(1, r.left + r.width / 2), py = Math.max(1, r.top - 14);
            if (py > 1 && py < vh) {
              const hitEl = document.elementFromPoint(px, py);
              if (hitEl === el || (hitEl && el.contains(hitEl))) continue;
            }
            const cls = String(el.className).slice(0, 90);
            out.small.push(`${Math.round(r.width)}x${Math.round(r.height)} ${el.tagName} "${(el.textContent || '').trim().slice(0, 24)}" :: ${cls}`);
            if (out.small.length >= 10) break;
          }
        }
        // TINYINPUTS
        for (const inp of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select')) {
          const r = inp.getBoundingClientRect();
          if (!r.width || !r.height || !isVis(inp, r)) continue;
          if (parseFloat(getComputedStyle(inp).fontSize) < 16) {
            out.tiny.push(`${inp.tagName}[type=${inp.type}] fs=${getComputedStyle(inp).fontSize} :: ${String(inp.className).slice(0, 70)}`);
            if (out.tiny.length >= 5) break;
          }
        }
        // OVERLAP — honest: fixed/sticky visible in viewport; target center in viewport;
        // elementFromPoint(center) must resolve INSIDE the overlay (=> target genuinely covered)
        const overlays = [];
        for (const el of document.querySelectorAll('body *')) {
          const cs = getComputedStyle(el);
          if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
          const r = el.getBoundingClientRect();
          if (!isVis(el, r)) continue;
          overlays.push({ el, r, label: `${el.tagName}.${String(el.className).slice(0, 50)} "${(el.textContent || '').trim().slice(0, 24)}"` });
        }
        for (const f of overlays) {
          for (const el of document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')) {
            if (f.el.contains(el) || el.contains(f.el)) continue;
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            if (cx < 0 || cx > vw || cy < 0 || cy > vh) continue; // center must be on-screen
            const topEl = document.elementFromPoint(cx, cy);
            if (!topEl) continue;
            if (topEl === el || el.contains(topEl) || topEl.contains(el)) continue; // reachable
            if (!f.el.contains(topEl)) continue; // covered by something else — not this overlay
            out.overlap.push(`${f.label} COVERS ${el.tagName} "${(el.textContent || '').trim().slice(0, 22)}" (covered-by=${String(topEl.className).slice(0, 40)})`);
            if (out.overlap.length >= 6) break;
          }
        }
        // HITAREA — breadcrumb Home link: is the point 16px above icon still the link?
        const home = document.querySelector('nav[aria-label="Breadcrumb"] a[aria-label="Home"], nav[aria-label="Breadcrumb"] a');
        if (home) {
          const r = home.getBoundingClientRect();
          const probeY = r.top - 16, probeX = r.left + r.width / 2;
          const hit = document.elementFromPoint(Math.max(1, probeX), Math.max(1, probeY));
          out.hitarea = `home-link rect ${Math.round(r.width)}x${Math.round(r.height)}; probe 14px above -> ${hit === home ? 'HITS LINK (44px area OK)' : hit ? String(hit.className).slice(0, 40) : 'null'}`;
        }
        return out;
      });

      // pass 1: scrollY = 0
      const r1 = await audit();
      const emit = (r, tag) => {
        console.log(`  [${tag}] SMALL(${r.small.length}) OVERLAP(${r.overlap.length}) TINY(${r.tiny.length}) ${r.hitarea}`);
        r.small.slice(0, 6).forEach((s) => console.log('    S ' + s));
        r.overlap.forEach((s) => console.log('    O ' + s));
        r.tiny.slice(0, 3).forEach((s) => console.log('    T ' + s));
      };
      emit(r1, 'scroll=0');

      // pass 2: scrolled (sticky engage)
      for (const frac of [0.35, 0.7]) {
        await page.evaluate((f) => window.scrollTo(0, document.documentElement.scrollHeight * f), frac);
        await page.waitForTimeout(600);
        const r2 = await audit();
        emit(r2, `scroll=${Math.round(frac * 100)}%`);
        if (r2.overlap.length >= 6) break;
      }
      const hOvf = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (hOvf > 1) console.log(`  HSCROLL: +${hOvf}px`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log('\nDONE');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
