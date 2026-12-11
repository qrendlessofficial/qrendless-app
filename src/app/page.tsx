/**
 * Homepage — /
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that renders the full AppPageShell.
 *
 * The unique homepage content (H1, "Why QREndless?", "Compare Our Tools",
 * trust bar) is handled INSIDE PremiumHomePage within the scrollable area
 * below the header — NOT above it. This prevents content from appearing
 * above the header/navigation bar, which looked like a popup overlay when
 * scrolling.
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
  // TASK B (2026-12-11): count claims refreshed to the registry truth —
  // 268 tool routes in src/lib/route-config.ts (excl. hubs/legal/system), so
  // "260+ free tools" holds. Calculators: 156 entries ending in "-calculator"
  // (158 with unit/roman converters) → "150+ calculators" is the accurate claim.
  description:
    '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, works offline.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
    description:
      '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, works offline.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
    description:
      '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, works offline.',
  },
};

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      <AppPageShell />
      <ToolSeoContent
        toolPath="/"
        h1="Free QR, Barcode, Calculator, Image & PDF Tools"
        description="260+ free browser-based tools — QR & barcode generator, 150+ calculators, image, PDF and generator tools. No sign-up, no upload, 100% private. Works offline as PWA."
        features={[
          '260+ free tools',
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
    </>
  );
}
