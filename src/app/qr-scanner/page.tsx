/**
 * QR Scanner Route — /qr-scanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Scanner tool.
 * Renders the shared AppPage shell with initialMode="scanner" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'QR Code Scanner: Scan QR & Barcodes Free from Camera',
  description:
    'Scan QR codes & barcodes from camera or images. 13+ formats, bulk scan, CSV export, PII masking. Free, no app needed, 100% browser-based.',
  keywords: [
    'QR code scanner',
    'barcode scanner',
    'scan QR code from image',
    'camera QR scanner',
    'bulk barcode scanner',
    'QR code reader',
    'barcode reader online',
    'scan QR code free',
    'QR code scanner camera',
    'image QR scanner',
    'EAN scanner',
    'UPC scanner',
    'Data Matrix scanner',
    'bulk QR scanner',
    'QR code scanner no sign up',
    'online barcode reader free',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-scanner/',
    languages: {
      'en': 'https://qrendless.pro/qr-scanner/',
      'x-default': 'https://qrendless.pro/qr-scanner/',
    },
  },
  openGraph: {
    title: 'QR Code Scanner: Scan QR & Barcodes Free from Camera',
    description:
      'Scan QR codes & barcodes from camera or images. 13+ formats, bulk scan, CSV export, PII masking. Free, no app needed, 100% browser-based.',
    url: 'https://qrendless.pro/qr-scanner/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'QR Code Scanner — QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Scanner: Scan QR & Barcodes Free from Camera',
    description:
      'Scan QR codes & barcodes from camera or images. 13+ formats, bulk scan, CSV export, PII masking. Free, no app needed, 100% browser-based.',
    images: ['/og-image.png'],
  },
};

export default function QRScannerPage() {
  return <AppPage initialMode="scanner" />;
}
