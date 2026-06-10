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
  const urlButtons = buttons.filter(b => b.includes('URL') || b.includes('Website'));
  console.log('URL-related buttons:', JSON.stringify(urlButtons));
  console.log('First 10 buttons:', JSON.stringify(buttons.slice(0, 15)));
  
  await browser.close();
})().catch(e => console.error(e));
