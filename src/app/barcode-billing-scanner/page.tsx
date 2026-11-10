import type { Metadata } from 'next';
import ContentPageShell from '@/components/shared/ContentPageShell';
import BillingLandingPage from '@/components/billing/BillingLandingPage';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Billing Scanner — UPI QR & Receipts'),
  description: buildSeoDescription(
    'Free barcode billing scanner. Scan barcodes to build a cart, accept cash or UPI Scan-to-Pay, and print 80mm receipts — 100% private, in your browser.'
  ),
  keywords: [
    'barcode billing scanner',
    'barcode billing scanner online',
    'barcode billing app',
    'billing scanner app',
    'billing app online',
    'free billing pos app',
    'pos system online free',
    'billing software free',
    'barcode cart pos',
    'upi scan to pay qr',
    'thermal receipt printer online',
    'point of sale browser',
    'retail billing tool',
    'kirana store billing app',
    'offline billing app',
    'product management pos',
    'shop billing terminal',
    'qrendless billing app',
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
    canonical: 'https://qrendless.pro/barcode-billing-scanner/',
    languages: {
      en: 'https://qrendless.pro/barcode-billing-scanner/',
      'x-default': 'https://qrendless.pro/barcode-billing-scanner/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Billing Scanner — UPI QR & Receipts'),
    description: buildSeoDescription(
      'Free browser-based barcode billing scanner: barcode scanning, cart & checkout, product management, shop details, UPI Scan-to-Pay QR and printable receipts. Offline-first, private.'
    ),
    url: 'https://qrendless.pro/barcode-billing-scanner/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Barcode Billing Scanner — POS Cart, UPI QR & Receipts | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Billing Scanner — UPI QR & Receipts'),
    description: buildSeoDescription(
      'Scan barcodes, build a cart, accept cash or UPI, print 80mm receipts — 100% browser-based barcode billing scanner.'
    ),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Billing Scanner',
  alternateName: 'Billing POS App',
  description:
    'Free online barcode billing scanner. Scan product barcodes with your camera to build a cart, adjust quantities, accept cash or generate a UPI Scan-to-Pay QR for the exact total, and print 80mm thermal-style receipts. Manage products and shop details with full offline persistence in your browser — 100% browser-based, no signup, no server uploads.',
  url: 'https://qrendless.pro/barcode-billing-scanner/',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Camera barcode scanning with manual entry fallback',
    'Live cart with quantity merge and per-line totals',
    'Cash checkout and UPI Scan-to-Pay QR (upi://)',
    '80mm thermal-style receipt printing',
    'Product management with add, edit and delete',
    'Shop details profile printed on receipts',
    'Offline-first local storage — no server uploads',
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Barcode Billing Scanner',
      item: 'https://qrendless.pro/barcode-billing-scanner/',
    },
  ],
};

export default function BarcodeBillingScannerPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ContentPageShell>
        {/* Screen-reader-only page heading (same outline as the barcode-enhancer
            page); the visible hero in BillingLandingPage renders an <h2>. */}
        <h1 className="sr-only">
          Free Barcode Billing Scanner — POS Cart, UPI QR &amp; Receipts
        </h1>
        <BillingLandingPage />
      </ContentPageShell>
    </>
  );
}
