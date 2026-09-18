import type { Metadata } from 'next';
import BarcodeLookupClient from './BarcodeLookupClient';

export const metadata: Metadata = {
  title: 'Free Barcode Lookup — UPC, EAN, ISBN Product Search | QREndlessPro',
  description:
    'Free barcode lookup tool. Enter any UPC, EAN, or ISBN barcode number to instantly fetch product details from the OpenFoodFacts database — name, brand, category, image, ingredients. 100% browser-based, no signup.',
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
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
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
    title: 'Free Barcode Lookup — UPC, EAN, ISBN Product Search | QREndlessPro',
    description:
      'Enter any UPC, EAN, or ISBN barcode to instantly fetch product details — name, brand, category, image, ingredients. 100% browser-based, free.',
    url: 'https://qrendless.pro/barcode-lookup/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Free Barcode Lookup — QREndlessPro' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Barcode Lookup — UPC, EAN, ISBN Product Search | QREndlessPro',
    description: 'Look up any UPC, EAN, or ISBN barcode. Fetch product details from OpenFoodFacts. Free, browser-based.',
    images: ['/og-image.png'],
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
        text: 'OpenFoodFacts — a free, open database of food products from around the world. The lookup hits their public REST API directly from your browser, so there is no server in the middle and your barcode never leaves your device except for the OpenFoodFacts query itself.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does my barcode return "no product found"?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'OpenFoodFacts focuses on food and grocery products. Non-food items (electronics, books without ISBN food entries, industrial parts) are usually not in the database. Try the ISBN Lookup for books or search a UPC on a retail database like Amazon or Google Shopping.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I look up barcodes in bulk?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'This tool is designed for single lookups, but you can keep entering new barcodes — the last 10 lookups are stored as a clickable history so you can re-view results without re-querying.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The lookup request goes directly from your browser to world.openfoodfacts.org. We do not proxy or log your queries. No tracking, no analytics on the barcode you searched.',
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
  publisher: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Lookup', item: 'https://qrendless.pro/barcode-lookup/' },
  ],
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
      <BarcodeLookupClient />
    </>
  );
}
