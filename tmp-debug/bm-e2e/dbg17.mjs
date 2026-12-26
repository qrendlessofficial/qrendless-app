import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
async function trial(label, n) {
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
  await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4500);
  await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
  await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(800);
  await page.locator('button[aria-label="Add bookmark"]').first().dispatchEvent('click');
  await page.waitForTimeout(1200);
  console.log(`${label}: titledInputs=${await page.locator('input[aria-label="Bookmark title"]').count()}`);
  await page.close();
}
await trial('page 1', 1);
await trial('page 2', 2);
await trial('page 3', 3);
await browser.close();
process.exit(0);
