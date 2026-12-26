import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 250)}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${String(e).slice(0, 500)}`));
await page.goto('http://localhost:3000/blank-pdf/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(9000);
console.log(logs.slice(0, 12).join('\n') || 'no console output');
const hydrated = await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label="Create blank PDF"]');
  return { hasBtn: !!btn, reactRoot: !!document.querySelector('[data-reactroot], #__next'), nextHydrated: !!window.__NEXT_HYDRATED__ ?? false };
});
console.log(JSON.stringify(hydrated));
// try dispatching a real click
await page.locator('button[aria-label="Create blank PDF"]').click({ timeout: 8000 }).catch((e) => console.log('click err:', String(e).split('\n')[0]));
await page.waitForTimeout(4000);
console.log('result screen:', await page.getByText('Your blank PDF is ready!').count());
process.exit(0);
