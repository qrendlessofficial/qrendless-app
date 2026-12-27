import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
async function trial(label, vp, blocks) {
  const page = await browser.newPage({ acceptDownloads: true, viewport: vp });
  if (blocks) {
    await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.route('**/*google-analytics*/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.route('**/*googletagmanager*/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.route('**/*gtag/**', (r) => r.fulfill({ status: 204, body: '' }));
  }
  await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
  await page.locator('div[role="button"]:has-text("Select PDF")').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf');
  await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 30000 });
  await page.locator('button[aria-label="Add bookmark"]').first().click();
  await page.waitForTimeout(2200);
  const rows = await page.locator('button[aria-label^="Bookmark: "]').count();
  const editing = await page.locator('input[aria-label="Bookmark title"]').count();
  console.log(`${label}: rows=${rows} editing=${editing}`);
  await page.close();
}
await trial('A 720x540 noblocks', { width: 720, height: 540 }, false);
await trial('B 720x540 blocks  ', { width: 720, height: 540 }, true);
await trial('C 1280x800 noblocks', { width: 1280, height: 800 }, false);
await trial('D 1280x800 blocks  ', { width: 1280, height: 800 }, true);
await browser.close();
process.exit(0);
