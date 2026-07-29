export const runtime = 'edge';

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
  title: 'Free QR Code & Barcode Scanner — 13+ Formats, Camera & Bulk | QREndlessPro',
  description:
    'Scan QR codes and barcodes from images or camera. 13+ formats, bulk scanning, CSV export, PII masking. 100% browser-based, free, no sign-up.',
  keywords: [
    'QR code scanner',
    'barcode scanner',
    'scan QR code from image',
    'camera QR scanner',
    'bulk barcode scanner',
    'online QR reader',
    'free barcode reader',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-scanner',
  },
  openGraph: {
    title: 'Free QR Code & Barcode Scanner — 13+ Formats | QREndlessPro',
    description:
      'Scan QR codes and barcodes from images or camera. 13+ formats, bulk scanning, CSV export, PII masking. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-scanner',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code & Barcode Scanner | QREndlessPro',
    description:
      'Scan QR codes and barcodes from images or camera. 13+ formats. Free, no sign-up.',
  },
};

export default function QRScannerPage() {
  return <AppPage initialMode="scanner" />;
}
