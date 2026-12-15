'use client';

/**
 * QREndless — AdSense Footer Component (Geo-Targeted + Tool-Page-Safe)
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
 * TOOL-PAGE SAFETY (AdSense policy + user-trust):
 * Ads are NEVER rendered inside the AppPageShell tool routes
 * (/qr-generator/, /bulk-qr/, /qr-customize/, /qr-scanner/, /qr-enhancer/,
 * /qr-decoder/, /qr-expiry-checker/). This keeps tool UX clean and free of
 * distractions — matching the "No Ads in Tools" promise shown on the home
 * page. Ads only appear on content/landing pages (home, blog, blog articles)
 * which mount AdSenseFooter outside AppPageShell, OR on the home mode inside
 * AppPageShell (the homepage is a content page, not a tool).
 *
 * CONFIGURATION:
 * Set NEXT_PUBLIC_ADSENSE_ID and NEXT_PUBLIC_ADSENSE_SLOT in .env.local
 * after receiving your AdSense publisher ID from Google.
 */

import { useEffect, useState } from 'react';
import { isGDPRRegionSync } from '@/lib/geo-detect';
import { useModeStore } from '@/lib/mode-store';

/**
 * Legacy consent reader — the custom consent UI was removed (a certified CMP
 * with Consent Mode v2 will own consent later). Visitors who made a choice in
 * the previous banner still have their stored choice honored from
 * localStorage('qrendless-cookie-consent') so their experience never regresses.
 * Returns true (accepted), false (rejected) or null (no choice).
 */
function readLegacyAdvertisingChoice(): boolean | null {
  try {
    const raw = localStorage.getItem('qrendless-cookie-consent');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.advertising === true) return true;
      if (parsed.advertising === false) return false;
    }
  } catch {
    // corrupt/unavailable storage — treat as no choice
  }
  return null;
}

// Read from environment variables — with the account's publisher ID baked in
// as fallback (ca-pub-2238618379690676). The SLOT ID still requires an env var
// (NEXT_PUBLIC_ADSENSE_SLOT) once a real ad unit is created after approval;
// without a slot the footer renders nothing — safe during AdSense review.
const ADSENSE_PUBLISHER_ID =
  process.env.NEXT_PUBLIC_ADSENSE_ID || 'ca-pub-2238618379690676';
const ADSENSE_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';

// Tool modes where ads must NEVER appear. Homepage ('home') is a content page
// and is allowed; 'print-sheet' is a sub-mode of bulk (tool) and is blocked.
const TOOL_MODES = new Set([
  'single',
  'bulk',
  'customize',
  'scanner',
  'decoder',
  'converter',
  'expiry',
  'print-sheet',
]);

// Tool URL path prefixes — used as a second signal to detect tool pages
// even when the persisted mode store is stale (e.g., user navigated from
// /qr-generator/ to /blog/ — the mode store still says 'single' but the
// URL is /blog/ which is NOT a tool page, so ads should appear).
const TOOL_PATH_PREFIXES = [
  '/qr-generator/',
  '/bulk-qr/',
  '/qr-customize/',
  '/qr-scanner/',
  '/qr-enhancer/',
  '/qr-decoder/',
  '/qr-expiry-checker/',
];

export default function AdSenseFooter() {
  // Ad decision computed client-side AFTER mount (useState 'none' initial →
  // server HTML and first client render are identical → zero hydration
  // mismatch risk). Decision matrix (same as the previous consent system,
  // minus the removed UI):
  //   non-GDPR country (geo cookie)      → personalized ads
  //   GDPR country + legacy accepted     → personalized ads
  //   GDPR country + legacy rejected     → non-personalized ads (NPA)
  //   GDPR country + no stored choice    → no ads (fail-closed)
  //   country unknown (cookie stripped)  → no ads (fail-closed)
  const [adType, setAdType] = useState<'none' | 'personalized' | 'npa'>('none');
  // Read current AppPageShell mode — when on a tool page, suppress the ad.
  // AppPageShell always sets the mode; the home route sets 'home'. Other
  // routes that mount AdSenseFooter directly (blog, blog article) don't use
  // the mode store — its default 'home' value lets them render ads fine.
  const mode = useModeStore((s) => s.mode);

  // Block rendering inside any tool page. This is the "No Ads in Tools"
  // guarantee — AdSense policy compliant + clean tool UX.
  // We use TWO signals (both must be true to suppress) for robustness:
  //  1. Mode store says we're on a tool mode (catches AppPageShell nav via pushState)
  //  2. URL pathname is a tool path prefix (catches stale mode store on
  //     non-AppPageShell routes like /blog/ which should show ads even if
  //     the user previously visited a tool page)
  const isToolMode = TOOL_MODES.has(mode);
  const isToolPath =
    typeof window !== 'undefined' &&
    TOOL_PATH_PREFIXES.some((p) => window.location.pathname.startsWith(p));
  const isToolPage = isToolMode && isToolPath;

  useEffect(() => {
    // Don't load anything if IDs are not configured
    if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return;
    if (typeof window === 'undefined') return;
    // Tool pages NEVER get ads — clean tool UX + AdSense policy compliance
    if (isToolPage) return;
    // Don't insert twice
    if (document.getElementById('adsense-footer-script')) return;

    // ── Geo + legacy-choice decision (replaces the removed consent UI) ──
    const region = isGDPRRegionSync(); // true = GDPR region, false = not, null = unknown
    let decision: 'none' | 'personalized' | 'npa' = 'none';
    if (region === false) {
      decision = 'personalized';
    } else if (region === true) {
      const legacy = readLegacyAdvertisingChoice();
      if (legacy === true) decision = 'personalized';
      else if (legacy === false) decision = 'npa';
      // legacy === null → no choice recorded → stay ad-free (fail-closed)
    }
    // region === null → country unknown → fail-closed, no ads

    if (decision === 'none') return;
    setAdType(decision); // releases the container div for script.onload below

    // - decision 'personalized' → Personalized ads (no NPA flag)
    // - decision 'npa'          → Non-personalized ads (NPA flag set)
    const useNPA = decision === 'npa';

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
        // Used for EU visitors whose stored choice rejected advertising
        ins.setAttribute('data-npa', '1');
      }
      // If !useNPA → Personalized ads (no data-npa attribute)
      // Used for non-EU visitors AND EU visitors who accepted ads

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
  }, [isToolPage]);

  // Don't render the container if we're on a tool page (No Ads in Tools
  // guarantee). Checked FIRST — defense-in-depth: even if env vars are set
  // later, tool pages NEVER get the ad container div.
  if (isToolPage) return null;
  // Don't render the container if IDs are not configured or no ad decision.
  if (!ADSENSE_PUBLISHER_ID || !ADSENSE_SLOT_ID) return null;
  if (adType === 'none') return null;

  return (
    <div id="adsense-footer-container" className="w-full max-w-4xl mx-auto mt-4 mb-2" />
  );
}
