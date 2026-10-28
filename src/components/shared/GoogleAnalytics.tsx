'use client';

/**
 * GoogleAnalytics — GA4 Script Loader (Loads Immediately, Consent-Aware)
 * ─────────────────────────────────────────────────────────────────────────────
 * PERMANENT FIX: Loads gtag.js IMMEDIATELY on every page load.
 * Consent mode (denied/granted) controls whether data is sent, NOT whether
 * the script loads. This is Google's recommended approach.
 *
 * Before: GA4 waited for geo-detection (async fetch to /cdn-cgi/trace)
 *         → 100-500ms delay → many visitors left before GA4 loaded
 *         → GA4 showed only 30-40 visitors (missed 99% of traffic)
 *
 * After: gtag.js loads immediately → consent mode "denied" (set in layout.tsx)
 *        prevents data from being sent until consent is granted.
 *        For non-EU visitors, consent is auto-granted after geo-detection (~200ms).
 *        For EU visitors, consent is granted after user clicks "Accept".
 *
 * This is safe because:
 *   - With consent mode "denied", GA4 does NOT set cookies or send data
 *   - GA4 only QUEUES events (sent later when consent is granted)
 *   - No privacy violation — data is not collected without consent
 *
 * Flow:
 *   1. Load gtag.js immediately (in HTML, afterInteractive)
 *   2. layout.tsx sets consent to "denied" (before gtag.js loads)
 *   3. gtag.js loads → initializes GA4 → consent still "denied" → no data sent
 *   4. The inline consent-default script in layout.tsx <head> auto-grants
 *      consent for non-GDPR countries (geo cookie) and honors legacy stored
 *      choices — this is Consent Mode v2 and is INDEPENDENT of any UI.
 *   5. When consent is granted → gtag('consent', 'update', {analytics_storage: 'granted'})
 *   6. Queued events are sent → GA4 starts counting
 */

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

// ─── GA4 Measurement ID ──────────────────────────────────────────────────────
// Priority: NEXT_PUBLIC_GA_MEASUREMENT_ID env var → hardcoded fallback
// The ID is public (visible in page source via gtag.js URL), so a fallback
// is safe. This ensures GA works on Cloudflare Pages without env var setup.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-QS7J65TD6G';

// ─── Constants ───────────────────────────────────────────────────────────────
const SPA_NAV_DEBOUNCE_MS = 100; // Debounce for rapid SPA navigations
// Max time to wait for the geo decision (layout.tsx consent script settles it
// synchronously when the qrendless-country cookie exists, or asynchronously
// via /cdn-cgi/trace when the edge middleware was cache-bypassed). /cdn-cgi/
// trace is a same-origin edge endpoint — typically resolves in <100ms. The
// timeout is a safety net so the page_view ALWAYS fires (worst case it goes
// out as consent-denied, exactly the pre-fix behavior — never worse).
const GEO_SETTLE_TIMEOUT_MS = 1500;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Resolves once the visitor's geo consent decision is final.
 *
 * layout.tsx's inline consent script sets `window.__qreGeoSettled = true`
 * and dispatches 'qre-geo-settled' when the country is known (immediately
 * for cookie-hits, after the /cdn-cgi/trace fallback otherwise). Waiting for
 * it before the FIRST page_view guarantees non-EU visitors' hits go out with
 * consent=granted (gcs=G11x) instead of denied (gcs=G100) — the fix for the
 * GA4 data-loss bug where cached HTML bypassed the edge geo-cookie setter.
 *
 * Never rejects; always resolves (timeout safety net).
 */
function whenGeoSettled(timeoutMs = GEO_SETTLE_TIMEOUT_MS): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const w = window as unknown as { __qreGeoSettled?: boolean };
  if (w.__qreGeoSettled === true) return Promise.resolve();
  return new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener('qre-geo-settled', finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    window.addEventListener('qre-geo-settled', () => {
      clearTimeout(timer);
      finish();
    }, { once: true });
  });
}

// ─── Component ───────────────────────────────────────────────────────────────

export function GoogleAnalytics() {
  const [gaLoaded, setGaLoaded] = useState(false);
  const pathname = usePathname();

  // Ref to track the last pathname we sent a page_view for (prevents duplicates)
  const lastTrackedPath = useRef<string>(null);
  // Ref for debounce timer
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(null);

  // ── Track SPA page views on route change (debounced + rAF + geo-settle) ────
  // Big-site pattern: debounce rapid navigations, then wait for the geo
  // consent decision to settle (fast, see whenGeoSettled), then use
  // requestAnimationFrame to ensure document.title is updated by React BEFORE
  // we read it. The geo wait only delays the FIRST hit on cookie-less first
  // visits (usually <100ms) — it is what makes the hit count as granted.
  useEffect(() => {
    if (!gaLoaded) return;

    // Skip if this pathname was already tracked (prevents double-fire)
    if (lastTrackedPath.current === pathname) return;

    // Clear any pending debounce timer (rapid navigation protection)
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    let cancelled = false;

    // Debounce: wait SPA_NAV_DEBOUNCE_MS after the LAST navigation
    debounceTimer.current = setTimeout(() => {
      whenGeoSettled().then(() => {
        if (cancelled) return;
        // requestAnimationFrame: ensures React has updated document.title
        // before we read it. This is the fix for the page_title race condition.
        requestAnimationFrame(() => {
          if (cancelled) return;
          trackPageView();
          lastTrackedPath.current = pathname;
        });
      });
    }, SPA_NAV_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [pathname, gaLoaded]);

  // ── Consent updates are handled by the inline consent-default script in
  // layout.tsx <head> (geo-based grant + legacy stored choice, Consent Mode
  // v2). This component no longer needs to push consent updates — the custom
  // consent UI was removed; a certified CMP will own this later.

  // ── Dev debug log (CSP-safe: useEffect instead of inline <script>) ────────
  useEffect(() => {
    if (gaLoaded && process.env.NODE_ENV === 'development') {
      console.log('[GA4] Active — PWA events will flow to Google Analytics');
    }
  }, [gaLoaded]);

  // ── Don't render anything if no GA ID configured ──────────────────────────
  if (!GA_MEASUREMENT_ID) return null;

  // PERMANENT FIX: Load gtag.js IMMEDIATELY (no consent gating).
  // Consent mode "denied" (set in layout.tsx <head>) prevents data from being sent
  // until consent is granted. This is Google's recommended approach.
  // Before: gtag.js only loaded after consent → missed 99% of visitors.
  // After: gtag.js loads immediately → consent mode controls data sending.

  return (
    <>
      {/* Google Tag Manager / gtag.js script
          IMPORTANT: We do NOT re-define window.gtag or window.dataLayer here.
          The consent-default script in layout.tsx <head> already defined them.
          gtag.js will take over the existing dataLayer and replace the shim
          gtag with its real implementation. In onLoad, we just configure it. */}
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
        onLoad={() => {
          try {
            const w = window as any;

            // Initialize GA4
            w.gtag('js', new Date());
            w.gtag('config', GA_MEASUREMENT_ID, {
              send_page_view: false,
              app_name: 'QREndless',
              site_version: '1.0.0',
            });

            setGaLoaded(true);

            // CRITICAL FIX: Check localStorage for existing consent IMMEDIATELY.
            // If non-EU visitor already has consent (auto-accepted), grant it now.
            // This fixes the bug where consent was never granted because the
            // useEffect didn't fire in time.
            try {
              const stored = localStorage.getItem('qrendless-cookie-consent');
              if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed.analytics) {
                  w.gtag('consent', 'update', { analytics_storage: 'granted' });
                }
                if (parsed.advertising) {
                  w.gtag('consent', 'update', {
                    ad_storage: 'granted',
                    ad_user_data: 'granted',
                    ad_personalization: 'granted',
                  });
                }
              }
            } catch {}

            // NOTE: Initial page_view is fired by the useEffect below (lines 62-88),
            // NOT here. Previously this onLoad also fired page_view, causing DOUBLE
            // page_view events on every page load (inflated GA4 pageview count by 2×).
            // The useEffect uses 100ms debounce + requestAnimationFrame to ensure
            // document.title is fully updated by React BEFORE we read it — this is
            // the correct pattern for SPA-conservative tracking.

            if (process.env.NODE_ENV === 'development') {
              console.log(`[GA4] Loaded — consent checked from localStorage`);
            }
          } catch {
            if (process.env.NODE_ENV === 'development') {
              console.warn('[GA4] onLoad error');
            }
          }
        }}
      />

      {/* Debug: logged via useEffect below — no inline <script> needed (CSP-safe) */}
    </>
  );
}

/**
 * Utility: Manually send a page_view event (for SPA route changes).
 *
 * Uses requestAnimationFrame to ensure document.title is updated
 * by React BEFORE reading it. This fixes the race condition where
 * the title from the PREVIOUS page is sent to GA4.
 *
 * GA4 auto-sends page_view on initial load, but for client-side
 * navigation you must send it manually.
 */
export function trackPageView(url?: string) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gtag = (window as any).gtag;
    if (typeof gtag === 'function' && GA_MEASUREMENT_ID) {
      gtag('event', 'page_view', {
        page_location: url || window.location.href,
        page_title: document.title,
      });
    }
  } catch {
    // gtag not loaded — silently skip
  }
}
