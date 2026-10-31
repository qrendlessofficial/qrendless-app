import type { Metadata } from 'next';
import PdfPageReorderClient from './PdfPageReorderClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Page Reorder Online — Rearrange PDF Pages | QREndless'),
  description: buildSeoDescription('Free online PDF page reorder. Drag and drop thumbnails to rearrange PDF pages in any order. Save a new PDF with the new page order. No signup, no watermark, no server upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf page reorder',
    'reorder pdf pages',
    'rearrange pdf pages',
    'pdf page rearranger',
    'reorder pages in pdf',
    'free pdf page reorder',
    'pdf page order',
    'change pdf page order',
    'move pdf pages',
    'reorder pdf online',
    'pdf page reorder online',
    'drag and drop pdf pages',
    'sort pdf pages',
    'reorder pdf pages free',
    'rearrange pdf online',
    'pdf page reorder no signup',
    'pdf page reorder browser based',
    'change order of pdf pages',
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
    canonical: 'https://qrendless.pro/pdf-page-reorder/',
    languages: {
      en: 'https://qrendless.pro/pdf-page-reorder/',
      'x-default': 'https://qrendless.pro/pdf-page-reorder/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Page Reorder Online — Rearrange PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF page reorder. Drag and drop thumbnails to rearrange pages. Save a new PDF with the new page order. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-page-reorder/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Page Reorder — Rearrange PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Page Reorder Online — Rearrange PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF page reorder. Drag and drop thumbnails to rearrange pages. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Page Reorder',
  description:
    'Free online PDF page reorder. Upload a PDF, drag and drop the page thumbnails into a new order, then download a fresh PDF with that new page order. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-page-reorder/',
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
    'Drag and drop page thumbnails to reorder',
    'Also move pages with up/down buttons for precise control',
    'Save a new PDF with the new page order',
    'See every page before saving',
    'Reverse the order in one click',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF page reorder tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Reorder one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF page reorder tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. It shows a thumbnail for every page. You drag the thumbnails to a new order. When you click Reorder Pages, the tool creates a new PDF with pdf-lib, then copies each page from the source PDF into the new PDF in your chosen order. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All reordering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I drag and drop the pages on mobile?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, but the small screen can make drag-and-drop awkward. For precise control on any device, every page also has up and down buttons. Tap the up arrow to move a page earlier, tap the down arrow to move a page later.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I move the same page more than once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can rearrange pages freely, but each page from the source PDF can only appear once in the new order. The new PDF has the same number of pages as the original. To duplicate a page, you would need a different tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the new page order permanent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The new page order is saved inside the new PDF file. When you download and open the new PDF in any viewer, the pages will appear in the order you chose. Your original PDF is never changed — only the new one you download.',
      },
    },
    {
      '@type': 'Question',
      name: 'What happens if I leave the order as-is and click Reorder?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool still creates a new PDF with the same page order as the original. This is useful as a clean re-save. If you want a reversed order, click the Reverse button first, then click Reorder Pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I reorder pages from a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then reorder pages from that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Page Reorder', item: 'https://qrendless.pro/pdf-page-reorder/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Page Reorder — Rearrange PDF Pages',
  description:
    'Free online PDF page reorder. Drag and drop thumbnails to rearrange pages. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfPageReorderPage() {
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
      <PdfPageReorderClient />
    </>
  );
}
