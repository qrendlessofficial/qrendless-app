// Probe: exact 404 URLs, fixed-element inventory, tiny-input details on representative pages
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
  const page = await browser.newPage({ ...devices['iPhone 13'], viewport: { width: 360, height: 740 } });
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('fonts.g') && !r.url().includes('google') && !r.url().includes('pagead')) bad.push(r.status() + ' ' + r.url().slice(0, 130)); });
  const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['/bulk-qr/automotive', '/qr-decoder', '/barcode-generator/codablock-f'];
  for (const t of targets) {
    bad.length = 0;
    try { await page.goto(BASE + t, { waitUntil: 'networkidle', timeout: 90000 }); } catch (e) { console.log('NAV-ERR', t, String(e).slice(0, 80)); continue; }
    await page.waitForTimeout(1200);
    console.log('=== ' + t + ' ===');
    if (bad.length) { console.log('BAD-RESPONSES:'); bad.slice(0, 6).forEach((b) => console.log('  ' + b)); }
    const info = await page.evaluate(() => {
      const out = { fixed: [], tiny: [] };
      for (const f of document.querySelectorAll('body *')) {
        const st = getComputedStyle(f); if (st.position !== 'fixed' && st.position !== 'sticky') continue;
        const r = f.getBoundingClientRect(); if (!r.width || !r.height) continue;
        out.fixed.push({ tag: f.tagName, cls: String(f.className).slice(0, 80), text: (f.textContent || '').trim().slice(0, 40), rect: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`, z: st.zIndex });
      }
      for (const inp of document.querySelectorAll('input:not([type=hidden]), textarea, select')) {
        const r = inp.getBoundingClientRect(); if (!r.width) continue;
        const fs = getComputedStyle(inp).fontSize;
        if (parseFloat(fs) < 16 || r.height < 44) out.tiny.push({ type: inp.type, ph: (inp.placeholder || '').slice(0, 24), fs, h: Math.round(r.height), cls: String(inp.className).slice(0, 60) });
      }
      return out;
    });
    info.fixed.slice(0, 8).forEach((f) => console.log(`FIXED ${f.tag} z=${f.z} [${f.rect}] cls="${f.cls}" text="${f.text}"`));
    info.tiny.slice(0, 8).forEach((f) => console.log(`TINY type=${f.type} fs=${f.fs} h=${f.h} ph="${f.ph}" cls="${f.cls}"`));
  }
  await browser.close();
})();
