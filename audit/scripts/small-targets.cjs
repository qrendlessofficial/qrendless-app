// One-off: enumerate sub-44px interactive elements on given URLs with full classes
const { chromium, devices } = require('playwright');
const { execSync, spawn } = require('child_process');
const BASE = 'http://localhost:3000';
function serverAlive() { try { execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf8' }); return true; } catch { return false; } }
(async () => {
  if (!serverAlive()) {
    spawn('setsid', ['bash', '-c', 'cd /home/z/my-project && NODE_OPTIONS=--max-old-space-size=1400 node node_modules/.bin/next dev -p 3000 --webpack >> dev.log 2>&1 < /dev/null'], { detached: true, stdio: 'ignore' }).unref();
    for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5000)); if (serverAlive()) break; }
  }
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  for (const t of process.argv.slice(2).length ? process.argv.slice(2) : ['/bulk-qr/automotive']) {
    try { await page.goto(BASE + t, { waitUntil: 'domcontentloaded', timeout: 90000 }); } catch (e) { console.log('NAV-ERR', t, String(e).slice(0, 60)); continue; }
    await page.waitForTimeout(1500);
    console.log('=== ' + t + ' @360 ===');
    const small = await page.evaluate(() => {
      const out = [];
      const seen = new Set();
      for (const el of document.querySelectorAll('button, a[href], [role="button"]')) {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (getComputedStyle(el).visibility === 'hidden') continue;
        if (r.width >= 44 && r.height >= 44) continue;
        const sig = `${el.tagName}:${Math.round(r.width)}x${Math.round(r.height)}:${String(el.className).slice(0, 70)}`;
        if (seen.has(sig)) continue; seen.add(sig);
        out.push(`${sig} text="${(el.textContent || '').trim().slice(0, 24)}"`);
        if (out.length >= 14) break;
      }
      return out;
    });
    small.forEach((s) => console.log('  ' + s));
  }
  await browser.close();
})();
