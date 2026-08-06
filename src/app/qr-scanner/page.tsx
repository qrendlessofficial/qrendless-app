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
  title: 'Free QR Code+Barcode Scanner — 13+ Formats, Camera, Bulk Scan | QREndlessPro',
  description:
    'Scan QR codes & barcodes from images or camera. 13+ formats — EAN, UPC, Code 128, Data Matrix. Bulk scan, CSV export, PII masking. Free, no sign-up.',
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
    canonical: 'https://qrendless.pro/qr-scanner',
    languages: {
      'en': 'https://qrendless.pro/qr-scanner',
      'x-default': 'https://qrendless.pro/qr-scanner',
    },
  },
  openGraph: {
    title: 'Free QR Code+Barcode Scanner — 13+ Formats, Camera, Bulk Scan | QREndlessPro',
    description:
      'Scan QR codes & barcodes from images or camera. 13+ formats — EAN, UPC, Code 128, Data Matrix. Bulk scan, CSV export, PII masking. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-scanner',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code+Barcode Scanner — 13+ Formats, Camera, Bulk Scan | QREndlessPro',
    description:
      'Scan QR codes & barcodes from images or camera. 13+ formats — EAN, UPC, Code 128, Data Matrix. Bulk scan, CSV export, PII masking. Free, no sign-up.',
  },
};

export default function QRScannerPage() {
  return <AppPage initialMode="scanner" />;
}
