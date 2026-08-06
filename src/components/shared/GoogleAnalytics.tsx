'use client';

/**
 * GoogleAnalytics — GA4 Script Loader (Consent-Gated)
 * ─────────────────────────────────────────────────────────────────────────────
 * Loads Google Analytics 4 (gtag.js) ONLY when the user has given
 * analytics cookie consent. Fully GDPR-compliant.
 *
 * Flow:
 *   1. Read NEXT_PUBLIC_GA_MEASUREMENT_ID from env
 *   2. If no ID → do nothing (dev/staging without GA)
 *   3. Wait for cookie consent (analyticsConsent === true)
 *   4. Load gtag.js via next/script (afterInteractive)
 *   5. Initialize gtag with the measurement ID
 *   6. Set consent mode (gtag 'consent' API)
 *
 * Non-EU visitors: Auto-accepted by CookieConsentProvider → GA loads immediately
 * EU visitors: GA waits until user clicks "Accept All" or enables "Performance"
 * EU visitors who reject: GA never loads → zero tracking (GDPR compliant)
 *
 * Once GA loads, ALL existing PWA events in pwa-analytics.ts automatically
 * start flowing to GA4 — no extra code changes needed.
 */

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';

// ─── Env var for the GA4 Measurement ID (G-XXXXXXXXXX) ──────────────────────
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

// ─── Component ───────────────────────────────────────────────────────────────

export function GoogleAnalytics() {
  const { analyticsConsent, hasConsent } = useCookieConsent();
  const [gaLoaded, setGaLoaded] = useState(false);

  // ── Don't render anything if no GA ID configured ──────────────────────────
  if (!GA_MEASUREMENT_ID) return null;

  // ── Don't load GA until analytics consent is given ────────────────────────
  // hasConsent check: for non-EU users who auto-accepted, analyticsConsent is true
  // For EU users who haven't chosen yet, hasConsent is false → wait
  // For EU users who rejected, analyticsConsent is false → never load
  const shouldLoadGA = hasConsent && analyticsConsent;

  if (!shouldLoadGA) return null;

  return (
    <>
      {/* Google Tag Manager / gtag.js script */}
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
        onLoad={() => {
          // Initialize the gtag function and set config
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const w = window as any;
          w.dataLayer = w.dataLayer || [];
          w.gtag = function gtag(...args: unknown[]) {
            w.dataLayer.push(args);
          };
          w.gtag('js', new Date());
          w.gtag('config', GA_MEASUREMENT_ID, {
            // Send page views automatically (for SPA navigation)
            send_page_view: true,
            // App name for GA4 event labeling
            app_name: 'QREndlessPro',
            // Custom parameter: site version
            site_version: '1.0.0',
          });

          // Grant consent for analytics (GDPR consent mode v2)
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
        }}
      />

      {/* Initial consent default = denied (GDPR-safe until user consents) */}
      <Script
        id="ga4-consent-default"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('consent', 'default', {
              'analytics_storage': 'denied',
              'ad_storage': 'denied',
              'ad_user_data': 'denied',
              'ad_personalization': 'denied',
              'wait_for_update': 500
            });
          `,
        }}
      />

      {/* Debug: log when GA is active in dev mode */}
      {gaLoaded && process.env.NODE_ENV === 'development' && (
        <script
          dangerouslySetInnerHTML={{
            __html: `console.log('[GA4] Active — PWA events will flow to Google Analytics');`,
          }}
        />
      )}
    </>
  );
}

/**
 * Utility: Manually send a page_view event (for SPA route changes).
 * GA4 auto-sends page_view on initial load, but for client-side
 * navigation you may want to send it manually.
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
