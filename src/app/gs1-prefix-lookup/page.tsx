import type { Metadata } from 'next';
import { Suspense } from 'react';
import GS1PrefixLookupClient from './GS1PrefixLookupClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free GS1 Prefix Lookup — Identify Barcode Country & Company'),
  description: buildSeoDescription('Free online GS1 prefix lookup. Enter any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode to instantly identify the country/region and GS1 Member Organization that issued its prefix. 250+ real GS1 prefix ranges. 100% browser-based, no signup, no API, no rate limit.'),
  keywords: [
    'gs1 prefix lookup',
    'barcode country lookup',
    'barcode prefix identifier',
    'ean country code',
    'upc prefix lookup',
    'where is this barcode from',
    'barcode origin lookup',
    'gs1 member organization',
    'ean-13 country',
    'upc-a country',
    'isbn-13 bookland',
    'gtin-14 prefix',
    'sscc-18 prefix',
    'ean prefix identifier',
    'barcode first 3 digits',
    'gs1 prefix list',
    'barcode region lookup',
    'free barcode country tool',
    'ean 13 country code lookup',
    'barcode 690 country',
    'barcode 544 country',
    'barcode prefix 000 019 usa',
    'gs1 company prefix database',
    'barcode country of origin lookup',
    'ean prefix list by country',
    'gs1 prefix 978 bookland',
    'barcode prefix 977 issn',
    'barcode first 3 digits country',
    'gs1 member organization search',
    'barcode region identifier',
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
    canonical: 'https://qrendless.pro/gs1-prefix-lookup/',
    languages: {
      en: 'https://qrendless.pro/gs1-prefix-lookup/',
      'x-default': 'https://qrendless.pro/gs1-prefix-lookup/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free GS1 Prefix Lookup — Identify Barcode Country & Company'),
    description: buildSeoDescription('Enter any barcode (EAN-13, UPC-A, ISBN-13, GTIN-14, SSCC-18) to instantly identify the country/region and GS1 Member Organization that issued its prefix. 250+ real GS1 prefix ranges. 100% browser-based, free, no signup.'),
    url: 'https://qrendless.pro/gs1-prefix-lookup/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free GS1 Prefix Lookup — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free GS1 Prefix Lookup — Identify Barcode Country & Company'),
    description: buildSeoDescription('Enter any barcode to identify its country/region and GS1 Member Organization. 250+ real prefix ranges, 100% browser-based, free.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the GS1 prefix lookup tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Look up unlimited barcodes free forever — for personal, commercial, or enterprise use. The full 250+ entry GS1 prefix table is embedded in the page bundle and all lookups happen in your browser, so there is no server cost to pass on to you.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is a GS1 prefix?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The first 3 digits of any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode identify the GS1 Member Organization that issued the company prefix — i.e., the country/region of registration. For example, prefix 300-379 is GS1 France, prefix 000-019 is GS1 US, prefix 690-699 is GS1 China, and prefix 978 is reserved for ISBN-13 books under the International ISBN Agency.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the prefix tell me where the product was manufactured?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The prefix identifies the country/region of the brand owner that registered the barcode, NOT the country of manufacture. A barcode with a US prefix (000-019) can belong to a product made in China — the prefix tells you who registered it, not where it was made. The GS1 prefix only identifies the issuing Member Organization of the company prefix, not the country of production or the country of the brand owner\'s corporate headquarters.',
      },
    },
    {
      '@type': 'Question',
      name: 'What are the Bookland prefixes (978 and 979)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Prefix 978 is reserved for ISBN-13 books under the International ISBN Agency. Prefix 979 covers both ISBN-13 books (979-1 to 979-9) and ISMN music scores (979-0). When the ISBN-13 system was introduced in 2007, every existing ISBN-10 was converted to ISBN-13 by prepending the digit 978 (the Bookland prefix) and recalculating the check digit. Once the 978 prefix space is exhausted, new ISBNs will be issued under 979.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is prefix 977?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Prefix 977 is reserved for ISSN (International Standard Serial Number) — periodicals, journals, magazines, and newspapers. The ISSN system is administered by the ISSN International Centre in Paris. An ISSN-13 barcode starts with 977, followed by the 7-digit ISSN payload, then a 2-digit price/supplement code, then a mod-10 check digit.',
      },
    },
    {
      '@type': 'Question',
      name: 'What are the in-store prefixes (020-029 and 200-299)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'These prefixes are reserved for in-store variable-measure products inside a single retail store — they are not unique to a brand and should not be used for products sold across multiple retailers. A grocer might use prefix 020-029 for loose produce weighed at the checkout (e.g., 0210000001239 might encode bananas at $0.99/lb in one store\'s pricing system). The same barcode at a different store would mean something completely different.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The entire 250+ entry GS1 prefix table is embedded in the page\'s JavaScript bundle (~5 KB). All lookups happen in your browser — no data is sent to any server. We do not log, track, or store the barcodes you search. Everything runs locally in your browser once the page has loaded.',
      },
    },
    {
      '@type': 'Question',
      name: 'How accurate is the prefix data?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '100%. The prefix ranges are sourced from the official GS1 prefix allocation table published by GS1 Global Office (gs1.org/standards/id-keys/company-prefix). The data is public domain and freely reusable. The 250+ entry table covers every assigned 000-999 3-digit prefix, including reserved ranges, special-administered ranges (GS1 Global Office), Bookland (978/979), ISSN (977), coupon ranges (981-989, 991-999), and refund receipts (980).',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'GS1 Prefix Lookup',
  description:
    'Free online GS1 prefix lookup. Enter any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode to instantly identify the country/region and GS1 Member Organization that issued its prefix. 250+ real GS1 prefix ranges. 100% browser-based, no signup, no API, no rate limit.',
  url: 'https://qrendless.pro/gs1-prefix-lookup/',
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
    { '@type': 'ListItem', position: 2, name: 'GS1 Prefix Lookup', item: 'https://qrendless.pro/gs1-prefix-lookup/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/gs1-prefix-lookup.png',
  url: 'https://qrendless.pro/images/barcode-tools/gs1-prefix-lookup.png',
  name: 'GS1 Prefix Lookup World Map Illustration',
  description: 'Free online GS1 prefix lookup tool showing a world map with barcode prefix regions highlighted by country — instant EAN-13 country code identifier.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function GS1PrefixLookupPage() {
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
      {/* Suspense boundary required: GS1PrefixLookupClient reads ?barcode= via useSearchParams */}
      <Suspense fallback={null}>
        <GS1PrefixLookupClient />
      </Suspense>
    </>
  );
}
