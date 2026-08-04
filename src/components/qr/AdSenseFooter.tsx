'use client';

/**
 * QREndlessPro — AdSense Footer Component (NPA-Only Mode)
 *
 * CSP-safe implementation: uses dynamic script insertion via useEffect +
 * document.createElement('script') rather than <script> tags in JSX.
 *
 * NON-PERSONALIZED ADS (NPA) — NO COOKIE BANNER NEEDED:
 * ┌───────────────────────────────────────────────────────────────────┐
 * │ We use data-npa="1" (Non-Personalized Ads) for all ad requests. │
 * │ NPA ads do NOT use tracking cookies or user profiling.           │
 * │ They show contextual ads based on page content only.             │
 * │ Under GDPR/ePrivacy, NPA ads do NOT require user consent.       │
 * │ This is Google's official recommendation:                        │
 * │ support.google.com/adsense/answer/7670384                        │
 * └───────────────────────────────────────────────────────────────────┘
 *
 * CONFIGURATION:
 * Set NEXT_PUBLIC_ADSENSE_ID and NEXT_PUBLIC_ADSENSE_SLOT in .env.local
 * after receiving your AdSense publisher ID from Google.
 */

import { useEffect } from 'react';

// Read from environment variables — set these in .env.local after AdSense approval
const ADSENSE_PUBLISHER_ID = process.env.NEXT_PUBLIC_ADSENSE_ID || '';
const ADSENSE_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';

export default function AdSenseFooter() {
  useEffect(() => {
    // Don't load anything if IDs are not configured
    if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return;
    if (typeof window === 'undefined') return;
    // Don't insert twice
    if (document.getElementById('adsense-footer-script')) return;

    // Insert the AdSense auto-ad script dynamically (CSP-safe via strict-dynamic)
    const script = document.createElement('script');
    script.id = 'adsense-footer-script';
    script.async = true;
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    script.setAttribute('data-ad-client', ADSENSE_PUBLISHER_ID);
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);

    // Insert the ad unit after the script loads
    script.onload = () => {
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-ad-client', ADSENSE_PUBLISHER_ID);
      ins.setAttribute('data-ad-slot', ADSENSE_SLOT_ID);
      ins.setAttribute('data-full-width-responsive', 'true');
      // Non-Personalized Ads — no tracking cookies, no user profiling
      // Contextual ads based on page content only (GDPR safe without consent)
      ins.setAttribute('data-npa', '1');

      // Find the ad container div and insert
      const container = document.getElementById('adsense-footer-container');
      if (container) {
        container.appendChild(ins);
        // Push the ad to AdSense with NPA request
        (window as unknown as Record<string, unknown>).adsbygoogle =
          (window as unknown as Record<string, unknown>).adsbygoogle || [];
        ((window as unknown as Record<string, unknown>).adsbygoogle as unknown[]).push({});
      }
    };
  }, []);

  // Don't render the container if IDs are not configured
  if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return null;

  return (
    <div id="adsense-footer-container" className="w-full max-w-4xl mx-auto mt-4 mb-2" />
  );
}
