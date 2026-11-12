import type { Metadata } from 'next';
import PdfViewerClient from './PdfViewerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Viewer Online — Read PDFs with Search'),
  description: buildSeoDescription('Free online PDF viewer. Read any PDF in your browser with search-as-you-type across every page, zoom, and page thumbnails. No signup, no upload — 100% browser-based with pdf.js.'),
  keywords: [
    'pdf viewer',
    'free pdf viewer',
    'online pdf viewer',
    'read pdf online',
    'pdf reader online',
    'open pdf in browser',
    'pdf viewer with search',
    'search pdf text online',
    'search in pdf',
    'find text in pdf',
    'pdf web viewer',
    'view pdf files online',
    'browser pdf reader',
    'pdf viewer no signup',
    'free online pdf reader',
    'pdf search tool',
    'highlight pdf search results',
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
    canonical: 'https://qrendless.pro/pdf-viewer/',
    languages: {
      en: 'https://qrendless.pro/pdf-viewer/',
      'x-default': 'https://qrendless.pro/pdf-viewer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Viewer Online — Read PDFs with Search'),
    description: buildSeoDescription('Free online PDF viewer. Read any PDF in your browser with search-as-you-type, zoom, and page thumbnails. 100% browser-based — no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-viewer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Viewer — Read PDFs with Search | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Viewer Online — Read PDFs with Search'),
    description: buildSeoDescription('Free online PDF viewer. Read PDFs in your browser with search-as-you-type and zoom. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Viewer',
  description:
    'Free online PDF viewer. Read any PDF in your browser using pdf.js, with search-as-you-type across every page, match highlighting, zoom, page navigation, and thumbnails. 100% browser-based — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-viewer/',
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
    'Read any PDF page-by-page in the browser',
    'Search as you type across every page of the document',
    'Click any match to jump straight to that page',
    'Search matches highlighted on the page you are viewing',
    'Zoom from 50% to 300% with crisp re-rendering',
    'Page thumbnails for one-tap navigation',
    'Go to any page by number',
    'Download an untouched copy of the original file',
    '100% browser-based using pdf.js',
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
      name: 'Is the PDF viewer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Read one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF viewer work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using the pdf.js engine — the same renderer Firefox uses. Each page is drawn onto a canvas at reading resolution. The search feature reads the text layer of every page and finds your word live as you type. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All rendering and text search happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does search work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Type a word in the search box and the tool scans every page of your PDF, live. You see the match count grow as pages are scanned, a list of matches with short snippets, and highlights drawn on the page you are viewing. Click any match in the list to jump to that page, or press Enter to step through matches.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does search find nothing in my scanned PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scanned PDFs are photos of pages, not text. There is no text layer to search, so no matches can be found. The viewer still shows the pages fine — you just cannot search them. Run an OCR tool first to add a text layer, then search will work.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit my PDF in the viewer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No — the viewer is made for reading, searching, and zooming. To edit, use the other QREndless PDF tools: merge, split, rotate, delete pages, add text, watermark, and more. The Download button here saves an exact copy of the original file, unchanged.',
      },
    },
    {
      '@type': 'Question',
      name: 'What does the zoom do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Zoom changes how large the page renders on screen, from 50% to 300%. At 100% the page fits the viewer width. Zooming re-renders the page sharper at the new size, so text stays crisp when you zoom in.',
      },
    },
    {
      '@type': 'Question',
      name: 'What page sizes can I open?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Any size and any page count — the viewer reads the page dimensions from the PDF itself. Very large PDFs may take a moment per page on older phones. Thumbnails render in small batches to keep big files fast.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Viewer', item: 'https://qrendless.pro/pdf-viewer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Viewer — Read PDFs with Search',
  description:
    'Free online PDF viewer. Read PDFs in your browser with search-as-you-type, zoom, and page thumbnails. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfViewerPage() {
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
      <PdfViewerClient />
    </>
  );
}
