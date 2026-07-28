'use client';

/**
 * QREndlessPro — AdSense Footer Component
 *
 * CSP-safe implementation: uses dynamic script insertion via useEffect +
 * document.createElement('script') rather than <script> tags in JSX.
 * This works with strict-dynamic CSP because dynamically-created scripts
 * inherit the nonce from the page's CSP header.
 *
 * Placeholder ad IDs — replace with real publisher IDs at launch:
 *   - ca-pub-REPLACE_WITH_REAL_ID → real AdSense publisher ID
 *   - REPLACE_WITH_REAL_SLOT → real ad slot ID
 */

import { useEffect } from 'react';

export default function AdSenseFooter() {
  useEffect(() => {
    // Only run on client, only if not already inserted
    if (typeof window === 'undefined') return;
    if (document.getElementById('adsense-footer-script')) return;

    // Insert the AdSense auto-ad script dynamically (CSP-safe via strict-dynamic)
    const script = document.createElement('script');
    script.id = 'adsense-footer-script';
    script.async = true;
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    script.setAttribute('data-ad-client', 'ca-pub-REPLACE_WITH_REAL_ID');
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);

    // Insert the ad unit after the script loads
    script.onload = () => {
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-ad-client', 'ca-pub-REPLACE_WITH_REAL_ID');
      ins.setAttribute('data-ad-slot', 'REPLACE_WITH_REAL_SLOT');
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
  }, []);

  return (
    <div id="adsense-footer-container" className="w-full max-w-4xl mx-auto mt-4 mb-2" />
  );
}
