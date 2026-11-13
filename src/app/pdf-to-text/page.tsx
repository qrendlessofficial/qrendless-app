import type { Metadata } from 'next';
import PdfToTextClient from './PdfToTextClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF to Text Converter Online — Extract Plain Text'),
  description: buildSeoDescription('Extract plain text from any PDF, page by page or as one block. Add page markers, pick a separator, preview everything, then copy or download a .txt file. 100% browser-based, no signup.'),
  keywords: [
    'pdf to text',
    'extract text from pdf',
    'pdf text extractor',
    'pdf to txt',
    'convert pdf to text',
    'pdf to text converter',
    'pdf text extraction',
    'get text out of pdf',
    'pdf to plain text',
    'copy text from pdf',
    'pdf to text online free',
    'browser pdf text extractor',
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
    canonical: 'https://qrendless.pro/pdf-to-text/',
    languages: {
      en: 'https://qrendless.pro/pdf-to-text/',
      'x-default': 'https://qrendless.pro/pdf-to-text/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF to Text Converter Online — Extract Plain Text'),
    description: buildSeoDescription('Extract plain text from any PDF. Page markers, separators, live preview, copy or download as .txt. 100% browser-based, no upload, no signup.'),
    url: 'https://qrendless.pro/pdf-to-text/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF to Text Converter — Extract Plain Text | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF to Text Converter Online — Extract Plain Text'),
    description: buildSeoDescription('Extract plain text from any PDF, page by page. Copy or download as .txt. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF to Text',
  description:
    'Free online PDF to text converter. Extracts clean plain text from every page of a PDF, with optional page markers and three separator styles. Live preview, one-click copy, and .txt download. 100% browser-based using pdf.js — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-to-text/',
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
    'Extract plain text from every page',
    'Optional page markers for long documents',
    'Three separator styles: blank line, dashed line, none',
    'Live scrollable text preview',
    'Word, character, and page statistics',
    'One-click copy of the full text',
    'Download the result as a .txt file',
    'Scanned PDFs detected with a clear OCR hint',
    '100% browser-based using pdf.js',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF to Text tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is the text extracted?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool reads each page\'s text layer with pdf.js inside your browser and joins the pieces into clean plain text. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does my PDF show no text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scanned PDFs are pictures of text rather than real text, so there is nothing to extract. Run the PDF through the OCR tool first to add a text layer, then extract.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are page markers required?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Turn them off for a single continuous block of text. Turn them on to keep track of where each page starts — useful for citations and proofreading.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Extraction runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF to Text', item: 'https://qrendless.pro/pdf-to-text/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF to Text Converter — Extract Plain Text',
  description:
    'Extract plain text from any PDF. Page markers, separators, live preview, copy or download as .txt. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfToTextPage() {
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
      <PdfToTextClient />
    </>
  );
}
