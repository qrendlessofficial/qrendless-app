/**
 * QR Restyle Route — /qr-restyle
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Restyle tool.
 * Renders the shared AppPage shell with initialMode="restyle" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Restyle — Transform QR Designs Instantly | QREndlessPro',
  description:
    'Restyle your QR codes with new colors, patterns, and visual effects. Transform existing QR designs while keeping them scannable. Free, no sign-up.',
  keywords: [
    'QR code restyle',
    'QR code redesign',
    'transform QR code',
    'QR code visual effects',
    'QR code patterns',
    'restyle QR code',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-restyle',
  },
  openGraph: {
    title: 'Free QR Code Restyle — Transform QR Designs Instantly | QREndlessPro',
    description:
      'Restyle your QR codes with new colors, patterns, and visual effects. Transform existing QR designs while keeping them scannable.',
    url: 'https://qrendless.pro/qr-restyle',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Restyle — Transform Designs | QREndlessPro',
    description:
      'Restyle your QR codes with new colors, patterns, and visual effects. Free, no sign-up.',
  },
};

export default function QRRestylePage() {
  return <AppPage initialMode="restyle" />;
}
