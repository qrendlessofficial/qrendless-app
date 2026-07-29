export const runtime = 'edge';

/**
 * QR Generator Route — /qr-generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Generator tool.
 * Renders the shared AppPage shell with initialMode="single" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Generator — 1,469+ Types, No Watermarks | QREndlessPro',
  description:
    'Generate QR codes for URLs, WiFi, vCard, UPI, email, phone, SMS, geo, and 1,469+ types. PNG, SVG, PDF export. 100% free, no watermarks, no sign-up.',
  keywords: [
    'QR code generator',
    'free QR code maker',
    'URL QR code',
    'WiFi QR code',
    'vCard QR code',
    'UPI QR code',
    'QR code creator',
    'online QR generator',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-generator',
  },
  openGraph: {
    title: 'Free QR Code Generator — 1,469+ Types, No Watermarks | QREndlessPro',
    description:
      'Generate QR codes for URLs, WiFi, vCard, UPI, email, phone, SMS, geo, and 1,469+ types. PNG, SVG, PDF export. 100% free, no watermarks, no sign-up.',
    url: 'https://qrendless.pro/qr-generator',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator — 1,469+ Types | QREndlessPro',
    description:
      'Generate QR codes for URLs, WiFi, vCard, UPI, and 1,469+ types. PNG, SVG, PDF. Free, no watermarks.',
  },
};

export default function QRGeneratorPage() {
  return <AppPage initialMode="single" />;
}
