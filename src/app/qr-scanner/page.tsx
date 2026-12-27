/**
 * QR Scanner Route — /qr-scanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Scanner tool.
 * Renders the shared AppPage shell with initialMode="scanner" so the correct
 * tool activates immediately on direct URL access.
 *
 * SEO: Includes server-rendered <h1> + unique content so Googlebot sees
 * unique body content per URL (not just an empty SPA shell).
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import QRToolLanding from '@/components/qr/QRToolLanding';

export const metadata: Metadata = {
  title: 'QR Code Scanner Online — Free Camera & Image Scanner',
  description:
    'Free QR code scanner online — scan QR & barcodes from camera or image. 13+ formats, bulk scan, CSV export, PII masking. No app, no sign-up, browser-based.',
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
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://qrendless.pro/qr-scanner/',
    languages: {
      'en': 'https://qrendless.pro/qr-scanner/',
      'x-default': 'https://qrendless.pro/qr-scanner/',
    },
  },
  openGraph: {
    title: 'QR Code Scanner Online — Free Camera & Image Scanner',
    description:
      'Free QR code scanner online — scan QR & barcodes from camera or image. 13+ formats, bulk scan, CSV export, PII masking. No app, no sign-up, browser-based.',
    url: 'https://qrendless.pro/qr-scanner/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QR Code Scanner — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Scanner Online — Free Camera & Image Scanner',
    description:
      'Free QR code scanner online — scan QR & barcodes from camera or image. 13+ formats, bulk scan, CSV export, PII masking. No app, no sign-up, browser-based.',
    images: ['/og-image.jpg'],
  },
};

export default function QRScannerPage() {
  return (
    <>
      <AppPageShell initialMode="scanner" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/qr-scanner/"
        h1="QR Code Scanner Online — Free Camera & Image Scanner"
        description="Scan QR codes & barcodes directly from your camera or upload images. Supports 13+ barcode formats including QR, EAN-13, UPC-A, Code 128, Data Matrix & Aztec. Bulk scan, CSV export, PII masking — all free, no app needed, 100% browser-based."
        features={[
          'Camera scanning',
          'Image upload',
          '13+ barcode formats',
          'Bulk scan',
          'CSV export',
          'PII masking',
        ]}
        useCases={[
          'Retail inventory',
          'Event check-in',
          'Product verification',
          'Warehouse scanning',
          'Ticket validation',
          'Asset tracking',
        ]}
      />
      <QRToolLanding initialMode="scanner" />
    </>
  );
}
