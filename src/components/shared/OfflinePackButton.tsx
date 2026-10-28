'use client';

/**
 * OfflinePackButton v3 - "Save all tools for offline" (File 38 STEP 3)
 *
 * ONE tap saves the WHOLE site, tiered so essentials always land first:
 *   Tier 0  shallow pages     (hubs + all 70+ tool pages)      ~20 MB
 *   Tier 1  blog posts        (every /blog/[slug])             ~5 MB
 *   Tier 2  barcode-generator types (104)                     ~14 MB
 *   Tier 3  barcode types     (104)                            ~28 MB
 *   Tier 4  bulk-qr categories (38)                            ~15 MB
 *   Tier 5  qr-customize categories (38)                       ~15 MB
 *   Tier 6  qr-generator type pages (1282)                   ~525 MB (!)
 *
 * Tier 6 is gated by device quota (navigator.storage.estimate): each of
 * those 1282 pages pre-renders the full app shell (~410 KB), so they need
 * ~550 MB extra. If the device cannot hold it they are skipped HONESTLY -
 * all 70+ tools still work offline because they share the same generator
 * chunks. (Slimming that shell payload is the documented next step.)
 *
 * Silent-fail guards (full engineering review):
 *   - SW control check: if the service worker is not controlling this tab
 *     yet, fetches would bypass it and NOTHING would be saved. We wait
 *     for readiness and fail loudly instead of silently.
 *   - Verified report: after packing we count what is ACTUALLY in Cache
 *     Storage (caches API) + report device usage - never trust fetch 200s.
 *   - Idempotent/resumable: re-running only fetches what is missing
 *     (cache-first answers from the cache cost zero network).
 *   - Quota-death mid-pack degrades gracefully: essentials were saved
 *     first (tier order), and the report shows the real saved count.
 *
 * Burst-safe: 3 gentle workers with pacing gaps; static files only -
 * zero server code, zero middleware, zero billable calls.
 *
 * V4 (DEPLOY-PROOF PACK - root-cause fix): fetches now carry the
 * X-QRE-Pack: 1 header, so the service worker stores everything in
 * BUILD-INDEPENDENT caches (qre-pack-pages / qre-pack-static) that no
 * deploy can touch. V3 stored the pack under the current buildId and
 * the SW's build-rotation purge deleted the whole pack on EVERY deploy
 * (buildId changes each build) - users' offline packs silently died.
 * Source maps (.map) are skipped - dev-tools-only, never needed
 * offline. After a successful run the button sends QRE_PACK_CLEANUP so
 * the SW trims dead old-build chunks and resets transient runtime
 * caches. Guarded: an offline re-run fetches no manifest and can never
 * wipe the existing pack.
 */

import { useState } from 'react';

const MAX_PAGES = 2000;          // safety valve; sitemap is 1769 today
const PAGE_WORKERS = 3;
const PAGE_GAP_MS = 150;
const ASSET_WORKERS = 3;
const ASSET_GAP_MS = 120;
const TIER6_MIN_QUOTA = 900 * 1024 * 1024; // tier 6 needs ~550 MB extra

/** Lower = saved earlier. Essentials first, giant QR-type pages last. */
function tier(p: string): number {
  const depth = p.split('/').filter(Boolean).length;
  if (depth <= 1) return 0;
  if (p.indexOf('/blog/') === 0) return 1;
  if (p.indexOf('/barcode-generator/') === 0) return 2;
  if (p.indexOf('/barcode/') === 0) return 3;
  if (p.indexOf('/bulk-qr/') === 0) return 4;
  if (p.indexOf('/qr-customize/') === 0) return 5;
  return 6;
}

type PackState = 'idle' | 'saving' | 'done';

export default function OfflinePackButton() {
  const [state, setState] = useState<PackState>('idle');
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  async function saveAll() {
    const conn = (navigator as unknown as {
      connection?: { saveData?: boolean };
    }).connection;
    if (conn && conn.saveData) {
      alert('Data Saver is on. Connect to Wi-Fi to save tools offline.');
      return;
    }

    // ── SILENT-FAIL GUARD: the pack only works when the service worker
    // controls this tab (it is the component that stores pages/files).
    // If we are not controlled yet (very first visit, SW still installing),
    // wait briefly; if it never happens, fail LOUDLY, not silently.
    if (!('serviceWorker' in navigator)) {
      alert('This browser cannot save offline copies.');
      return;
    }
    setState('saving');
    setDone(0);
    try {
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (!reg || !reg.active) {
        setState('idle');
        alert('The offline engine is still starting. Open the site once ' +
              'more, then tap Save again.');
        return;
      }
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) => {
          const to = setTimeout(resolve, 4000);
          navigator.serviceWorker.addEventListener('controllerchange',
            () => { clearTimeout(to); resolve(); }, { once: true });
        });
      }
      if (!navigator.serviceWorker.controller) {
        setState('idle');
        alert('Please browse the site for a moment, then tap Save again. ' +
              'The offline engine needs one reload to take control.');
        return;
      }

      // Keep our storage (installed PWAs are exempt from Safari's
      // 7-day eviction).
      if (navigator.storage && navigator.storage.persist) {
        await navigator.storage.persist();
      }

      // ── PAGE LIST: build-output manifest is the PRIMARY source.
      // The SEO sitemap only lists a subset of routes - real pages like
      // /pdf, /qr-scanner, /qr-decoder, /barcode-scanner, /bulk-barcode,
      // /gs1-digital-link, /chrome-extension ... were never in it, so the
      // old sitemap-driven pack never saved them and their menu links
      // showed "You are offline" offline. The manifest (generated at
      // build from the actual static export) lists EVERY page.
      let locs: string[] = [];
      let assets: string[] = [];
      let manifestOk = false;
      try {
        const mres = await fetch('/asset-manifest.json', { cache: 'no-store' });
        if (mres.ok) {
          const m = await mres.json();
          if (m && Array.isArray(m.files)) {
            // Source maps are dev-tools-only - never pack them offline.
            assets = (m.files as string[]).filter((f) => !f.endsWith('.map'));
          }
          if (m && Array.isArray(m.pages) && m.pages.length) locs = m.pages;
          manifestOk = assets.length > 0;
        }
      } catch { /* older deploy - sitemap fallback below still works */ }

      // Fallback (older deploys without the manifest): sitemap walk.
      if (!locs.length) {
        try {
          const res = await fetch('/sitemap.xml', { cache: 'no-store' });
          const xml = await res.text();
          const doc = new DOMParser().parseFromString(xml, 'application/xml');
          locs = Array.from(doc.getElementsByTagName('loc'))
            .map((n) => (n.textContent || '').trim())
            .filter((u) => u.indexOf('https://qrendless.pro') === 0)
            .map((u) => new URL(u).pathname)
            .map((p) => (p.endsWith('/') ? p : p + '/'));
        } catch { /* keep whatever we have */ }
      }
      locs = locs
        .sort((a, b) => {
          const ta = tier(a), tb = tier(b);
          return ta - tb || a.localeCompare(b);
        })
        .slice(0, MAX_PAGES);

      // Tier-6 quota gate: 1282 app-shell pages ≈ 525 MB. Only attempt
      // when the device actually has room. Skipped = honest, reported.
      let quota = 0;
      try {
        const est = await navigator.storage?.estimate?.();
        quota = est?.quota ?? 0;
      } catch { /* estimate unsupported - treated as unknown */ }
      const skipTier6 = quota > 0 && quota < TIER6_MIN_QUOTA;
      const pages = skipTier6 ? locs.filter((p) => tier(p) < 6) : locs;

      setTotal(pages.length + assets.length);
      let worked = 0;
      const bump = () => setDone(++worked);

      // ── Phase 1: pages, 3 gentle workers, tier order ──
      let pidx = 0;
      const pageGap = () => new Promise((r2) => setTimeout(r2, PAGE_GAP_MS));
      async function pageWorker() {
        while (pidx < pages.length) {
          const p = pages[pidx++];
          try {
            const r = await fetch(p, {
              // X-QRE-Pack routes the SW's storage into the
              // build-independent pack caches (survive every deploy).
              headers: { Accept: 'text/html', 'X-QRE-Pack': '1' },
              cache: 'no-store',
            });
            if (!r.ok) { /* counted by the verified report below */ }
          } catch { /* keep going - report shows the real count */ }
          bump();
          await pageGap();
        }
      }
      await Promise.all(
        Array.from({ length: PAGE_WORKERS }, () => pageWorker())
      );

      // ── Phase 2: every build asset (lazy libs incl.), 3 workers ──
      const gap = () => new Promise((r2) => setTimeout(r2, ASSET_GAP_MS));
      let aidx = 0;
      async function assetWorker() {
        while (aidx < assets.length) {
          const i = aidx++;
          try {
            await fetch(new Request(assets[i], {
              cache: 'no-store',
              headers: { 'X-QRE-Pack': '1' },
            }));
          } catch { /* keep going */ }
          bump();
          await gap();
        }
      }
      if (assets.length) {
        await Promise.all(
          Array.from({ length: ASSET_WORKERS }, () => assetWorker())
        );
      }

      // ── Phase 3: finalize the DEPLOY-PROOF pack ──
      // Hand the SW the current build's asset list: it trims dead
      // old-build chunks from the pack and resets the transient runtime
      // caches. Guarded: only when the manifest was fetched ONLINE -
      // an offline re-run must never wipe the existing pack.
      if (manifestOk && reg.active) {
        try {
          reg.active.postMessage({ type: 'QRE_PACK_CLEANUP', keep: assets });
        } catch { /* non-fatal - the pack is still valid */ }
      }

      // ── VERIFIED REPORT: count what is ACTUALLY in Cache Storage.
      // Never trust fetch 200s - the cache is the ground truth.
      let pagesSaved = 0, flightsSaved = 0, assetsSaved = 0;
      try {
        const keys = await caches.keys();
        for (const k of keys) {
          const isPagesCache =
            k.indexOf('qre-pages-') === 0 || k === 'qre-pack-pages';
          const isStaticCache =
            k.indexOf('qre-static-') === 0 || k === 'qre-pack-static';
          if (isPagesCache) {
            const entries = await (await caches.open(k)).keys();
            for (const e of entries) {
              if (e.url.endsWith('/index.txt')) flightsSaved += 1;
              else pagesSaved += 1;
            }
          } else if (isStaticCache) {
            assetsSaved += (await (await caches.open(k)).keys()).length;
          }
        }
      } catch { /* report just skips verification */ }
      let usage = '';
      try {
        const e = await navigator.storage?.estimate?.();
        if (e && e.usage) {
          usage = ' Using ' + Math.round(e.usage / 1048576) +
                  ' MB on this device.';
        }
      } catch { /* optional */ }

      setState('done');
      alert(
        'Offline pack verified: ' + pagesSaved + ' pages + ' +
        flightsSaved + ' page data files + ' + assetsSaved +
        ' tool files saved for offline use.' + usage +
        (skipTier6
          ? '\n\nQR type pages were skipped (525 MB is too much for this ' +
            'device) - every tool still works offline.'
          : '') +
        '\n\nThis pack now survives site updates. Re-run while online ' +
        'to refresh it to the newest version.'
      );
    } catch {
      setState('idle');
      alert('Could not save offline pack. Please try again online.');
    }
  }

  if (state === 'saving') {
    return (
      <button type="button" disabled
        className="text-xs font-semibold text-muted-foreground">
        Saving for offline... {done}/{total || '?'}
      </button>
    );
  }
  return (
    <button type="button" onClick={saveAll}
      className="text-xs font-semibold text-primary hover:underline">
      {state === 'done'
        ? 'Saved - save again / update offline copy'
        : 'Save all tools for offline'}
    </button>
  );
}
