/**
 * Interactive Known-Answer Verification — proves flagship tools really
 * compute correct results in the browser (not just render).
 *
 * For each tool: load page (mobile viewport), interact with real inputs,
 * then assert the expected value appears in the page text.
 *
 * Output: audit-reports/interactive-verify-results.json
 */
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';
const PROJECT = path.join(__dirname, '..');
const OUT = path.join(__dirname, '..', 'audit-reports', 'interactive-verify-results.json');

// ── Known-answer tests ──────────────────────────────────────────────────────
// { route, name, steps: [{action, ...}], expect: [{label, value}] }
// Actions:
//   fill:  { action:'fill', selector, value }
//   click: { action:'click', text }   (button whose accessible text matches)
//   select:{ action:'select', selector, value }
//   press: { action:'press', selector, key }
const TESTS = [
  {
    route: '/mortgage-calculator/', name: 'Mortgage',
    // [0] home price, [1] down payment %, [2] term yrs, [3] rate %
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '300000' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '20' },
      { action: 'fill', selector: 'input[type="number"]', nth: 2, value: '30' },
      { action: 'fill', selector: 'input[type="number"]', nth: 3, value: '6' },
    ],
    // 300000×0.8 = 240000 @ 6% / 30y → 1,438.92
    expect: [{ label: 'monthly payment ≈ 1438.92', anyOf: ['1,438.92', '1438.92'] }],
  },
  {
    route: '/tip-calculator/', name: 'Tip',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '100' },
    ],
    expect: [{ label: 'total 118 (default 18%)', anyOf: ['118.00', '118'] }],
  },
  {
    route: '/percentage-calculator/', name: 'Percentage',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '15' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '200' },
    ],
    expect: [{ label: '15% of 200 = 30', anyOf: ['30'] }],
  },
  {
    route: '/compound-interest-calculator/', name: 'Compound Interest',
    // [0] principal, [1] rate, [2] years, [3] monthly contribution
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '1000' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '5' },
      { action: 'fill', selector: 'input[type="number"]', nth: 2, value: '10' },
      { action: 'fill', selector: 'input[type="number"]', nth: 3, value: '0' },
    ],
    // monthly compounding default: 1000 × (1+0.05/12)^120 = 1,647.01
    expect: [{ label: 'future value ≈ 1,647.01 (monthly)', anyOf: ['1,647.01', '1647.01', '1,647'] }],
  },
  {
    route: '/bmi-calculator/', name: 'BMI',
    // [0] height cm, [1] weight kg
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '170' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '65' },
    ],
    expect: [{ label: 'BMI ≈ 22.49', anyOf: ['22.49', '22.5'] }],
  },
  {
    route: '/age-calculator/', name: 'Age',
    steps: [
      { action: 'fill', selector: 'input[type="date"]', nth: 0, value: '1990-01-01' },
    ],
    expect: [{ label: 'age 36 years', anyOf: ['36'] }],
  },
  {
    route: '/sales-tax-calculator/', name: 'Sales Tax',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '100' },
      { action: 'click', text: 'CA 7.25%' },
    ],
    expect: [{ label: 'total 107.25', anyOf: ['107.25'] }],
  },
  {
    route: '/loan-calculator/', name: 'Loan',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '10000' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '5' },
      { action: 'fill', selector: 'input[type="number"]', nth: 2, value: '5' },
    ],
    expect: [{ label: 'monthly ≈ 188.71', anyOf: ['188.71', '188.7'] }],
  },
  {
    route: '/discount-calculator/', name: 'Discount',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '200' },
      { action: 'click', text: '10%' },
    ],
    expect: [{ label: 'sale price 180', anyOf: ['180'] }],
  },
  {
    route: '/simple-interest-calculator/', name: 'Simple Interest',
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '1000' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '5' },
      { action: 'fill', selector: 'input[type="number"]', nth: 2, value: '2' },
    ],
    expect: [{ label: 'interest 100', anyOf: ['100'] }],
  },
  {
    route: '/auto-loan-calculator/', name: 'Auto Loan',
    // [0] price, [1] down payment, [2] trade-in, [3] rate, [4] term
    steps: [
      { action: 'fill', selector: 'input[type="number"]', nth: 0, value: '20000' },
      { action: 'fill', selector: 'input[type="number"]', nth: 1, value: '0' },
      { action: 'fill', selector: 'input[type="number"]', nth: 2, value: '0' },
      { action: 'fill', selector: 'input[type="number"]', nth: 3, value: '6' },
      { action: 'fill', selector: 'input[type="number"]', nth: 4, value: '5' },
    ],
    expect: [{ label: 'payment ≈ 386.66', anyOf: ['386.66', '386.7'] }],
  },
];

// ── Server lifecycle (same OOM guards as smoke test) ───────────────────────
function serverAlive() {
  try {
    const out = execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 8 ${BASE}/`, { encoding: 'utf-8' });
    return out.trim() === '200';
  } catch { return false; }
}
function freeMemMB() {
  try {
    const out = execSync('free -m | awk "/^Mem:/ {print $7}"', { encoding: 'utf-8' });
    return parseInt(out.trim(), 10);
  } catch { return 4096; }
}
function startServer() {
  for (let i = 0; i < 20 && freeMemMB() < 2200; i++) execSync('sleep 2');
  const p = spawn('./node_modules/.bin/next', ['dev', '-p', '3000'], {
    cwd: PROJECT, stdio: ['ignore', 'ignore', 'ignore'],
  });
  p.unref();
  for (let i = 0; i < 45; i++) {
    if (serverAlive()) return true;
    execSync('sleep 1');
  }
  return false;
}
function restartServer() {
  try { execSync('pkill -f "next dev" 2>/dev/null || true'); execSync('pkill -f "next-server" 2>/dev/null || true'); } catch {}
  execSync('sleep 2');
  return startServer();
}

async function runTest(browser, t) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const result = { route: t.route, name: t.name, status: 'OK', details: [] };
  try {
    let navigated = false;
    for (let a = 0; a < 3; a++) {
      try { await page.goto(BASE + t.route, { waitUntil: 'load', timeout: 60000 }); navigated = true; break; }
      catch { if (!serverAlive()) await restartServer(); }
    }
    if (!navigated) throw new Error('nav failed after retries');
    await page.waitForTimeout(600);

    if (t.steps.length === 0) { result.status = 'SKIPPED'; await ctx.close(); return result; }

    for (const s of t.steps) {
      if (s.action === 'fill') {
        const el = page.locator(`${s.selector}`).nth(s.nth || 0);
        await el.scrollIntoViewIfNeeded();
        await el.fill(s.value);
        await page.waitForTimeout(150);
      } else if (s.action === 'click') {
        await page.getByRole('button', { name: s.text }).first().click();
      }
    }
    await page.waitForTimeout(500);
    const body = await page.evaluate(() => document.body.innerText);
    for (const e of t.expect) {
      const hit = e.anyOf.some(v => body.includes(v));
      result.details.push({ label: e.label, pass: hit });
      if (!hit) result.status = 'MISMATCH';
    }
  } catch (err) {
    result.status = 'ERROR';
    result.error = String(err).slice(0, 300);
  }
  await ctx.close();
  return result;
}

async function main() {
  if (!serverAlive()) await startServer();
  const browser = await chromium.launch();
  const results = [];
  for (const t of TESTS) {
    const r = await runTest(browser, t);
    results.push(r);
    console.log(`${r.status.padEnd(9)} ${t.route} ${r.details.map(d => `${d.label}:${d.pass ? 'PASS' : 'FAIL'}`).join(' | ')}${r.error ? ' ERR:' + r.error.slice(0, 80) : ''}`);
    // bound memory: restart every 6 tests
    if (results.length % 6 === 0 && results.length < TESTS.length) await restartServer();
  }
  await browser.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 2));
  const fails = results.filter(r => r.status !== 'OK' && r.status !== 'SKIPPED');
  console.log(`\n${results.length} tests, ${fails.length} not-passing`);
}

main().catch(e => { console.error(e); process.exit(1); });
