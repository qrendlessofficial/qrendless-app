import type { Metadata } from 'next';
import { Suspense } from 'react';
import BarcodeLookupClient from './BarcodeLookupClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Lookup — UPC, EAN, ISBN Product Search'),
  description: buildSeoDescription('Free barcode lookup tool. Enter any UPC, EAN, or ISBN barcode number to instantly fetch product details from OpenFoodFacts (food & grocery) and Open Library (books). Name, brand, category, image, ingredients, authors. 100% browser-based, no signup.'),
  keywords: [
    'barcode lookup',
    'UPC lookup',
    'EAN lookup',
    'product search by barcode',
    'barcode database',
    'barcode to product',
    'GTIN lookup',
    'ISBN lookup',
    'find product by barcode',
    'barcode information',
    'barcode search',
    'what product is this barcode',
    'barcode lookup product information',
    'ean 13 product search online',
    'upc product lookup free',
    'barcode to product database',
    'scan barcode find product',
    'open food facts barcode search',
    'barcode product information api',
    'ean search product details',
    'isbn book lookup by barcode',
    'barcode lookup nutritional info',
    'product info from barcode number',
    'free barcode product search',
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
    canonical: 'https://qrendless.pro/barcode-lookup/',
    languages: {
      en: 'https://qrendless.pro/barcode-lookup/',
      'x-default': 'https://qrendless.pro/barcode-lookup/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Lookup — UPC, EAN, ISBN Product Search'),
    description: buildSeoDescription('Enter any UPC, EAN, or ISBN barcode to instantly fetch product details — name, brand, category, image, ingredients. 100% browser-based, free.'),
    url: 'https://qrendless.pro/barcode-lookup/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Lookup — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Lookup — UPC, EAN, ISBN Product Search'),
    description: buildSeoDescription('Look up any UPC, EAN, or ISBN barcode. Fetch product details from OpenFoodFacts. Free, browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode lookup tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Look up unlimited barcodes free forever. The tool queries the OpenFoodFacts public database directly from your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode formats does the lookup support?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'UPC-A (12-digit), UPC-E, EAN-13 (13-digit), EAN-8, and ISBN-13 (978/979 prefix). Any GTIN-8 / GTIN-12 / GTIN-13 numeric barcode can be looked up. The tool cleans dashes and spaces automatically.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where does the product data come from?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Two public, free databases. Food, grocery, and supplement products come from OpenFoodFacts (world.openfoodfacts.org). Books identified by ISBN-13 (978/979 prefix) come from the Open Library (openlibrary.org). Both are queried directly from your browser, so there is no server in the middle and your barcode never leaves your device except for those public queries.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does my barcode return "no product found"?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'OpenFoodFacts focuses on food, grocery, and supplement products. Non-food items (electronics, clothing, hardware) are usually not in the database. For books, enter the 13-digit ISBN-13 (starting 978 or 979) — the tool automatically routes book lookups to Open Library. For other items, search the same barcode on Amazon or Google Shopping.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I look up barcodes in bulk?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'This tool is designed for single lookups, but the last 25 barcodes are kept as a clickable history so you can re-view results without re-querying. History persists in your browser localStorage across page reloads, and you can export the entire history as a CSV file with one click. For batch barcode generation or scanning, try our Bulk Barcode Generator or Barcode Scanner.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The lookup requests go directly from your browser to world.openfoodfacts.org and openlibrary.org. We do not proxy or log your queries. Your recent lookup history (last 25 entries) is stored only in your own browser localStorage — never sent to our server. No tracking, no analytics on the barcode you searched.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Lookup',
  description:
    'Free online barcode lookup tool. Enter a UPC, EAN, or ISBN barcode number to fetch product details — name, brand, category, image, ingredients — from the OpenFoodFacts database. 100% browser-based.',
  url: 'https://qrendless.pro/barcode-lookup/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Lookup', item: 'https://qrendless.pro/barcode-lookup/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-lookup.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-lookup.png',
  name: 'Barcode Lookup Illustration',
  description: 'Free barcode lookup tool finding product information from EAN-13, UPC-A, ISBN — OpenFoodFacts and Open Library database search online.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeLookupPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }}
      />
      {/* Suspense boundary required: BarcodeLookupClient reads ?barcode= via useSearchParams */}
      <Suspense fallback={null}>
        <BarcodeLookupClient />
      </Suspense>
    </>
  );
}
