import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(5000);
await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(900);
await page.locator('button[aria-label="Add bookmark"]').first().dispatchEvent('click');
await page.waitForTimeout(1200);
const inp = page.locator('input[aria-label="Bookmark title"]').last();
await inp.evaluateAll((els, v) => {
  const el = els[els.length - 1];
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, 'Row One');
await page.waitForTimeout(700);
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
console.log('row:', await page.locator('button[aria-label^="Bookmark: Row One"]').count());
const navInput = page.locator('input[aria-label="Current page number"]').first();
console.log('nav input count:', await page.locator('input[aria-label="Current page number"]').count(), 'value:', await navInput.inputValue());
await page.locator('button[aria-label="Next page"]').first().dispatchEvent('click');
await page.waitForTimeout(1200);
console.log('after dispatch Next:', await navInput.inputValue());
if ((await navInput.inputValue()) !== '2') {
  await page.locator('button[aria-label="Next page"]').first().click({ force: true });
  await page.waitForTimeout(1200);
  console.log('after force Next:', await navInput.inputValue());
}
process.exit(0);
