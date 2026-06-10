import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

const downloadDir = '/home/z/my-project/test-browser/downloads';
mkdirSync(downloadDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });
  
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  
  // Navigate to Bulk QR and set up
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  
  await page.locator('button').filter({ hasText: 'Bulk QR' }).first().click();
  await page.waitForTimeout(2000);
  
  await page.locator('button').filter({ hasText: 'Website URL' }).first().click();
  await page.waitForTimeout(2000);
  await page.waitForSelector('text=Add Row', { timeout: 10000 });
  
  const addRowBtn = page.locator('button').filter({ hasText: /^Add Row$/ }).first();
  await addRowBtn.click();
  await page.waitForTimeout(1000);
  await page.getByRole('textbox', { name: 'Website URL' }).first().fill('https://z.ai');
  await page.waitForTimeout(1500);
  await addRowBtn.click();
  await page.waitForTimeout(1000);
  
  // Generate
  await page.locator('button').filter({ hasText: /Generate.*QR/ }).first().click();
  await page.waitForTimeout(8000);
  
  let bulkReady = await page.locator('text=Bulk Ready').count();
  if (bulkReady === 0) {
    const genBtn2 = page.locator('button').filter({ hasText: /Generate.*QR/ }).first();
    if (await genBtn2.isVisible().catch(() => false)) {
      await genBtn2.click();
      await page.waitForTimeout(5000);
    }
  }
  
  // Test Transparent PNG specifically
  console.log('Testing Transparent PNG download...');
  const transBtn = page.locator('button[aria-pressed]').filter({ hasText: 'Trans.' }).first();
  await transBtn.click();
  await page.waitForTimeout(2000);
  
  const dlBtnText = await page.locator('button').filter({ hasText: /Download/ }).first().textContent();
  console.log('Download button text: ' + dlBtnText.trim());
  
  try {
    const fmtDlBtn = page.locator('button').filter({ hasText: /Download/ }).first();
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 120000 }),
      fmtDlBtn.click(),
    ]);
    
    const zipPath = join(downloadDir, 'trans-download.zip');
    await download.saveAs(zipPath);
    console.log('Transparent PNG ZIP saved');
    
    const csvContent = execSync(`unzip -p "${zipPath}" _VERIFICATION_CERTIFICATE.csv`).toString();
    console.log('CSV: ' + csvContent);
    
    if (csvContent.includes('OK') && !csvContent.includes('FAILED')) {
      console.log('✅ Trans. CSV: OK');
    } else {
      console.log('❌ Trans. CSV: Issue found');
    }
  } catch (e) {
    console.log('❌ Transparent PNG download failed: ' + e.message);
    
    // Check if the download is taking too long - maybe check page state
    const pageState = await page.locator('button').filter({ hasText: /Download/ }).first().textContent().catch(() => 'unknown');
    console.log('Download button state: ' + pageState);
  }
  
  await browser.close();
})().catch(e => console.error('Test failed:', e.message));
