import { chromium } from 'playwright';
const page = await (await chromium.launch({ args: ['--no-sandbox'] })).newPage({ acceptDownloads: true });
const fails = [];
page.on('requestfailed', (r) => fails.push(`${r.method()} ${r.url().slice(0,160)} :: ${r.failure()?.errorText}`));
page.on('console', (m) => { if (m.type() === 'error') fails.push(`console.error: ${m.text().slice(0,200)}`); });
await page.goto('http://localhost:3000/pdf-bookmarks/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
console.log(fails.join('\n') || 'NO FAILURES');
process.exit(0);
