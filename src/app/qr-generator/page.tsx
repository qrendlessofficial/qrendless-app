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
  title: 'Free QR Code Generator — 1,469+ Types (URL, WiFi, vCard, UPI) | QREndlessPro',
  description:
    'Generate free QR codes for URLs, WiFi, vCard, UPI payments, email, SMS, phone & 1,469+ types. PNG, SVG, PDF, EPS export. No watermarks, no sign-up.',
  keywords: [
    'QR code generator',
    'free QR code maker',
    'URL QR code',
    'WiFi QR code',
    'vCard QR code',
    'UPI QR code',
    'email QR code',
    'SMS QR code',
    'phone QR code',
    'geo QR code',
    'QR code creator',
    'make QR code',
    'create QR code free',
    'QR code no watermark',
    'QR code PNG',
    'QR code SVG',
    'QR code PDF',
    'QR code for business card',
    'QR code for restaurant menu',
    'QR code for real estate',
    'QR code for marketing',
    '1469 QR types',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-generator',
    languages: {
      'en': 'https://qrendless.pro/qr-generator',
      'x-default': 'https://qrendless.pro/qr-generator',
    },
  },
  openGraph: {
    title: 'Free QR Code Generator — 1,469+ Types (URL, WiFi, vCard, UPI) | QREndlessPro',
    description:
      'Generate free QR codes for URLs, WiFi, vCard, UPI payments, email, SMS, phone & 1,469+ types. PNG, SVG, PDF, EPS export. No watermarks, no sign-up.',
    url: 'https://qrendless.pro/qr-generator',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator — 1,469+ Types (URL, WiFi, vCard, UPI) | QREndlessPro',
    description:
      'Generate free QR codes for URLs, WiFi, vCard, UPI payments, email, SMS, phone & 1,469+ types. PNG, SVG, PDF, EPS export. No watermarks, no sign-up.',
  },
};

export default function QRGeneratorPage() {
  return <AppPage initialMode="single" />;
}
