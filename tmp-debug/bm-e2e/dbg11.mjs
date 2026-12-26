import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true });
await page.goto('http://localhost:3000/blank-pdf/', { waitUntil: 'domcontentloaded' });
await page.locator('button[aria-label="Create blank PDF"]').waitFor({ timeout: 60000 });
await page.locator('button[aria-label="Create blank PDF"]').click();
await page.getByText('Your blank PDF is ready!').waitFor({ timeout: 60000 });
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 20000 }),
  page.locator('button', { hasText: 'Download' }).first().click({ timeout: 10000 }),
]).then((v) => v).catch((e) => { console.log('DL FAIL:', String(e).split('\n')[0]); return [null]; });
if (download) {
  console.log('DOWNLOAD OK:', download.suggestedFilename());
  await download.saveAs('/tmp/test-dl.pdf');
  console.log('saved size:', (await import('node:fs')).statSync('/tmp/test-dl.pdf').size);
}
await browser.close();
process.exit(0);
