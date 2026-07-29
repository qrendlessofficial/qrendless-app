export const runtime = 'edge';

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
  title: 'Free Bulk QR Code Generator — Print-Ready Grids & Labels | QREndlessPro',
  description:
    'Generate 5,000+ QR codes instantly. Print Grid PDFs, custom labels, UTM sequencer, CSV import. 100% free, no watermarks, browser-based.',
  keywords: [
    'bulk QR code generator',
    'batch QR maker',
    'QR code grid PDF',
    'print QR codes',
    'QR code labels',
    'multiple QR code generator',
    'CSV QR code generator',
    'mass QR code creator',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/bulk-qr',
  },
  openGraph: {
    title: 'Free Bulk QR Code Generator — Print-Ready Grids & Labels | QREndlessPro',
    description:
      'Generate 5,000+ QR codes instantly. Print Grid PDFs, custom labels, CSV import. Free, no watermarks.',
    url: 'https://qrendless.pro/bulk-qr',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Bulk QR Code Generator | QREndlessPro',
    description:
      'Generate 5,000+ QR codes instantly. Print Grid PDFs, custom labels. Free, no watermarks.',
  },
};

export default function BulkQRPage() {
  return <AppPage initialMode="bulk" />;
}
