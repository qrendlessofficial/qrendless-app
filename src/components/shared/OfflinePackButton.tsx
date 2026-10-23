'use client';

/**
 * OfflinePackButton - "Save all tools for offline" (File 38 STEP 3)
 *
 * One tap: walks /sitemap.xml (auto-generated from routes - new tools and
 * blog pages join automatically), fetches every shallow page once, and the
 * SAFE-SW-V3 service worker stores each page's HTML plus warms its JS/CSS
 * assets. After it finishes the saved toolkit works with zero internet.
 *
 * No extra caching code here on purpose: each fetch goes through the SW
 * network-first page handler, which is what saves the page. Static-file
 * fetches only - zero server code, zero middleware, zero billable calls.
 */

import { useState } from 'react';

const EXCLUDE_DEEP = ['/blog/', '/qr-generator/', '/qr-customize/',
                      '/barcode-generator/', '/barcode/'];
const MAX_PAGES = 250;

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
      setTotal(locs.length);
      let ok = 0;
      for (const p of locs) {
        try {
          const r = await fetch(p, {
            headers: { Accept: 'text/html' },
            cache: 'no-store',
          });
          if (r.ok) ok += 1;
        } catch {
          // keep going - one failed page never stops the pack
        }
        setDone((d) => d + 1);
        // Pace the walk: no burst of requests (gentle on servers and
        // mobile data), and the service worker stores each page reliably.
        await new Promise((r2) => setTimeout(r2, 350));
      }
      setState('done');
      alert('Saved ' + ok + ' of ' + locs.length +
            ' pages for offline use. Tools now work with zero internet.');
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
