/**
 * Homepage — /
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that renders the full AppPageShell.
 *
 * The unique homepage content (H1, "Why QREndlessPro?", "Compare Our Tools",
 * trust bar) is handled INSIDE PremiumHomePage within the scrollable area
 * below the header — NOT above it. This prevents content from appearing
 * above the header/navigation bar, which looked like a popup overlay when
 * scrolling.
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
// TEMPORARY (5–10 day upgrade window) — anonymous user review banner.
// Easy tear-down: delete this import + the `<SiteReviewBanner />` line below.
import SiteReviewBanner from '@/components/shared/SiteReviewBanner';

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR Code Generator & Scanner Online | QREndlessPro',
  description:
    'Free QR code generator, scanner & decoder online. Create WiFi, vCard, UPI QR codes, customize with logo, bulk-generate 5,000+ — no sign-up, browser-based.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR Code Generator & Scanner Online | QREndlessPro',
    description:
      'Free QR code generator, scanner & decoder online. Create WiFi, vCard, UPI QR codes, customize with logo, bulk-generate 5,000+ — no sign-up, browser-based.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator & Scanner Online | QREndlessPro',
    description:
      'Free QR code generator, scanner & decoder online. Create WiFi, vCard, UPI QR codes, customize with logo, bulk-generate 5,000+ — no sign-up, browser-based.',
  },
};

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      <AppPageShell />
      {/* TEMPORARY (5–10 day upgrade window) — anonymous user review banner */}
      <SiteReviewBanner />
    </>
  );
}
