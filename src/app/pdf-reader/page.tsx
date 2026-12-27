import type { Metadata } from 'next';
import PdfReaderClient from './PdfReaderClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Reader Online — Book Mode, Themes, Outline'),
  description: buildSeoDescription('Free online PDF reader built for long reading. Book-style two-page spread, continuous scroll, sepia and night themes, table of contents, auto-scroll, zoom, and reading progress. No signup, no upload. 100% browser-based.'),
  keywords: [
    'pdf reader',
    'pdf reader online',
    'free pdf reader',
    'read pdf online',
    'pdf book reader',
    'pdf two page view',
    'pdf reading mode',
    'pdf night mode reader',
    'pdf sepia reading',
    'pdf auto scroll reader',
    'pdf table of contents reader',
    'pdf outline reader',
    'open pdf in browser',
    'read pdf books online free',
    'pdf reader no upload',
    'pdf reader browser based',
    'read long pdfs comfortably',
    'pdf reader dark mode',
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
    canonical: 'https://qrendless.pro/pdf-reader/',
    languages: {
      en: 'https://qrendless.pro/pdf-reader/',
      'x-default': 'https://qrendless.pro/pdf-reader/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Reader Online — Book Mode, Themes, Outline'),
    description: buildSeoDescription('Free online PDF reader built for long reading. Book spread, sepia and night themes, outline, auto-scroll, zoom, progress. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/pdf-reader/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Reader — Book Mode Reading | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Reader Online — Book Mode, Themes, Outline'),
    description: buildSeoDescription('Free online PDF reader built for long reading. Book spread, themes, outline, auto-scroll. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Reader',
  description:
    'Free online PDF reader built for long reading sessions. Read in continuous scroll, single page, or book-style two-page spread. Switch light, sepia, dark, and night themes for comfortable reading. Jump through the table of contents, turn on hands-free auto-scroll, zoom freely, and track your reading progress. Every page renders exactly as the author made it. 100% browser-based using pdf.js — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-reader/',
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
    'Continuous scroll reading mode',
    'Single page mode',
    'Book-style two-page spread',
    'Light, sepia, dark, and night reading themes',
    'Clickable table of contents (PDF outline)',
    'Hands-free auto-scroll with speed control',
    'Reading progress bar',
    'Zoom controls with fit-width',
    'Keyboard navigation',
    'Print the PDF with your browser print dialog',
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
      name: 'Is the PDF reader free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Read one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is the PDF Reader different from the PDF Viewer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Both open PDFs in your browser, but they are built for different jobs. The Viewer is built for finding things: search as you type, match highlights, thumbnails. The Reader is built for long reading sessions: a book-style two-page spread, sepia and night themes that are easy on the eyes, a table of contents panel, hands-free auto-scroll, and a reading progress bar. Pick the Viewer to hunt for a clause, and the Reader to actually read a book or a long report.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All rendering happens inside your browser using pdf.js — the same engine Firefox uses. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What reading modes are there?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Three. Continuous scroll flows pages one after another like a website — best for reports and articles. Single page shows one page at a time with arrows — best for forms and slides. Book spread shows two pages side by side like an open book — best for books, magazines, and print layouts. All modes support zoom.',
      },
    },
    {
      '@type': 'Question',
      name: 'What do the reading themes do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Themes tint the reading area so long sessions feel easier on the eyes. Light is the normal white page. Sepia adds a warm paper tone that many readers find relaxing. Dark uses a dark background around the pages. Night inverts the page colors so white paper becomes dark — handy for reading in bed without a bright screen.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does auto-scroll work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Click the play button and the reader scrolls your PDF smoothly at the speed you pick — no clicking, no scrolling wheel. Move the speed slider to go faster or slower, and click pause (or press the space bar) any time. It is made for hands-free reading of long documents and cookbooks you follow step by step.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why is the table of contents empty for my PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The outline panel reads the bookmarks the author saved inside the PDF. If the PDF was never given bookmarks — common with scans and quick exports — there is nothing to show, so the panel says no table of contents. You can still read everything and move page by page.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I print from the PDF reader?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click the Print PDF button and the tool opens your browser print dialog with the original document loaded. Nothing is changed or re-rendered — your printer receives the exact PDF you opened.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Reader', item: 'https://qrendless.pro/pdf-reader/' },
  ],
};

export default function PdfReaderPage() {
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
      <PdfReaderClient />
    </>
  );
}
