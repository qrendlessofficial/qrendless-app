import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(5000);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(800);
for (let i = 0; i < 5; i += 1) {
  await page.locator('button[aria-label="Add bookmark"]').first().dispatchEvent('click');
  await page.waitForTimeout(1100);
  const total = await page.locator('input').count();
  const titled = await page.locator('input[aria-label="Bookmark title"]').count();
  const rows = await page.locator('button[aria-label^="Bookmark: "]').count();
  console.log(`t${i}: totalInputs=${total} titledInputs=${titled} rows=${rows}`);
}
process.exit(0);
