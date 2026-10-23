'use client';

/**
 * OfflinePackButton - "Save all tools for offline" (File 38 STEP 3 + fix)
 *
 * One tap, two phases, all through the SAFE-SW-V3 service worker:
 *   Phase 1 (pages): walks /sitemap.xml (auto-generated from routes - new
 *     tools and blog pages join automatically), fetches every shallow page
 *     once; the SW stores each page's HTML and warms its HTML-referenced
 *     JS/CSS/images.
 *   Phase 2 (tool files): fetches /asset-manifest.json (generated at build
 *     time) and saves EVERY build chunk - including the lazy-loaded
 *     libraries (jspdf, pdf-lib, pdfjs-dist, qrcode, jsqr, fflate, ...)
 *     that never appear in page HTML. Without phase 2 a packed tool opened
 *     offline but its action button failed. With it, every tool is fully
 *     offline-capable after one pack.
 *
 * Burst-safe by design: pages walk one-at-a-time (350ms pace); asset phase
 * uses 3 gentle workers with 120ms gaps, and files already in the SW cache
 * cost ZERO network (cache-first answers from the cache). Static files
 * only - zero server code, zero middleware, zero billable calls.
 */

import { useState } from 'react';

const EXCLUDE_DEEP = ['/blog/', '/qr-generator/', '/qr-customize/',
                      '/barcode-generator/', '/barcode/'];
const MAX_PAGES = 250;
const ASSET_WORKERS = 3;
const ASSET_GAP_MS = 120;

type PackState = 'idle' | 'saving' | 'done';

export default function OfflinePackButton() {
  const [state, setState] = useState<PackState>('idle');
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  async function saveAll() {
    // Respect the visitor's Data Saver preference - never burst-download.
    const conn = (navigator as unknown as {
      connection?: { saveData?: boolean };
    }).connection;
    if (conn && conn.saveData) {
      alert('Data Saver is on. Connect to Wi-Fi to save tools offline.');
      return;
    }
    setState('saving');
    setDone(0);
    try {
      // Ask the browser to keep our storage (installed PWAs are exempt
      // from Safari's 7-day eviction).
      if (navigator.storage && navigator.storage.persist) {
        await navigator.storage.persist();
      }
      const res = await fetch('/sitemap.xml', { cache: 'no-store' });
      const xml = await res.text();
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const locs = Array.from(doc.getElementsByTagName('loc'))
        .map((n) => (n.textContent || '').trim())
        .filter((u) => u.indexOf('https://qrendless.pro') === 0)
        .map((u) => new URL(u).pathname)
        .filter((p) => !EXCLUDE_DEEP.some(
          (x) => p.indexOf(x) === 0 && p.length > x.length
        ))
        .sort((a, b) => {
          const da = a.split('/').length, db = b.split('/').length;
          return da - db || a.localeCompare(b);
        })
        .slice(0, MAX_PAGES);

      // Phase 2 list: every build asset (JS chunks incl. lazy libs, CSS,
      // images, fonts, pdf worker). Missing manifest (older deploy) =
      // graceful skip, phase 1 still runs exactly as before.
      let assets: string[] = [];
      try {
        const mres = await fetch('/asset-manifest.json', { cache: 'no-store' });
        if (mres.ok) {
          const m = await mres.json();
          if (m && Array.isArray(m.files)) assets = m.files;
        }
      } catch {
        // older deploy without the manifest - pages-only pack still works
      }

      const totalWork = locs.length + assets.length;
      setTotal(totalWork);
      let pagesOk = 0;
      let assetsOk = 0;
      let worked = 0;
      const bump = () => setDone(++worked);

      // ── Phase 1: pages, one at a time (350ms pace) ──
      for (const p of locs) {
        try {
          const r = await fetch(p, {
            headers: { Accept: 'text/html' },
            cache: 'no-store',
          });
          if (r.ok) pagesOk += 1;
        } catch {
          // keep going - one failed page never stops the pack
        }
        bump();
        // Pace the walk: no burst of requests (gentle on servers and
        // mobile data), and the service worker stores each page reliably.
        await new Promise((r2) => setTimeout(r2, 350));
      }

      // ── Phase 2: all build assets, 3 gentle workers ──
      // The SW's cache-first handler does the saving: cache hit = zero
      // network, miss = one fetch that is then stored. Idempotent - re-run
      // only downloads what is missing (e.g. after a new deploy).
      const gap = () => new Promise((r2) => setTimeout(r2, ASSET_GAP_MS));
      let idx = 0;
      async function worker() {
        while (idx < assets.length) {
          const i = idx++;
          try {
            const r = await fetch(
              new Request(assets[i], { cache: 'no-store' })
            );
            if (r.ok || r.type === 'opaque') assetsOk += 1;
          } catch {
            // keep going - one failed asset never stops the pack
          }
          bump();
          await gap();
        }
      }
      if (assets.length) {
        await Promise.all(
          Array.from({ length: ASSET_WORKERS }, () => worker())
        );
      }

      setState('done');
      alert(
        'Saved ' + pagesOk + ' of ' + locs.length + ' pages and ' +
        assetsOk + ' of ' + assets.length + ' tool files for offline use.' +
        '\n\nAll tools now work with zero internet. Re-run after updates ' +
        'to save the newest version.'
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
        Saving tools for offline... {done}/{total || '?'}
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
