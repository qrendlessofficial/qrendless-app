'use client';

/**
 * QREndlessPro — AdSense Footer Component
 *
 * CSP-safe implementation: uses dynamic script insertion via useEffect +
 * document.createElement('script') rather than <script> tags in JSX.
 *
 * COOKIE CONSENT GATE (GDPR/ePrivacy compliant):
 * This component will NOT load Google AdSense scripts until the user
 * has explicitly consented to advertising cookies via CookieConsentBanner.
 * If consent is revoked, the ads are not removed (AdSense doesn't support
 * unloading), but no new ad requests will be made.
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
  const { hasConsent, advertisingConsent } = useCookieConsent();

  useEffect(() => {
    // Don't load anything if IDs are not configured
    if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return;
    // Don't load until user has given consent AND accepted advertising cookies
    if (!hasConsent || !advertisingConsent) return;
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
  }, [hasConsent, advertisingConsent]);

  // Don't render the container if IDs are not configured or no advertising consent
  if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return null;
  if (!hasConsent || !advertisingConsent) return null;

  return (
    <div id="adsense-footer-container" className="w-full max-w-4xl mx-auto mt-4 mb-2" />
  );
}
