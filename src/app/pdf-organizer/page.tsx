import type { Metadata } from 'next';
import PdfOrganizerClient from './PdfOrganizerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Organizer Online — Reorder, Rotate, Delete PDF Pages | QREndless'),
  description: buildSeoDescription('Free online PDF organizer. Drag to reorder pages, rotate individual pages, and delete pages you do not need. Visual page thumbnails. 100% browser-based with pdf-lib + pdfjs-dist — no signup, no watermark.'),
  keywords: [
    'pdf organizer',
    'organize pdf online',
    'free pdf organizer',
    'reorder pdf pages',
    'rearrange pdf pages',
    'rotate pdf pages',
    'delete pdf pages',
    'remove pdf pages',
    'pdf page organizer',
    'sort pdf pages',
    'pdf page order',
    'change pdf page order',
    'pdf page manager',
    'drag and drop pdf',
    'pdf reorder tool',
    'browser-based pdf organizer',
    'edit pdf pages online',
    'free pdf page editor',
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
    canonical: 'https://qrendless.pro/pdf-organizer/',
    languages: {
      en: 'https://qrendless.pro/pdf-organizer/',
      'x-default': 'https://qrendless.pro/pdf-organizer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Organizer Online — Reorder, Rotate, Delete PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF organizer. Drag to reorder, rotate, and delete pages with visual thumbnails. 100% browser-based using pdf-lib + pdfjs-dist — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-organizer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Organizer — Reorder, Rotate, Delete PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Organizer Online — Reorder, Rotate, Delete PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF organizer. Drag to reorder, rotate, delete pages. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Organizer',
  description:
    'Free online PDF organizer. Drag page thumbnails to reorder, rotate individual pages 90°, and delete pages you do not need. Visual page thumbnails. 100% browser-based using pdf-lib and pdfjs-dist — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-organizer/',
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
    'Drag page thumbnails to reorder pages',
    'Rotate individual pages 90° clockwise',
    'Delete pages you do not need',
    'Visual page thumbnails for the whole PDF',
    '100% browser-based using pdf-lib and pdfjs-dist',
    'No signup, no watermark, no server upload',
    'Drag-drop, click, or paste to upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF organizer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Organize one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF organizer work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdfjs-dist to render page thumbnails. You drag thumbnails to reorder, click rotate to turn a page 90° clockwise, and click X to delete a page. When you click Organize and Download, pdf-lib rebuilds the PDF in the new order with the rotations applied and the deleted pages removed. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All thumbnail rendering and PDF rebuilding happens inside your browser using pdfjs-dist and pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I reorder pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Each page thumbnail is a draggable card. Drag a thumbnail left or right to a new position. The page numbers update automatically. You can reorder a few pages or sort the whole document. The new order is saved in the downloaded PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I rotate only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Each thumbnail has a rotate button. Click it to turn that page 90° clockwise. Click again to turn 180°. Click three times to turn 270° (which is 90° counterclockwise). You can rotate one page or many — each page keeps its own rotation.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I delete pages I do not need?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Each thumbnail has an X button. Click it to remove that page from the new PDF. The original file on your device is not changed — you can re-upload the original any time. The download only contains the pages you kept.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the maximum number of pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool can handle most PDFs. For very large PDFs (50+ pages), thumbnails may take a few seconds to render because each page is drawn on a canvas. The limit is your device memory. Most phones and laptops can organize PDFs up to about 100 pages without trouble.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I organize a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then organize that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Organizer', item: 'https://qrendless.pro/pdf-organizer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Organizer — Reorder, Rotate, Delete PDF Pages',
  description:
    'Free online PDF organizer. Drag to reorder, rotate, and delete pages with visual thumbnails. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfOrganizerPage() {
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
      <PdfOrganizerClient />
    </>
  );
}
