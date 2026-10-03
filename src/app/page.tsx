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
import ToolSeoContent from '@/components/shared/ToolSeoContent';
// TEMPORARY (5–10 day upgrade window) — anonymous user review banner.
// Easy tear-down: delete this import + the `<SiteReviewBanner />` line below.
import SiteReviewBanner from '@/components/shared/SiteReviewBanner';

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR, Barcode, Calculator, Image & PDF Tools | QREndlessPro',
  description:
    '70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private. Works offline as PWA.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR, Barcode, Calculator, Image & PDF Tools | QREndlessPro',
    description:
      '70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private. Works offline as PWA.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR, Barcode, Calculator, Image & PDF Tools | QREndlessPro',
    description:
      '70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private.',
  },
};

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      <AppPageShell />
      <ToolSeoContent
        h1="Free QR, Barcode, Calculator, Image & PDF Tools"
        description="70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private. Works offline as PWA."
        features={[
          '70+ free tools',
          '100% browser-based',
          'No sign-up required',
          'No data uploaded',
          'Offline PWA support',
          'Chrome extension + WordPress plugin',
        ]}
        useCases={[
          'QR codes for business cards',
          'Barcode labels for products',
          'Image resizing & cropping',
          'PDF merging & splitting',
          'Calculators for finance',
          'Password generation',
        ]}
      />
      {/* TEMPORARY (5–10 day upgrade window) — anonymous user review banner */}
      <SiteReviewBanner />
    </>
  );
}
