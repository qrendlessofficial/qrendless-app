import type { Metadata } from 'next';
import PdfGrayscaleClient from './PdfGrayscaleClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Grayscale Converter Online — Color to Black & White'),
  description: buildSeoDescription('Convert any PDF from color to grayscale in your browser. Standard, High, or Max quality, JPEG or PNG pages, convert every page or only some. Smaller files, print-ready gray. 100% browser-based, no signup, no upload.'),
  keywords: [
    'pdf grayscale converter',
    'convert pdf to grayscale',
    'pdf black and white converter',
    'make pdf grayscale',
    'pdf to black and white online',
    'gray out pdf colors',
    'monochrome pdf converter',
    'pdf color to gray',
    'print pdf in grayscale',
    'pdf grayscale online free',
    'black and white pdf maker',
    'pdf desaturate colors',
    'browser-based pdf grayscale',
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
    canonical: 'https://qrendless.pro/pdf-grayscale/',
    languages: {
      en: 'https://qrendless.pro/pdf-grayscale/',
      'x-default': 'https://qrendless.pro/pdf-grayscale/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Grayscale Converter Online — Color to Black & White'),
    description: buildSeoDescription('Convert any PDF from color to grayscale in your browser. Three quality levels, JPEG or PNG pages, all pages or only some. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-grayscale/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Grayscale Converter — Color to Black & White | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Grayscale Converter Online — Color to Black & White'),
    description: buildSeoDescription('Convert any PDF from color to grayscale in your browser. Three quality levels. 100% browser-based, no upload.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Grayscale Converter',
  description:
    'Free online PDF grayscale converter. Loads your PDF in the browser, renders each chosen page at your chosen resolution, turns every pixel gray with standard luminance weights, and rebuilds the document. Standard, High, or Max quality; JPEG or PNG pages; convert every page or only the ones you type. 100% browser-based using pdf.js and pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-grayscale/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Convert any color PDF to grayscale',
    'Standard (120 DPI), High (150 DPI), and Max (200 DPI) quality levels',
    'JPEG (smaller) or PNG (lossless) page output',
    'Convert every page or only the pages you type, like 1-5, 8',
    'Skipped pages keep their original text and vectors untouched',
    'Grayscale files are typically 50-80% smaller',
    'Print-ready gray output for black-and-white printing',
    '100% browser-based using pdf.js and pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF grayscale converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the grayscale converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser with pdf.js, renders each chosen page at your chosen resolution, turns every pixel gray using standard luminance weights, and rebuilds the page with pdf-lib. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will my text still be selectable after converting?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pages you convert become high-quality images, so their text is not selectable any more — the same trade-off professional desktop converters make. Pages you skip (leave out of the "Pages" field) keep their original text and vector content untouched.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which quality should I pick?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Standard (about 120 DPI) is fine for text documents and gives the smallest files. High (about 150 DPI) suits scans with photos. Max (about 200 DPI) is for print — bigger file, sharpest result.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why is the file smaller?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Grayscale images carry one channel instead of three, and JPEG compresses gray smoothly. Color scans typically shrink by 50-80% after conversion.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All conversion happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I convert only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Type the pages in the "Pages" field, like "1-5, 8". Converted pages become gray images; every other page is copied over unchanged with full quality.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Grayscale', item: 'https://qrendless.pro/pdf-grayscale/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Grayscale Converter — Color to Black & White',
  description:
    'Convert any PDF from color to grayscale in your browser. Standard, High, or Max quality, JPEG or PNG pages, convert every page or only some. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfGrayscalePage() {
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
      <PdfGrayscaleClient />
    </>
  );
}
