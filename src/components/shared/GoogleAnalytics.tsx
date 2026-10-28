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
 *      consent for non-GDPR countries (geo cookie + /cdn-cgi/trace fallback)
 *      and honors legacy stored choices — Consent Mode v2, INDEPENDENT of UI.
 *   5. When consent is granted → gtag('consent', 'update', {analytics_storage: 'granted'})
 *   6. Queued events are sent → GA4 starts counting
 *
 * SPA page views are NOT sent manually — GA4 Enhanced Measurement's
 * history-change tracking owns them (see the effect comment below). Only the
 * initial load's page_view is sent manually, after the geo decision settles.
 */

import { useEffect, useState } from 'react';
import Script from 'next/script';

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

  // ── Send the INITIAL page load's page_view (geo-settle gated) ──────────────
  // ONLY the initial load fires a manual page_view (the config uses
  // send_page_view:false, so nothing is auto-sent). GA4 Enhanced
  // Measurement's "page changes based on browser history events" covers SPA
  // navigations: it sends its own page_view per client-side navigation with
  // the correct URL, title, referrer AND our config params (app_name /
  // site_version) — verified live. Firing manual SPA page_views as well
  // produced TWO counted pageviews per navigation (GA4 does NOT dedupe
  // manual + Enhanced Measurement hits — Google's guidance is to not send
  // manual page_views on history changes when EM history tracking is on).
  // DO NOT reintroduce manual SPA tracking unless EM history events are
  // disabled in the GA4 property (Admin → Data streams → Enhanced
  // measurement) — and if you disable EM, restore manual SPA tracking here.
  //
  // The geo wait only delays the FIRST hit on cookie-less first visits
  // (usually <100ms) — it is what makes the hit count as granted instead of
  // denied (see whenGeoSettled).
  useEffect(() => {
    if (!gaLoaded) return;

    const timer = setTimeout(() => {
      whenGeoSettled().then(() => {
        // requestAnimationFrame: lets React paint before we read
        // document.title for the initial hit metadata.
        requestAnimationFrame(() => {
          trackPageView();
        });
      });
    }, SPA_NAV_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [gaLoaded]);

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
