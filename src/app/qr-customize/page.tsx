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
  title: 'Free QR Code Customizer — Logo, Colors, Gradients, Frames & Fonts | QREndlessPro',
  description:
    'Customize QR codes with brand colors, logo embedding, gradients, custom frames & 35+ fonts. PNG, SVG, PDF export. Free, no sign-up, no watermarks.',
  keywords: [
    'QR code customizer',
    'custom QR code design',
    'QR code with logo',
    'colored QR code',
    'branded QR code',
    'QR code with gradient',
    'QR code with frame',
    'QR code designer',
    'QR code branding',
    'QR code colors',
    'QR code dot style',
    'QR code with image',
    'QR code maker with logo',
    'branded QR code generator',
    'QR code marketing',
    'custom QR code free',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-customize',
    languages: {
      'en': 'https://qrendless.pro/qr-customize',
      'x-default': 'https://qrendless.pro/qr-customize',
    },
  },
  openGraph: {
    title: 'Free QR Code Customizer — Logo, Colors, Gradients, Frames & Fonts | QREndlessPro',
    description:
      'Customize QR codes with brand colors, logo embedding, gradients, custom frames & 35+ fonts. PNG, SVG, PDF export. Free, no sign-up, no watermarks.',
    url: 'https://qrendless.pro/qr-customize',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Customizer — Logo, Colors, Gradients, Frames & Fonts | QREndlessPro',
    description:
      'Customize QR codes with brand colors, logo embedding, gradients, custom frames & 35+ fonts. PNG, SVG, PDF export. Free, no sign-up, no watermarks.',
  },
};

export default function QRCustomizePage() {
  return <AppPage initialMode="customize" />;
}
