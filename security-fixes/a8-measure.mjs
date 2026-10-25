/**
 * A8 measured pack gate (File 38) - run once, read-only against LIVE prod.
 * Simulates exactly what OfflinePackButton + warmPageAssets will do:
 *   sitemap -> filter/sort/cap like the button -> fetch each page HTML ->
 *   extract /_next/static assets with the EXACT sw.js warmPageAssets regex.
 * Reports: page count (vs 300 cap), unique asset count (vs 800 cap),
 * plus /images/ + /fonts/ references that the warmer does NOT cover.
 */
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
const EXCLUDE_DEEP = ['/blog/', '/qr-generator/', '/qr-customize/', '/barcode-generator/', '/barcode/'];
const MAX_PAGES = 250;
const WARM_RE = /\/(?:_next\/static\/[^"'\s\\<>]+?|images\/[^"'\s\\<>]+?|demo-images\/[^"'\s\\<>]+?|fonts\/[^"'\s\\<>]+?|js\/[^"'\s\\<>]+?)\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico|ttf)/g;
const IMG_RE = /(?:\/downloads\/|\/samples\/|\/blog\/)[^"'\s\\<>]+?\.(?:png|jpe?g|webp|svg|pdf|zip)/g;

function fetchT(url, ms) {
  return Promise.race([
    fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout ' + url)), ms)),
  ]);
}

async function pool(items, n, fn) {
  const q = items.slice();
  const errs = [];
  await Promise.all(Array.from({ length: n }, async () => {
    for (;;) {
      const it = q.shift();
      if (it === undefined) return;
      try { await fn(it); } catch (e) { errs.push(String(e).slice(0, 80)); }
    }
  }));
  return errs;
}

(async () => {
  const t0 = Date.now();
  const sx = await (await fetchT('https://qrendless.pro/sitemap.xml', 20000)).text();
  const locs = Array.from(sx.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)).map((m) => m[1].trim());
  console.log('sitemap locs total:', locs.length);

  const pages = locs
    .filter((u) => u.indexOf('https://qrendless.pro') === 0)
    .map((u) => new URL(u).pathname)
    .filter((p) => !EXCLUDE_DEEP.some((x) => p.indexOf(x) === 0 && p.length > x.length))
    .sort((a, b) => {
      const da = a.split('/').length, db = b.split('/').length;
      return da - db || a.localeCompare(b);
    })
    .slice(0, MAX_PAGES);
  console.log('pack pages (after filter+cap):', pages.length, 'vs cap 300 ->', pages.length <= 300 ? 'OK' : 'OVER');

  const uniq = new Map(); // asset -> count of pages needing it
  const imgRefs = new Set();
  const perPage = [];
  let htmlFail = 0;

  await pool(pages, 8, async (p) => {
    const r = await fetchT('https://qrendless.pro' + p, 25000);
    if (!r.ok) { htmlFail++; return; }
    const html = await r.text();
    const found = [...html.matchAll(WARM_RE)].map((m) => m[0]);
    perPage.push(found.length);
    found.forEach((a) => uniq.set(a, (uniq.get(a) || 0) + 1));
    [...html.matchAll(IMG_RE)].forEach((m) => imgRefs.add(m[0]));
  });

  perPage.sort((a, b) => a - b);
  const U = uniq.size;
  console.log('html fetch failures:', htmlFail);
  console.log('pages measured:', perPage.length);
  console.log('assets/page  min/med/p90/max:', perPage[0], perPage[Math.floor(perPage.length / 2)], perPage[Math.floor(perPage.length * 0.9)], perPage[perPage.length - 1]);
  console.log('UNIQUE /_next/static assets warmed by pack U =', U, 'vs cap 800 ->', U <= 800 ? 'OK (FIFO never trims)' : 'OVER -> must raise STATIC_LIMIT to ' + Math.ceil(U * 1.2));
  const byExt = {};
  for (const a of uniq.keys()) {
    const e = a.split('.').pop().split('?')[0];
    byExt[e] = (byExt[e] || 0) + 1;
  }
  console.log('unique assets by ext:', JSON.stringify(byExt));
  console.log('non-warmed /images|/fonts refs (cacheFirst only, on-visit):', imgRefs.size);
  if (imgRefs.size) console.log('  sample:', [...imgRefs].slice(0, 10));

  // first-10 / last-10 pack pages: verify every asset they need is inside U (trivially)
  // the real FIFO risk is only U > cap; report shared-chunk distribution instead
  const shared = [...uniq.entries()].filter(([, c]) => c > perPage.length * 0.5);
  console.log('assets needed by >50% of pages (shared core):', shared.length);

  console.log('elapsed s:', ((Date.now() - t0) / 1000).toFixed(1));
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
