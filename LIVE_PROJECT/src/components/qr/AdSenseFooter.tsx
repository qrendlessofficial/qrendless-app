'use client';

/**
 * QREndlessPro — AdSense Footer Component (Geo-Targeted)
 *
 * Same approach as iLovePDF, Smallpdf, and other major tool sites:
 *
 * ┌──────────────────────┬───────────────────────────────────────────────┐
 * │ Non-EU visitors      │ Personalized ads (no consent needed)         │
 * │                      │ → Higher revenue per click                   │
 * ├──────────────────────┼───────────────────────────────────────────────┤
 * │ EU + Accept cookies  │ Personalized ads (user consented)            │
 * │                      │ → Higher revenue per click                   │
 * ├──────────────────────┼───────────────────────────────────────────────┤
 * │ EU + Reject cookies  │ Non-personalized ads (NPA, data-npa="1")    │
 * │                      │ → Lower revenue, but GDPR compliant          │
 * ├──────────────────────┼───────────────────────────────────────────────┤
 * │ EU + No choice yet   │ No ads loaded (waiting for consent)         │
 * └──────────────────────┴───────────────────────────────────────────────┘
 *
 * CONFIGURATION:
 * Set NEXT_PUBLIC_ADSENSE_ID and NEXT_PUBLIC_ADSENSE_SLOT in .env.local
 * after receiving your AdSense publisher ID from Google.
 */

import { useEffect } from 'react';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';

// Read from environment variables — set these in .env.local after AdSense approval
const ADSENSE_PUBLISHER_ID = process.env.NEXT_PUBLIC_ADSENSE_ID || '';
const ADSENSE_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';

export default function AdSenseFooter() {
  const { hasConsent, advertisingConsent, isGeoLoading } = useCookieConsent();

  useEffect(() => {
    // Don't load anything if IDs are not configured
    if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return;
    if (typeof window === 'undefined') return;
    // Wait for geo-detection to complete
    if (isGeoLoading) return;
    // Wait for consent decision (EU users must choose first)
    if (!hasConsent) return;
    // Don't insert twice
    if (document.getElementById('adsense-footer-script')) return;

    // Determine ad type based on consent:
    // - advertisingConsent = true  → Personalized ads (no NPA flag)
    // - advertisingConsent = false → Non-personalized ads (NPA flag set)
    // Non-EU users are auto-accepted → always get personalized ads
    const useNPA = !advertisingConsent;

    // Insert the AdSense script dynamically (CSP-safe via strict-dynamic)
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

      if (useNPA) {
        // Non-Personalized Ads — no tracking cookies, contextual only
        // Used for EU visitors who rejected advertising cookies
        ins.setAttribute('data-npa', '1');
      }
      // If !useNPA → Personalized ads (no data-npa attribute)
      // Used for non-EU visitors AND EU visitors who accepted cookies

      // Find the ad container div and insert
      const container = document.getElementById('adsense-footer-container');
      if (container) {
        container.appendChild(ins);
        // Push the ad to AdSense
        (window as unknown as Record<string, unknown>).adsbygoogle =
          (window as unknown as Record<string, unknown>).adsbygoogle || [];
        ((window as unknown as Record<string, unknown>).adsbygoogle as unknown[]).push({});
      }
    };
  }, [hasConsent, advertisingConsent, isGeoLoading]);

  // Don't render the container if IDs are not configured or no consent yet
  if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return null;
  if (isGeoLoading || !hasConsent) return null;

  return (
    <div id="adsense-footer-container" className="w-full max-w-4xl mx-auto mt-4 mb-2" />
  );
}
