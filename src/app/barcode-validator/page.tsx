import type { Metadata } from 'next';
import BarcodeValidatorClient from './BarcodeValidatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Validator — Validate GTIN, EAN, UPC, ISBN, SSCC | QREndless'),
  description: buildSeoDescription('Free online barcode validator. Validate any GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, or ISSN-8 barcode. Real mod-10 and mod-11 check-digit verification, format + character-set checks. 100% browser-based, no signup, unlimited.'),
  keywords: [
    'barcode validator',
    'validate barcode online',
    'GTIN validator',
    'EAN-13 validator',
    'EAN-8 validator',
    'UPC-A validator',
    'ISBN check digit validator',
    'ISBN-10 validator',
    'ISSN-8 validator',
    'SSCC-18 validator',
    'barcode check digit verifier',
    'barcode format validation',
    'barcode verifier online',
    'validate GTIN-14',
    'validate ITF-14',
    'GS1 barcode check',
    'free barcode validator',
    'barcode integrity check',
    'how to validate a barcode online',
    'ean 13 checksum validator',
    'upc a check digit validator',
    'isbn 10 validator with x',
    'isbn 13 validator online free',
    'gtin 14 validator online',
    'sscc 18 check digit validator',
    'barcode checksum checker online',
    'is my barcode valid',
    'barcode validity check free',
    'barcode integrity checker',
    'ean 8 validator online',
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
    canonical: 'https://qrendless.pro/barcode-validator/',
    languages: {
      en: 'https://qrendless.pro/barcode-validator/',
      'x-default': 'https://qrendless.pro/barcode-validator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Validator — Validate GTIN, EAN, UPC, ISBN, SSCC | QREndless'),
    description: buildSeoDescription('Validate any GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, or ISSN-8 barcode. Real mod-10 + mod-11 check-digit math, 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/barcode-validator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Validator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Validator — Validate GTIN, EAN, UPC, ISBN, SSCC | QREndless'),
    description: buildSeoDescription('Validate any barcode instantly. 8 formats (GTIN, EAN, UPC, ISBN, ISSN, SSCC). Real mod-10 + mod-11 math. 100% browser-based, free, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode validator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Validate unlimited barcodes free forever — for personal, commercial, or enterprise use. The validator runs entirely in your browser, so there is no server cost to pass on to you.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode formats does it validate?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Eight formats: GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. The auto-detect mode picks the right algorithm based on length and content. For SSCC-18, the optional GS1 AI(00) prefix is stripped automatically before validation.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the mod-10 algorithm?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Mod-10 (also called the GS1 GTIN algorithm) is used by every GTIN-family barcode: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10 — a single digit 0-9 that makes the full barcode mathematically self-validating.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the mod-11 algorithm?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Mod-11 is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the Roman numeral "X". If the result is 11, the check digit is 0.',
      },
    },
    {
      '@type': 'Question',
      name: "Why does ISBN-10 use 'X' as a check digit?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". ISBN-10 codes ending in X are perfectly valid — they just mean the math produced a 10 for that position. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does a valid check digit mean the barcode is real?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "No. A valid check digit only means the barcode is mathematically well-formed — the last digit matches what the algorithm predicts given the previous digits. It does NOT guarantee the barcode is actually assigned to a real product. Use the Barcode Lookup tool to verify a barcode is actually in use, or the GS1 Prefix Lookup tool to identify the country/region of the issuing organization.",
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All validation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The barcodes you validate never leave your device. You can use this tool offline once the page is loaded.',
      },
    },
    {
      '@type': 'Question',
      name: 'How accurate is the validator?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users' Manual. Every verdict is the exact mathematical result of the standard algorithm. The validator is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), the Wikipedia UPC-A article sample (036000291452), the Wikipedia ISBN-10 article sample (0306406152), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).",
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Validator',
  description:
    'Free online barcode validator. Validate any GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, or ISSN-8 barcode. Real mod-10 and mod-11 check-digit verification, format + character-set checks. 100% browser-based, no signup, no rate limit.',
  url: 'https://qrendless.pro/barcode-validator/',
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
    { '@type': 'ListItem', position: 2, name: 'Barcode Validator', item: 'https://qrendless.pro/barcode-validator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-validator.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-validator.png',
  name: 'Barcode Validator Illustration',
  description: 'Free online barcode validator checking EAN-13 validity with green checkmark stamp — instant UPC-A, ISBN, GTIN, SSCC checksum checker.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeValidatorPage() {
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
      <BarcodeValidatorClient />
    </>
  );
}
