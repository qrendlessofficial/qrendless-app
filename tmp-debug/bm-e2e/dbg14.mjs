import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(800);
let okDispatch = 0;
for (let i = 0; i < 6; i += 1) {
  await page.locator('button[aria-label="Add bookmark"]').first().dispatchEvent('click');
  await page.waitForTimeout(900);
  if (await page.locator('input[aria-label="Bookmark title"]').count() > 0) { okDispatch = i + 1; break; }
}
console.log('dispatchEvent worked on try:', okDispatch);
console.log('editing:', await page.locator('input[aria-label="Bookmark title"]').count());
// rename + commit
const inp = page.locator('input[aria-label="Bookmark title"]').last();
await inp.dispatchEvent('focus');
await inp.fill('Row One');
console.log('value:', await inp.inputValue());
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
console.log('rows now:', await page.locator('button[aria-label^="Bookmark: Row One"]').count());
process.exit(0);
