export const runtime = 'edge';

/**
 * QR Customize Route — /qr-customize
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Customize tool.
 * Renders the shared AppPage shell with initialMode="customize" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Customizer — Colors, Logos, Gradients & Frames | QREndlessPro',
  description:
    'Customize QR codes with brand colors, logo embedding, gradient fills, custom frames, and 35+ fonts. PNG, SVG, PDF export. Free, no sign-up.',
  keywords: [
    'QR code customizer',
    'custom QR code design',
    'QR code with logo',
    'colored QR code',
    'branded QR code',
    'QR code gradient',
    'QR code frame',
    'design QR code',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-customize',
  },
  openGraph: {
    title: 'Free QR Code Customizer — Colors, Logos, Gradients & Frames | QREndlessPro',
    description:
      'Customize QR codes with brand colors, logo embedding, gradient fills, custom frames. PNG, SVG, PDF export. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-customize',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Customizer | QREndlessPro',
    description:
      'Customize QR codes with colors, logos, gradients, frames. Free, no sign-up.',
  },
};

export default function QRCustomizePage() {
  return <AppPage initialMode="customize" />;
}
