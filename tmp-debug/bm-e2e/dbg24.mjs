import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('eval()')) errs.push(m.text().slice(0, 200)); });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(4500);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(1000);
const jsonInput = page.locator('input[accept="application/json,.json"]');
console.log('json input count:', await jsonInput.count());
await jsonInput.setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/artifacts/bm05.json');
for (let i = 0; i < 10; i += 1) {
  await page.waitForTimeout(1000);
  console.log(`t${i}: rows=${await page.locator('button[aria-label^="Bookmark: "]').count()}`);
  if ((await page.locator('button[aria-label^="Bookmark: "]').count()) > 0) break;
}
console.log(errs.join('\n') || 'no errors');
process.exit(0);
