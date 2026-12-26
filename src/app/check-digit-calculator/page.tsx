import type { Metadata } from 'next';
import { Suspense } from 'react';
import CheckDigitCalculatorClient from './CheckDigitCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Check Digit Calculator — GTIN, EAN, UPC, ISBN, ISSN, SSCC'),
  description: buildSeoDescription('Free online barcode check digit calculator. Enter the first N-1 digits and get the check digit instantly. Supports GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. Pure JavaScript mod-10 and mod-11 algorithms. Auto-detect, copy buttons, no signup, no rate limit.'),
  keywords: [
    'barcode check digit calculator',
    'GTIN check digit',
    'EAN-13 check digit',
    'EAN-8 check digit',
    'UPC check digit calculator',
    'ISBN check digit',
    'ISBN-10 check digit X',
    'ISBN-13 check digit',
    'ISSN check digit',
    'SSCC-18 check digit',
    'GTIN-14 check digit',
    'ITF-14 check digit',
    'mod-10 calculator',
    'mod-11 calculator',
    'GS1 check digit calculator',
    'barcode last digit calculator',
    'free barcode check digit tool',
    'compute check digit online',
    'how to calculate barcode check digit',
    'ean 13 check digit formula',
    'upc check digit calculation',
    'isbn 10 check digit calculator with x',
    'isbn 13 check digit validator',
    'issn 8 check digit verification',
    'gtin 14 check digit generator',
    'sscc 18 check digit online',
    'gs1 mod 10 algorithm calculator',
    'mod 11 algorithm for isbn',
    'barcode last digit calculator free',
    'barcode checksum calculator online',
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
    canonical: 'https://qrendless.pro/check-digit-calculator/',
    languages: {
      en: 'https://qrendless.pro/check-digit-calculator/',
      'x-default': 'https://qrendless.pro/check-digit-calculator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Check Digit Calculator — GTIN, EAN, UPC, ISBN, ISSN, SSCC'),
    description: buildSeoDescription('Compute the check digit (last digit) of any barcode instantly. Supports GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. Pure JS mod-10 + mod-11.'),
    url: 'https://qrendless.pro/check-digit-calculator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Check Digit Calculator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Check Digit Calculator — GTIN, EAN, UPC, ISBN, ISSN, SSCC'),
    description: buildSeoDescription('Enter the first N-1 digits, get the check digit instantly. 8 barcode formats, mod-10 + mod-11, auto-detect. Free, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the check digit calculator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Compute unlimited check digits free forever — for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode formats does the check digit calculator support?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Eight formats: GTIN-8 / EAN-8 (7 payload digits), GTIN-12 / UPC-A (11 payload digits), GTIN-13 / EAN-13 / ISBN-13 / ISSN-13 (12 payload digits), GTIN-14 / ITF-14 (13 payload digits), SSCC-18 (17 payload digits), ISBN-10 (9 payload digits), and ISSN-8 (7 payload digits). The auto-detect mode picks the right format based on the length of your payload.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the mod-10 algorithm?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The mod-10 (also called GS1 or Luhn-style) algorithm is used for all GTIN-family barcodes: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (the digit immediately to the left of the check digit position) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10. This produces a single digit 0-9 that makes the full barcode mathematically self-validating.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the mod-11 algorithm?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The mod-11 algorithm is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the letter "X". If the result is 11, the check digit is 0.',
      },
    },
    {
      '@type': 'Question',
      name: "Why does ISBN-10 use 'X' as a check digit?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". This is why some ISBN-10 codes end in "X" instead of a digit. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data private when I use the check digit calculator?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All computation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The digits you type never leave your device. Everything runs locally in your browser once the page is loaded.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use the check digit calculator for commercial purposes?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool is free for any commercial use. No attribution required. Compute check digits for product packaging, shipping labels, book ISBNs, periodical ISSNs, pallet SSCCs, or any other business use — unlimited, forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How accurate is the check digit calculator?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users\' Manual. Every output is the exact mathematical result of the standard algorithm. The tool is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Check Digit Calculator',
  description:
    'Free online barcode check digit calculator. Enter the first N-1 digits of any barcode and get the check digit instantly. Supports GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. Pure JavaScript mod-10 and mod-11 algorithms. Auto-detect, copy buttons, no signup, no rate limit.',
  url: 'https://qrendless.pro/check-digit-calculator/',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Check Digit Calculator', item: 'https://qrendless.pro/check-digit-calculator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/check-digit-calculator.png',
  url: 'https://qrendless.pro/images/barcode-tools/check-digit-calculator.png',
  name: 'Barcode Check Digit Calculator Illustration',
  description: 'Free online barcode check digit calculator computing the mod-10 check digit of an EAN-13 barcode — supports GTIN, EAN, UPC, ISBN, ISSN, SSCC.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function CheckDigitCalculatorPage() {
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
      {/* Suspense boundary required: CheckDigitCalculatorClient reads ?payload= via useSearchParams */}
      <Suspense fallback={null}>
        <CheckDigitCalculatorClient />
      </Suspense>
    </>
  );
}
