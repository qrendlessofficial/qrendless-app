import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('eval()')) console.log('[err]', m.text().slice(0, 150)); });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
const ess = page.locator('button', { hasText: 'Essential Only' }).first();
if ((await ess.count()) > 0) { await ess.dispatchEvent('click'); await page.waitForTimeout(600); }
await page.waitForTimeout(1500);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(800);
for (let i = 0; i < 3; i += 1) {
  await page.locator('button[aria-label="Add bookmark"]').first().dispatchEvent('click');
  await page.waitForTimeout(1200);
  console.log(`t${i}: titled=${await page.locator('input[aria-label="Bookmark title"]').count()} rows=${await page.locator('button[aria-label^="Bookmark: "]').count()}`);
}
process.exit(0);
