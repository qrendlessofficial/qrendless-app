import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('eval()')) errs.push('[err] ' + m.text().slice(0, 200)); });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('**/*google-analytics*/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.locator('button', { hasText: 'Essential Only' }).first().click({ timeout: 6000 }).catch(() => console.log('no banner'));
await page.waitForTimeout(800);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(1200);
console.log('add buttons:', await page.locator('button[aria-label="Add bookmark"]').count());
const btn = page.locator('button[aria-label="Add bookmark"]').first();
console.log('enabled:', await btn.isEnabled(), 'visible:', await btn.isVisible());
await btn.click({ force: true });
await page.waitForTimeout(1500);
console.log('after force click -> editing:', await page.locator('input[aria-label="Bookmark title"]').count(), 'rows:', await page.locator('button[aria-label^="Bookmark: "]').count());
if (await page.locator('input[aria-label="Bookmark title"]').count() === 0) {
  await btn.click();
  await page.waitForTimeout(1500);
  console.log('after normal click -> editing:', await page.locator('input[aria-label="Bookmark title"]').count());
}
console.log(errs.join('\n') || 'no errors');
process.exit(0);
