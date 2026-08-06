/**
 * Bulk QR Route — /bulk-qr
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the Bulk QR Generator.
 * Renders the shared AppPage shell with initialMode="bulk" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free Bulk QR Code Generator — 5,000+ Codes, Grid PDFs, Labels | QREndlessPro',
  description:
    'Generate 5,000+ QR codes in seconds. Print-ready Grid PDFs, custom labels, UTM sequencer, CSV import, ZIP download. Free, no watermarks, browser-based.',
  keywords: [
    'bulk QR code generator',
    'batch QR code maker',
    'multiple QR code generator',
    'QR code grid PDF',
    'print QR codes with labels',
    'QR code sticker printer',
    'CSV QR code generator',
    'UTM QR generator',
    'QR code sequencer',
    'batch QR code download',
    'bulk QR codes for restaurants',
    'bulk QR codes for marketing',
    'bulk QR codes for real estate',
    'bulk QR codes for hotels',
    'bulk WiFi QR codes',
    'bulk UPI QR codes',
    'bulk vCard QR codes',
    '5000 QR codes',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/bulk-qr',
    languages: {
      'en': 'https://qrendless.pro/bulk-qr',
      'x-default': 'https://qrendless.pro/bulk-qr',
    },
  },
  openGraph: {
    title: 'Free Bulk QR Code Generator — 5,000+ Codes, Grid PDFs, Labels | QREndlessPro',
    description:
      'Generate 5,000+ QR codes in seconds. Print-ready Grid PDFs, custom labels, UTM sequencer, CSV import, ZIP download. Free, no watermarks, browser-based.',
    url: 'https://qrendless.pro/bulk-qr',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Bulk QR Code Generator — 5,000+ Codes, Grid PDFs, Labels | QREndlessPro',
    description:
      'Generate 5,000+ QR codes in seconds. Print-ready Grid PDFs, custom labels, UTM sequencer, CSV import, ZIP download. Free, no watermarks, browser-based.',
  },
};

export default function BulkQRPage() {
  return <AppPage initialMode="bulk" />;
}
