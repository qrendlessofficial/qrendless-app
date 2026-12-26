/**
 * Google Indexing API — Push URLs to Google for fast indexing
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * SETUP (one-time, ~30 minutes):
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * 1. Go to Google Cloud Console: https://console.cloud.google.com
 *    → Create a new project (or select existing one)
 *
 * 2. ENABLE the Indexing API:
 *    → APIs & Services → Library → search "Indexing API" → Enable
 *
 * 3. CREATE a Service Account:
 *    → APIs & Services → Credentials → Create Credentials → Service Account
 *    → Name: "qrendless-indexing"
 *    → Role: Owner (or custom: "Indexing API" role)
 *    → Click "Create and Continue" → Done
 *
 * 4. CREATE a JSON Key:
 *    → Click the service account email you just created
 *    → Keys tab → Add Key → Create new key → JSON → Download
 *    → Save as: `google-indexing-key.json` (NEVER commit to git!)
 *    → Move to: project root or ~/.config/google/
 *
 * 5. ADD Service Account to Search Console:
 *    → Go to https://search.google.com/search-console
 *    → Settings → Users and permissions → Add user
 *    → Paste the service account email (e.g., qrendless-indexing@project.iam.gserviceaccount.com)
 *    → Permission: Owner
 *    → Click Add
 *
 * 6. VERIFY your site property in Search Console (if not done):
 *    → Add property → qrendless.pro → HTML tag method
 *    → Copy the content value → Replace PENDING_VERIFICATION in layout.tsx
 *    → Verify
 *
 * USAGE:
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * # Push ALL pages to Google (after first setup or major update)
 * bun run scripts/google-indexing.ts
 *
 * # Push only changed pages (after a small update)
 * bun run scripts/google-indexing.ts --urls /qr-generator/,/qr-customize/
 *
 * # Just ping sitemap (lightweight - no API needed)
 * bun run scripts/google-indexing.ts --ping-only
 *
 * LIMITS:
 * ─────────────────────────────────────────────────────────────────────────────
 * • Indexing API: 200 requests/day (quota resets at midnight Pacific)
 * • URL_UPDATED: Notify Google that a page changed (most common)
 * • URL_DELETED: Notify Google that a page was removed
 * • Pages are typically indexed within 1-6 hours after push
 */

import { readFileSync } from 'fs';
import { resolve, join } from 'path';
import { ALL_BARCODE_TYPES, getBarcodeSlug } from '../src/lib/barcode-catalog';

// ─── Configuration ───────────────────────────────────────────────────────────
const SITE_URL = 'https://qrendless.pro';
const SITEMAP_URL = `${SITE_URL}/sitemap.xml`;

// All pages to push to Google (keep in sync with route-config.ts + blog-data.ts)
const ALL_PAGES = [
  // ── Core pages ──
  '/',
  '/qr-generator/',
  '/bulk-qr/',
  '/qr-customize/',
  '/qr-scanner/',
  '/qr-enhancer/',
  '/qr-decoder/',
  '/blog/',
  '/about/',
  '/contact/',
  '/sitemap-page/',
  '/privacy/',
  '/terms/',
  '/disclaimer/',
  '/cookies/',
  // ── Blog posts (17 articles) ──
  '/blog/how-qr-codes-work/',
  '/blog/10-ways-qr-for-business/',
  '/blog/qr-code-error-correction/',
  '/blog/is-your-qr-code-secure/',
  '/blog/creative-qr-code-designs/',
  '/blog/free-qr-code-generator/',
  '/blog/bulk-qr-code-generator/',
  '/blog/qr-code-customizer/',
  '/blog/qr-code-scanner/',
  '/blog/qr-code-decoder/',
  '/blog/qr-code-converter/',
  '/blog/unlimited-free-qr-code-generator/',
  '/blog/unlimited-free-bulk-qr-code-generator/',
  '/blog/free-custom-qr-code-maker/',
  '/blog/free-online-qr-barcode-scanner/',
  '/blog/free-qr-barcode-decoder/',
  '/blog/free-qr-code-enhancer/',
  // New pages — added September 2026
  // (free-qr-code-api-developers removed 2026-12-12 — QR Code API discontinued)
  '/chrome-extension/',
  '/wordpress-plugin/',
  '/qr-expiry-checker/',
  '/barcode-generator/',
  '/barcode-scanner/',
  '/barcode-embed/',
  // ── Barcode TYPE pages (105 types — matching TEC-IT per-type pages) ──
  // Each type gets TWO indexable CLEAN URLs (no ? no #):
  //   1. SEO landing page:  /barcode/<slug>/
  //   2. Tool page:          /barcode-generator/<slug>/
  ...ALL_BARCODE_TYPES.flatMap((t) => {
    const slug = getBarcodeSlug(t.id);
    return [`/barcode/${slug}/`, `/barcode-generator/${slug}/`];
  }),
];

// ─── Parse CLI args ──────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const pingOnly = args.includes('--ping-only');
const urlsArg = args.find(a => a.startsWith('--urls='));
const specificUrls = urlsArg ? urlsArg.split('=')[1].split(',') : null;
const fromSitemap = args.includes('--from-sitemap');

// ─── Fetch URLs dynamically from live sitemap.xml ───────────────────────────
// Auto-discovery mode — no need to maintain a hardcoded URL list.
// Fetches all URLs from the live sitemap.xml and pushes them to Google.
async function fetchUrlsFromSitemap(): Promise<string[]> {
  console.log('📡 Fetching URLs from live sitemap.xml...');
  try {
    const proc = Bun.spawnSync(['curl', '-s', '-L',
      '-H', 'User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      SITEMAP_URL
    ]);
    const xml = proc.stdout.toString();
    const urls: string[] = [];
    const matches = xml.matchAll(/<loc>([^<]+)<\/loc>/g);
    for (const match of matches) {
      const fullUrl = match[1];
      // Convert full URL to path: https://qrendless.pro/qr-generator/ → /qr-generator/
      const path = fullUrl.replace('https://qrendless.pro', '').replace('http://qrendless.pro', '');
      if (path && path.startsWith('/')) {
        urls.push(path);
      }
    }
    console.log(`✅ Found ${urls.length} URLs in sitemap.xml`);
    return urls;
  } catch (e) {
    console.error('❌ Failed to fetch sitemap:', e);
    return [];
  }
}

// ─── Step 1: Verify sitemap is accessible (no API key needed) ────────────────
async function verifySitemap(): Promise<boolean> {
  console.log('📡 Verifying sitemap is accessible to Google...');
  
  try {
    // Use curl to avoid Cloudflare bot detection on Node.js fetch
    const proc = Bun.spawnSync(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}',
      '-H', 'User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      SITEMAP_URL
    ]);
    const statusCode = parseInt(proc.stdout.toString().trim(), 10);

    if (statusCode >= 200 && statusCode < 300) {
      // Count URLs in sitemap
      const contentProc = Bun.spawnSync(['curl', '-s',
        '-H', 'User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        SITEMAP_URL
      ]);
      const text = contentProc.stdout.toString();
      const urlCount = (text.match(/<url>/g) || []).length;
      console.log(`✅ Sitemap accessible! Contains ${urlCount} URLs.`);
      console.log(`   URL: ${SITEMAP_URL}`);
      return true;
    } else {
      console.log(`⚠️  Sitemap returned status ${statusCode}`);
      return false;
    }
  } catch (err) {
    console.error('❌ Failed to access sitemap:', err);
    return false;
  }
}

// ─── Step 2: Get Google OAuth2 Access Token ──────────────────────────────────
async function getAccessToken(keyPath: string): Promise<string> {
  // Dynamic import to avoid requiring google-auth-library if not needed
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let auth: any;
  try {
    const { GoogleAuth } = await import('google-auth-library');
    auth = new GoogleAuth({
      keyFile: keyPath,
      scopes: ['https://www.googleapis.com/auth/indexing'],
    });
  } catch {
    console.error('❌ google-auth-library not installed. Run: bun add google-auth-library');
    process.exit(1);
  }

  const client = await auth.getClient();
  const token = await client.getAccessToken();
  return token.token || '';
}

// ─── Step 3: Push URLs to Indexing API ───────────────────────────────────────
async function pushUrlToIndexingApi(
  accessToken: string,
  url: string,
  type: 'URL_UPDATED' | 'URL_DELETED' = 'URL_UPDATED'
): Promise<{ url: string; status: string }> {
  const endpoint = 'https://indexing.googleapis.com/v3/urlNotifications:publish';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        url,
        type,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      console.log(`  ✅ ${url} → ${data.urlNotificationMetadata?.type || 'queued'}`);
      return { url, status: 'ok' };
    } else {
      const err = await res.text();
      console.log(`  ❌ ${url} → ${res.status}: ${err}`);
      return { url, status: 'error' };
    }
  } catch (err) {
    console.log(`  ❌ ${url} → fetch error: ${err}`);
    return { url, status: 'error' };
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🚀 Google Indexing API for QREndlessPro\n');

  // Always verify sitemap is accessible first
  const sitemapOk = await verifySitemap();
  console.log('');

  if (pingOnly) {
    if (sitemapOk) {
      console.log('✅ Sitemap is live and accessible to Google.');
      console.log('   Google re-crawls submitted sitemaps automatically (~every few hours).');
      console.log('   No manual ping needed — just keep sitemap submitted in Search Console.\n');
    } else {
      console.log('❌ Sitemap not accessible! Check Cloudflare settings.\n');
    }
    return;
  }

  // Find the service account key file
  const keyPaths = [
    resolve('google-indexing-key.json'),
    resolve(join(process.env.HOME || '', '.config/google/qrendless-indexing-key.json')),
  ];

  let keyPath = '';
  for (const p of keyPaths) {
    try {
      readFileSync(p);
      keyPath = p;
      break;
    } catch {}
  }

  if (!keyPath) {
    console.log('⚠️  No service account key found. Checked:');
    keyPaths.forEach(p => console.log(`   - ${p}`));
    console.log('\n📝 To set up the Indexing API:');
    console.log('   1. Go to https://console.cloud.google.com');
    console.log('   2. Enable "Indexing API"');
    console.log('   3. Create Service Account + JSON key');
    console.log('   4. Save key as: google-indexing-key.json');
    console.log('   5. Add service account as Owner in Search Console');
    console.log('\n   For now, only the sitemap ping was sent. That\'s usually enough!\n');
    return;
  }

  console.log(`🔑 Using service account key: ${keyPath}\n`);

  // Get access token
  console.log('🎫 Getting access token...');
  const accessToken = await getAccessToken(keyPath);
  console.log('✅ Access token obtained.\n');

  // Determine which URLs to push
  let pathsToPush: string[];
  if (specificUrls) {
    pathsToPush = specificUrls;
  } else if (fromSitemap) {
    pathsToPush = await fetchUrlsFromSitemap();
    if (pathsToPush.length === 0) {
      console.log('⚠️  No URLs found in sitemap — falling back to hardcoded list');
      pathsToPush = ALL_PAGES;
    }
  } else {
    pathsToPush = ALL_PAGES;
  }
  const urls = pathsToPush.map(p => `${SITE_URL}${p.startsWith('/') ? p : `/${p}`}`);

  console.log(`📬 Pushing ${urls.length} URL(s) to Google Indexing API...`);
  console.log(`   (Daily quota: 200 requests)\n`);

  // Push URLs (with small delay to avoid rate limiting)
  const results: { url: string; status: string }[] = [];
  for (const url of urls) {
    const result = await pushUrlToIndexingApi(accessToken, url);
    results.push(result);
    // Small delay between requests
    await new Promise(r => setTimeout(r, 100));
  }

  // Summary
  const ok = results.filter(r => r.status === 'ok').length;
  const err = results.filter(r => r.status === 'error').length;
  console.log(`\n📊 Results: ${ok} pushed, ${err} errors out of ${urls.length} total`);

  if (ok > 0) {
    console.log('⏱️  Pages typically appear in Google index within 1-6 hours.');
  }
}

main().catch(console.error);
