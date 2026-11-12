import type { Metadata } from 'next';
import PdfBookletClient from './PdfBookletClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Booklet Maker Online — Saddle-Stitch & N-Up'),
  description: buildSeoDescription('Turn any PDF into a fold-ready booklet with saddle-stitch page order, or save paper with 2-up and 4-up sheets. Print double-sided and fold. 100% browser-based, no signup, no watermark.'),
  keywords: [
    'pdf booklet maker',
    'create booklet from pdf',
    'pdf booklet printing',
    'saddle stitch pdf',
    'fold booklet pdf',
    'n-up pdf printing',
    '2 pages per sheet pdf',
    '4 pages per sheet pdf',
    'pdf imposition online',
    'booklet layout pdf free',
    'print pdf as booklet',
    'pdf page imposition tool',
    'browser-based booklet maker',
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
    canonical: 'https://qrendless.pro/pdf-booklet/',
    languages: {
      en: 'https://qrendless.pro/pdf-booklet/',
      'x-default': 'https://qrendless.pro/pdf-booklet/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Booklet Maker Online — Saddle-Stitch & N-Up'),
    description: buildSeoDescription('Turn any PDF into a fold-ready booklet with saddle-stitch order, or save paper with 2-up / 4-up sheets. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-booklet/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Booklet Maker — Saddle-Stitch & N-Up | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Booklet Maker Online — Saddle-Stitch & N-Up'),
    description: buildSeoDescription('Turn any PDF into a fold-ready booklet, or save paper with 2-up / 4-up sheets. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Booklet Maker',
  description:
    'Free online PDF booklet maker. Re-orders pages into the classic saddle-stitch sequence and lays them two-up on landscape sheets ready to print, fold, and staple — or use N-up mode (2 or 4 pages per sheet) to save paper. Vector quality preserved. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-booklet/',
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
    'Saddle-stitch booklet page order (last page beside page 1)',
    'Two-up landscape sheets ready to fold and staple',
    'N-up mode: 2 or 4 pages per sheet in reading order',
    'Auto, A4, or Letter landscape sheet sizes',
    'Adjustable margin between pages',
    'Blank pages added automatically so booklets fold cleanly',
    'Vector quality — pages are embedded, not screenshotted',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How does booklet mode arrange the pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It uses the classic saddle-stitch order: for a 12-page PDF the sheets carry [12 | 1], [2 | 11], [10 | 3], [4 | 9], [8 | 5], [6 | 7]. Print double-sided with "Flip on short edge", fold in the middle, and the pages read 1, 2, 3… in order.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why did the page count grow?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Booklets need a page count divisible by 4 so every sheet has a front and a back. The tool adds blank pages at the end automatically — that is normal and matches what print shops do.',
      },
    },
    {
      '@type': 'Question',
      name: 'What does N-up mode do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'N-up places several pages on one sheet in plain reading order — 2 side by side, or 4 in a 2×2 grid. It does not reorder anything; it just shrinks pages to fit. Great for saving paper on draft printouts.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the imposed PDF keep my text and images sharp?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool embeds the original pages as vector content and scales them to fit each sheet — no screenshots, no re-render. Text stays crisp at any print size.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Booklet Maker', item: 'https://qrendless.pro/pdf-booklet/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Booklet Maker — Saddle-Stitch & N-Up',
  description:
    'Turn any PDF into a fold-ready booklet with saddle-stitch page order, or save paper with 2-up and 4-up sheets. 100% browser-based, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfBookletPage() {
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
      <PdfBookletClient />
    </>
  );
}
