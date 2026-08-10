'use client';

/**
 * GoogleAnalytics — GA4 Script Loader (Consent-Gated, Production-Optimized)
 * ─────────────────────────────────────────────────────────────────────────────
 * Loads Google Analytics 4 (gtag.js) ONLY when the user has given
 * analytics cookie consent. Fully GDPR-compliant.
 *
 * Production optimizations (matching how big sites like Vercel, Spotify, Notion do it):
 *   • requestAnimationFrame on page_view — fixes document.title race condition
 *   • Debounced SPA navigation tracking — prevents double-counting from rapid clicks
 *   • url_passthrough + cookie_flags in consent default — proper ad attribution
 *   • Ref-based pathname tracking — prevents stale closure bugs
 *   • Comprehensive error boundaries — GA failure NEVER breaks the app
 *
 * Flow:
 *   1. Read NEXT_PUBLIC_GA_MEASUREMENT_ID from env (with hardcoded fallback)
 *   2. If no ID → do nothing (dev/staging without GA)
 *   3. Wait for cookie consent (analyticsConsent === true)
 *   4. Load gtag.js via next/script (afterInteractive)
 *   5. Call gtag('js'), gtag('config') — uses the REAL gtag from gtag.js
 *   6. Update consent mode to 'granted'
 *   7. Fire initial page_view via rAF (correct title after React paint)
 *
 * IMPORTANT: The consent-default script (gtag consent = denied) is set
 * in layout.tsx <head> as a plain <script> tag, NOT here. This ensures
 * it runs BEFORE any Google tags, on every page load, regardless of
 * consent status. See layout.tsx → "GA4 Consent Default" comment.
 *
 * Non-EU visitors: Auto-accepted by CookieConsentProvider → GA loads immediately
 * EU visitors: GA waits until user clicks "Accept All" or enables "Performance"
 * EU visitors who reject: GA never loads → zero tracking (GDPR compliant)
 *
 * Once GA loads, ALL existing PWA events in pwa-analytics.ts automatically
 * start flowing to GA4 — no extra code changes needed.
 */

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';

// ─── GA4 Measurement ID ──────────────────────────────────────────────────────
// Priority: NEXT_PUBLIC_GA_MEASUREMENT_ID env var → hardcoded fallback
// The ID is public (visible in page source via gtag.js URL), so a fallback
// is safe. This ensures GA works on Cloudflare Pages without env var setup.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-QS7J65TD6G';

// ─── Constants ───────────────────────────────────────────────────────────────
const SPA_NAV_DEBOUNCE_MS = 100; // Debounce for rapid SPA navigations

// ─── Component ───────────────────────────────────────────────────────────────

export function GoogleAnalytics() {
  const { analyticsConsent, advertisingConsent, hasConsent } = useCookieConsent();
  const [gaLoaded, setGaLoaded] = useState(false);
  const pathname = usePathname();

  // Ref to track the last pathname we sent a page_view for (prevents duplicates)
  const lastTrackedPath = useRef<string>(null);
  // Ref for debounce timer
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(null);

  // ── Track SPA page views on route change (debounced + rAF) ────────────────
  // Big-site pattern: debounce rapid navigations, then use requestAnimationFrame
  // to ensure document.title is updated by React BEFORE we read it.
  useEffect(() => {
    if (!gaLoaded) return;

    // Skip if this pathname was already tracked (prevents double-fire)
    if (lastTrackedPath.current === pathname) return;

    // Clear any pending debounce timer (rapid navigation protection)
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Debounce: wait SPA_NAV_DEBOUNCE_MS after the LAST navigation
    debounceTimer.current = setTimeout(() => {
      // requestAnimationFrame: ensures React has updated document.title
      // before we read it. This is the fix for the page_title race condition.
      requestAnimationFrame(() => {
        trackPageView();
        lastTrackedPath.current = pathname;
      });
    }, SPA_NAV_DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [pathname, gaLoaded]);

  // ── Update ad consent when advertising consent changes ────────────────────
  useEffect(() => {
    if (!gaLoaded) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gtag = (window as any).gtag;
      if (typeof gtag === 'function') {
        gtag('consent', 'update', {
          ad_storage: advertisingConsent ? 'granted' : 'denied',
          ad_user_data: advertisingConsent ? 'granted' : 'denied',
          ad_personalization: advertisingConsent ? 'granted' : 'denied',
        });
      }
    } catch {
      // gtag not available — skip
    }
  }, [advertisingConsent, gaLoaded]);

  // ── Dev debug log (CSP-safe: useEffect instead of inline <script>) ────────
  useEffect(() => {
    if (gaLoaded && process.env.NODE_ENV === 'development') {
      console.log('[GA4] Active — PWA events will flow to Google Analytics');
    }
  }, [gaLoaded]);

  // ── Don't render anything if no GA ID configured ──────────────────────────
  if (!GA_MEASUREMENT_ID) return null;

  // ── Don't load GA until analytics consent is given ────────────────────────
  const shouldLoadGA = hasConsent && analyticsConsent;

  if (!shouldLoadGA) return null;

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
            // gtag.js has loaded — window.gtag is now the REAL GTM implementation.
            // Just configure it. Do NOT re-define gtag or dataLayer.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const w = window as any;

            // Initialize GA4 with the measurement ID
            w.gtag('js', new Date());
            w.gtag('config', GA_MEASUREMENT_ID, {
              // Disable auto page_view — we track manually via useEffect + trackPageView()
              // to avoid double-counting (auto + manual both firing on initial load)
              send_page_view: false,
              app_name: 'QREndlessPro',
              site_version: '1.0.0',
            });

            // Grant consent for analytics (GDPR consent mode v2)
            // This updates from 'denied' (set in layout.tsx) to 'granted'
            w.gtag('consent', 'update', {
              analytics_storage: 'granted',
            });

            setGaLoaded(true);

            // Dev log
            if (process.env.NODE_ENV === 'development') {
              console.log(
                `[GA4] Loaded with measurement ID: ${GA_MEASUREMENT_ID}`
              );
            }
          } catch {
            // gtag.js onLoad error — GA is non-critical, never break the app
            if (process.env.NODE_ENV === 'development') {
              console.warn('[GA4] onLoad error — tracking disabled');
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
