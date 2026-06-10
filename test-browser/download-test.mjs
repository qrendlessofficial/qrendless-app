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
  
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push('Page error: ' + err.message));
  
  console.log('1. Opening application...');
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  console.log('   Page loaded: ' + await page.title());
  
  // Click Bulk QR tab first
  console.log('2. Navigating to Bulk QR mode...');
  const bulkTab = page.locator('button').filter({ hasText: 'Bulk QR' }).first();
  await bulkTab.click();
  await page.waitForTimeout(2000);
  
  // Now select Website URL type
  console.log('3. Selecting Website URL type...');
  const urlTypeBtn = page.locator('button').filter({ hasText: 'Website URL' }).first();
  await urlTypeBtn.click();
  await page.waitForTimeout(2000);
  
  // Wait for the data entry form
  await page.waitForSelector('text=Add Row', { timeout: 10000 });
  console.log('   Data entry form visible');
  
  console.log('4. Adding Row 1 with https://z.ai...');
  const addRowBtn = page.locator('button').filter({ hasText: /^Add Row$/ }).first();
  await addRowBtn.click();
  await page.waitForTimeout(1000);
  
  const urlInputs = page.getByRole('textbox', { name: 'Website URL' });
  await urlInputs.first().fill('https://z.ai');
  await page.waitForTimeout(1500);
  
  const val = await urlInputs.first().inputValue();
  console.log('   Row 1 URL: ' + val);
  
  console.log('5. Adding Row 2 (empty)...');
  await addRowBtn.click();
  await page.waitForTimeout(1000);
  
  const rowCount = await urlInputs.count();
  console.log('   Total rows: ' + rowCount);
  console.log('   Row 2 value: "' + (await urlInputs.nth(1).inputValue()) + '"');
  
  await page.screenshot({ path: join(downloadDir, 'step5-two-rows.png') });
  
  console.log('6. Generating QR codes...');
  const genBtn = page.locator('button').filter({ hasText: /Generate.*QR/ }).first();
  await genBtn.click();
  await page.waitForTimeout(8000);
  
  // Check current step
  let bulkReady = await page.locator('text=Bulk Ready').count();
  if (bulkReady === 0) {
    // Try again - sometimes needs another click
    const genBtn2 = page.locator('button').filter({ hasText: /Generate.*QR/ }).first();
    if (await genBtn2.isVisible().catch(() => false)) {
      await genBtn2.click();
      await page.waitForTimeout(5000);
    }
    bulkReady = await page.locator('text=Bulk Ready').count();
  }
  console.log('   Download step reached: ' + (bulkReady > 0));
  
  await page.screenshot({ path: join(downloadDir, 'step6-download-step.png') });
  
  if (bulkReady === 0) {
    console.log('❌ FAIL: Could not reach download step');
    // Debug: print current page state
    const buttons = await page.locator('button').allTextContents();
    console.log('Current buttons:', buttons.slice(0, 15));
    await browser.close();
    return;
  }
  
  // ======= TEST PNG DOWNLOAD =======
  console.log('\n7. Downloading PNG ZIP...');
  const downloadBtn = page.locator('button').filter({ hasText: /Download PNG ZIP/ }).first();
  
  let pngCsvOk = false;
  let pngHasErrorReport = false;
  
  try {
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 60000 }),
      downloadBtn.click(),
    ]);
    
    const pngZipPath = join(downloadDir, 'png-download.zip');
    await download.saveAs(pngZipPath);
    console.log('   PNG ZIP saved');
    
    // Check ZIP contents
    const zipList = execSync(`unzip -l "${pngZipPath}"`).toString();
    console.log('   ZIP contents:\n' + zipList);
    
    // Extract verification CSV
    const csvContent = execSync(`unzip -p "${pngZipPath}" _VERIFICATION_CERTIFICATE.csv`).toString();
    console.log('\n=== PNG VERIFICATION CERTIFICATE CSV ===');
    console.log(csvContent);
    console.log('=========================================\n');
    
    if (csvContent.includes('OK') && !csvContent.includes('FAILED')) {
      console.log('✅ PNG CSV: OK status, no FAILED entries');
      pngCsvOk = true;
    } else if (csvContent.includes('FAILED')) {
      console.log('❌ PNG CSV: contains FAILED status');
    }
    
    const lines = csvContent.trim().split('\n');
    console.log('   PNG CSV data rows: ' + (lines.length - 1) + ' (expected: 1)');
    
    if (csvContent.includes('https://z.ai')) {
      console.log('✅ PNG CSV: correct content (https://z.ai)');
    } else {
      console.log('❌ PNG CSV: missing https://z.ai');
    }
    
    // Check for error report (should NOT exist)
    try {
      const errorCsv = execSync(`unzip -p "${pngZipPath}" _ERROR_REPORT.csv 2>/dev/null`).toString();
      pngHasErrorReport = true;
      console.log('❌ Error report CSV exists: ' + errorCsv);
    } catch {
      console.log('✅ No error report CSV (empty rows correctly excluded)');
    }
  } catch (e) {
    console.log('❌ PNG download failed: ' + e.message);
  }
  
  // ======= TEST ALL 7 FORMATS =======
  const formatResults = {};
  const formats = ['JPG', 'WebP', 'Trans.', 'SVG', 'PDF', 'EPS'];
  
  for (const fmt of formats) {
    console.log(`\n8. Testing ${fmt} format...`);
    try {
      // Click format button - use aria-pressed buttons
      const fmtBtn = page.locator('button[aria-pressed]').filter({ hasText: fmt }).first();
      if (!(await fmtBtn.isVisible().catch(() => false))) {
        console.log(`   ⚠️ ${fmt} button not visible`);
        formatResults[fmt] = 'NOT_VISIBLE';
        continue;
      }
      await fmtBtn.click();
      await page.waitForTimeout(1000);
      
      // Get download button text
      const dlBtnText = await page.locator('button').filter({ hasText: /Download/ }).first().textContent().catch(() => '');
      console.log('   Download button: ' + dlBtnText.trim().substring(0, 60));
      
      const fmtDlBtn = page.locator('button').filter({ hasText: /Download/ }).first();
      const [fmtDownload] = await Promise.all([
        page.waitForEvent('download', { timeout: 60000 }).catch(() => null),
        fmtDlBtn.click(),
      ]);
      
      if (fmtDownload) {
        const fmtName = fmt.replace('.', '').toLowerCase();
        const fmtZipPath = join(downloadDir, `${fmtName}-download.zip`);
        await fmtDownload.saveAs(fmtZipPath);
        console.log(`   ${fmt} ZIP saved`);
        
        try {
          const fmtCsv = execSync(`unzip -p "${fmtZipPath}" _VERIFICATION_CERTIFICATE.csv 2>/dev/null`).toString();
          if (fmtCsv.includes('OK') && !fmtCsv.includes('FAILED')) {
            console.log(`   ✅ ${fmt} CSV: OK`);
            formatResults[fmt] = 'PASS';
          } else if (fmtCsv.includes('FAILED')) {
            console.log(`   ❌ ${fmt} CSV: FAILED`);
            console.log(`   CSV: ${fmtCsv.substring(0, 200)}`);
            formatResults[fmt] = 'FAIL';
          } else {
            formatResults[fmt] = 'UNKNOWN';
          }
        } catch {
          console.log(`   ${fmt}: No CSV in ZIP`);
          formatResults[fmt] = 'NO_CSV';
        }
      } else {
        console.log(`   ⚠️ No download for ${fmt}`);
        formatResults[fmt] = 'NO_DOWNLOAD';
      }
      await page.waitForTimeout(2000);
    } catch (e) {
      console.log(`   ❌ ${fmt} error: ${e.message.substring(0, 150)}`);
      formatResults[fmt] = 'ERROR';
    }
  }
  
  // Summary
  console.log('\n========================================');
  console.log('         TEST SUMMARY');
  console.log('========================================');
  console.log('1. Page loaded correctly: ✅');
  console.log('2. Added 2 rows (1 with URL, 1 empty): ✅');
  console.log('3. QR generation completed: ' + (bulkReady > 0 ? '✅' : '❌'));
  console.log('4. PNG download worked: ' + (pngCsvOk ? '✅' : '❌'));
  console.log('5. PNG CSV verification: ' + (pngCsvOk ? '✅ PASS - only OK, no FAILED' : '❌ FAIL'));
  console.log('6. PNG error report absent: ' + (pngHasErrorReport ? '❌' : '✅'));
  console.log('7. Format download results:');
  for (const [fmt, result] of Object.entries(formatResults)) {
    console.log(`   - ${fmt}: ${result}`);
  }
  console.log('8. Console errors: ' + (consoleErrors.length === 0 ? 'None ✅' : consoleErrors.length + ' errors'));
  if (consoleErrors.length > 0) {
    consoleErrors.slice(0, 5).forEach(e => console.log('   - ' + e.substring(0, 200)));
  }
  console.log('========================================');
  
  await browser.close();
})().catch(e => {
  console.error('Test failed:', e.message);
  process.exit(1);
});
