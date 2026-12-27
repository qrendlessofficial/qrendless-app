/**
 * Bulk QR Route — /bulk-qr
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the Bulk QR Generator.
 * Renders the shared AppPage shell with initialMode="bulk" so the correct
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
  title: 'Bulk QR Code Generator — 5,000+ Codes, CSV, Free Online',
  description:
    'Free bulk QR code generator online — create 5,000+ codes from CSV. Print-ready Grid PDFs, sequential numbering, ZIP download. No sign-up required.',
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
    canonical: 'https://qrendless.pro/bulk-qr/',
    languages: {
      'en': 'https://qrendless.pro/bulk-qr/',
      'x-default': 'https://qrendless.pro/bulk-qr/',
    },
  },
  openGraph: {
    title: 'Bulk QR Code Generator — 5,000+ Codes, CSV, Free Online',
    description:
      'Free bulk QR code generator online — create 5,000+ codes from CSV. Print-ready Grid PDFs, sequential numbering, ZIP download. No sign-up required.',
    url: 'https://qrendless.pro/bulk-qr/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Bulk QR Code Generator — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bulk QR Code Generator — 5,000+ Codes, CSV, Free Online',
    description:
      'Free bulk QR code generator online — create 5,000+ codes from CSV. Print-ready Grid PDFs, sequential numbering, ZIP download. No sign-up required.',
    images: ['/og-image.jpg'],
  },
};

export default function BulkQRPage() {
  return (
    <>
      <AppPageShell initialMode="bulk" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/bulk-qr/"
        h1="Bulk QR Code Generator — 5,000+ Codes, CSV, Free Online"
        description="Generate up to 5,000 QR codes at once from CSV data or sequential numbering. Print-ready Grid PDFs with labels, sticker layouts, and ZIP download. Perfect for restaurants, hotels, real estate & marketing — free & browser-based."
        features={[
          '5,000+ codes at once',
          'CSV import',
          'Sequential numbering',
          'Grid PDF layout',
          'Sticker labels',
          'ZIP download',
        ]}
        useCases={[
          'Restaurant tables',
          'Hotel rooms',
          'Real estate listings',
          'Marketing campaigns',
          'Event tickets',
          'Product packaging',
        ]}
      />
      <QRToolLanding initialMode="bulk" hiddenInitially />
    </>
  );
}
