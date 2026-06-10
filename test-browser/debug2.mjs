import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });
  
  const page = await browser.newPage();
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  
  // Get all button texts
  const buttons = await page.locator('button').allTextContents();
  console.log('All buttons:');
  buttons.forEach((b, i) => console.log(`  ${i}: "${b}"`));
  
  // Try to click Website URL
  const btn = page.locator('button').filter({ hasText: 'Website URL' }).first();
  console.log('\nWebsite URL button found:', await btn.count());
  console.log('Button text:', await btn.textContent());
  console.log('Button visible:', await btn.isVisible());
  
  await btn.click();
  await page.waitForTimeout(3000);
  
  // Check what appeared
  const afterButtons = await page.locator('button').allTextContents();
  console.log('\nAfter click - first 20 buttons:');
  afterButtons.slice(0, 20).forEach((b, i) => console.log(`  ${i}: "${b}"`));
  
  await browser.close();
})().catch(e => console.error(e));
