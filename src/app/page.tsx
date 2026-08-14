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

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
  description:
    'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
    description:
      'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
    description:
      'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
  },
};

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return <AppPageShell />;
}
