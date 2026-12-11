import { chromium } from '/home/z/my-project/node_modules/playwright/index.mjs';
import fs from 'fs';

const OUT = '/home/z/my-project/audit-shots/mobile-before';
fs.mkdirSync(OUT, { recursive: true });

const routes = [
  ['home', '/'],
  ['qr-generator', '/qr-generator'],
  ['qr-type', '/qr-generator/communication/website-url'],
  ['barcode-generator', '/barcode-generator'],
  ['bulk-qr', '/bulk-qr'],
  ['qr-customize', '/qr-customize'],
  ['qr-scanner', '/qr-scanner'],
  ['blog', '/blog'],
  ['loan-calculator', '/loan-calculator'],
  ['pdf-merger', '/pdf-merger'],
  ['image-resizer', '/image-resizer'],
  ['about', '/about'],
];

const BROWSER_PATH = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';

let browser;
async function getBrowser() {
  if (!browser) {
    browser = await chromium.launch({ executablePath: BROWSER_PATH, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  }
  return browser;
}

const report = [];

for (const [name, route] of routes) {
  const b = await getBrowser();
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 150)); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e).slice(0, 150)));
  try {
    await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 45000 });
  } catch (e) {
    try { await page.waitForLoadState('domcontentloaded', { timeout: 8000 }); } catch {}
  }
  await page.waitForTimeout(1800);

  const audit = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    const bad = [];
    if (sw > vw + 1) {
      const all = document.querySelectorAll('*');
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.width > vw + 6 && r.right > vw + 6 && el.children.length < 40) {
          bad.push({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 80), w: Math.round(r.width), right: Math.round(r.right) });
          if (bad.length >= 8) break;
        }
      }
    }
    return { vw, sw, bad };
  });

  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  report.push({ route, vw: audit.vw, sw: audit.sw, overflow: audit.sw > audit.vw + 1, wideEls: audit.bad, consoleErrors: errors.slice(0, 4) });
  console.log(`${route}  vw=${audit.vw} sw=${audit.sw} overflow=${audit.sw > audit.vw + 1}`);
  await ctx.close();
}

fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
if (browser) await browser.close();
console.log('DONE');
