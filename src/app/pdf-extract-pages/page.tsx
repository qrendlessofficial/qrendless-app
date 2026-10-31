import type { Metadata } from 'next';
import PdfExtractPagesClient from './PdfExtractPagesClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Extract Pages Online — Extract Specific Pages from PDF | QREndless'),
  description: buildSeoDescription('Free online PDF page extractor. Pick the pages you want (1, 3, 5-7) and download a new PDF with only those pages. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf extract pages',
    'extract pages from pdf',
    'pdf page extractor',
    'extract specific pages from pdf',
    'pdf extract online',
    'free pdf extract pages',
    'pdf extract pages online',
    'pdf extract pages free',
    'pull pages from pdf',
    'pdf select pages',
    'pdf page picker',
    'extract pdf pages no signup',
    'extract pdf pages browser based',
    'extract pdf pages no watermark',
    'pdf extract pages converter',
    'pdf extract pages tool',
    'save only some pdf pages',
    'copy pdf pages to new pdf',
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
    canonical: 'https://qrendless.pro/pdf-extract-pages/',
    languages: {
      en: 'https://qrendless.pro/pdf-extract-pages/',
      'x-default': 'https://qrendless.pro/pdf-extract-pages/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Extract Pages Online — Extract Specific Pages from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page extractor. Pick the pages you want and download a new PDF with only those pages. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-extract-pages/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Extract Pages Online — Extract Specific Pages from PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Extract Pages Online — Extract Specific Pages from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page extractor. Pick the pages you want and download a new PDF with only those pages. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Extract Pages',
  description:
    'Free online PDF page extractor. Pick the pages you want (e.g. 1, 3, 5-7) and the tool builds a new PDF with only those pages, in the order you picked. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-extract-pages/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Pick single pages or ranges (e.g. 1, 3, 5-7)',
    'Build one new PDF with only the pages you pick',
    'Pages keep their original content, fonts, and images',
    'Pages are added in the order you type them',
    'Shows the page count of the source PDF',
    'Shows the page count of the new PDF before download',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Works on any PDF size',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF page extractor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF page extractor work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. It reads your page list (like "1, 3, 5-7"), turns it into page indices, copies only those pages from the source PDF into a new PDF, and saves the result. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All page extraction happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is this different from the PDF splitter?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The splitter takes one PDF and breaks it into many PDF files. This extractor takes one PDF and pulls out the pages you pick into ONE new PDF. Use the splitter to break a big PDF into smaller files. Use the extractor to keep only the pages you need in a single file.',
      },
    },
    {
      '@type': 'Question',
      name: 'What page range syntax can I type?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Use commas to separate single pages and dashes for ranges. Example: "1, 3, 5-7" means page 1, page 3, and pages 5, 6, 7. Page numbers start at 1. Whitespace is ignored. Out-of-range pages (like page 99 in a 10-page PDF) are skipped.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do the extracted pages keep their original layout?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool copies the page objects as-is. Text, fonts, images, links, and layout all carry over to the new PDF exactly as they were in the source. No re-rendering, no quality loss.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I extract pages in a different order?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The new PDF has the pages in the order you type them. For example, "3, 1, 5" produces a PDF with page 3 first, then page 1, then page 5. This is a fast way to reorder pages too. For full reordering with drag-and-drop, use our PDF Page Reorder tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I extract pages from a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then extract pages from that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Extract Pages', item: 'https://qrendless.pro/pdf-extract-pages/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Extract Pages Online — Extract Specific Pages from PDF',
  description:
    'Preview of the QREndless PDF page extractor. Upload a PDF, type the page numbers or ranges you want, and download a new PDF with only those pages. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfExtractPagesPage() {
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
      <PdfExtractPagesClient />
    </>
  );
}
