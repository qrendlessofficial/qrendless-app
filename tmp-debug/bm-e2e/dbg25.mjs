import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
const ess = page.locator('button', { hasText: 'Essential Only' }).first();
if ((await ess.count()) > 0) { await ess.dispatchEvent('click'); await page.waitForTimeout(600); }
await page.waitForTimeout(1500);
// DataTransfer upload (suite style)
const b64 = readFileSync('/home/z/my-project/tmp-debug/bm-e2e/plain4.pdf').toString('base64');
await page.evaluate(([b]) => {
  const input = document.querySelector('input[type="file"][accept*="pdf"]');
  const bin = atob(b); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  const dt = new DataTransfer();
  dt.items.add(new File([bytes], 'plain4.pdf', { type: 'application/pdf' }));
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}, [b64]);
await page.locator('button[aria-label="Add bookmark"]').first().waitFor({ timeout: 45000 });
await page.waitForTimeout(800);
const content = readFileSync('/home/z/my-project/tmp-debug/bm-e2e/artifacts/bm05.json', 'utf8');
await page.evaluate(([c]) => {
  const input = document.querySelector('input[accept="application/json,.json"]');
  const dt = new DataTransfer();
  dt.items.add(new File([c], 'bookmarks.json', { type: 'application/json' }));
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}, [content]);
for (let i = 0; i < 8; i += 1) {
  await page.waitForTimeout(1000);
  const rows = await page.locator('button[aria-label^="Bookmark: "]').count();
  const err = 0;
  const errText = '';
  console.log(`t${i}: rows=${rows} err=${errText ?? ''}`);
  if (rows > 0) break;
}
process.exit(0);
