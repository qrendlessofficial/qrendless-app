import type { Metadata } from 'next';
import PdfAnnotateClient from './PdfAnnotateClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('PDF Annotate — Highlight, Draw & Notes on a PDF'),
  description: buildSeoDescription(
    'Highlight, draw, and add sticky notes on any PDF — marks are flattened into the pages. Free, private, 100% browser-based — nothing is uploaded.'
  ),
  keywords: [
    'pdf annotator',
    'annotate pdf online',
    'add notes to pdf',
    'highlight pdf online',
    'draw on pdf',
    'pdf drawing tool',
    'pdf sticky notes',
    'pdf markup tool',
    'flatten annotations pdf',
    'free pdf markup',
    'browser-based pdf annotator',
    'add comments to pdf',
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
    canonical: 'https://qrendless.pro/pdf-annotate/',
    languages: {
      en: 'https://qrendless.pro/pdf-annotate/',
      'x-default': 'https://qrendless.pro/pdf-annotate/',
    },
  },
  openGraph: {
    title: buildSeoTitle('PDF Annotate — Highlight, Draw & Notes on a PDF'),
    description: buildSeoDescription(
      'Highlight, draw, and add sticky notes on any PDF — marks are flattened into the pages. Free, private, 100% browser-based.'
    ),
    url: 'https://qrendless.pro/pdf-annotate/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'PDF Annotate — Highlight, Draw & Notes on a PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('PDF Annotate — Highlight, Draw & Notes on a PDF'),
    description: buildSeoDescription(
      'Highlight, draw, and add sticky notes on any PDF — marks are flattened into the pages. 100% browser-based.'
    ),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Annotate',
  description:
    'Free online PDF annotator. Highlight areas, draw rectangles, ellipses, lines and arrows, sketch freehand ink, and add sticky note text on any PDF. Marks are flattened into the page content as real vector graphics so they show in every PDF reader. 100% browser-based using pdf.js and pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-annotate/',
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
    'Highlight areas with a translucent fill',
    'Draw rectangle and ellipse outlines',
    'Add straight lines and arrows',
    'Sketch freehand ink with mouse, finger, or stylus',
    'Place sticky notes with wrapped text',
    'Five colors: yellow, red, green, blue, black',
    'Adjustable stroke width, highlight opacity, and note text size',
    'Undo the last mark or clear the whole page',
    'Marks flattened into the pages — visible in every PDF reader',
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
      name: 'Is the PDF annotate tool free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, it is 100% free with no signup and no watermark. Your PDF never leaves your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the marks flattened into the PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Marks are drawn straight into the page content as vector graphics and text, so they show in every PDF reader and print exactly as you drew them. They are not movable comment annotations.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I undo marks before download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Nothing is written into the file until you click "Apply Marks & Download". "Undo" removes the last mark on the current page and "Clear page" removes all of them, so you can redraw as often as you like.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it work on scanned PDFs?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Scanned pages render as images and your marks are drawn on top of them. Highlights sit over the scan, so they work the same way as on text pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it work on mobile?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Draw with your finger or a stylus — the canvas ignores accidental scroll while you draw. Open the Settings pill to pick tools and colors, then apply and download as usual.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Annotate', item: 'https://qrendless.pro/pdf-annotate/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'PDF Annotate — Highlight, Draw & Notes on a PDF',
  description:
    'Highlight, draw, and add sticky notes on any PDF — marks are flattened into the pages. Free, private, 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfAnnotatePage() {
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
      <PdfAnnotateClient />
    </>
  );
}
