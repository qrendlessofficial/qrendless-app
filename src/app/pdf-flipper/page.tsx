import type { Metadata } from 'next';
import PdfFlipperClient from './PdfFlipperClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Flipper Online — Mirror PDF Pages'),
  description: buildSeoDescription('Free online PDF flipper. Mirror every page or specific pages horizontally or vertically. See page thumbnails, flip pages one by one or all at once. Text stays sharp vector. No signup, no watermark, no server upload. 100% browser-based.'),
  keywords: [
    'pdf flipper',
    'flip pdf',
    'mirror pdf',
    'mirror pdf pages',
    'flip pdf online',
    'free pdf flipper',
    'flip pdf horizontally',
    'flip pdf vertically',
    'mirror pdf horizontally',
    'pdf mirror tool',
    'flip specific pdf pages',
    'reverse pdf page',
    'pdf flipper browser based',
    'pdf flipper no signup',
    'pdf flipper no watermark',
    'mirror image in pdf',
    'flip scanned pdf',
    'iron on transfer pdf flip',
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
    canonical: 'https://qrendless.pro/pdf-flipper/',
    languages: {
      en: 'https://qrendless.pro/pdf-flipper/',
      'x-default': 'https://qrendless.pro/pdf-flipper/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Flipper Online — Mirror PDF Pages'),
    description: buildSeoDescription('Free online PDF flipper. Mirror all pages or specific pages horizontally or vertically. See thumbnails first. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-flipper/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Flipper — Mirror PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Flipper Online — Mirror PDF Pages'),
    description: buildSeoDescription('Free online PDF flipper. Mirror all or specific pages horizontally or vertically. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Flipper',
  description:
    'Free online PDF flipper. Mirror every page or only the pages you pick horizontally or vertically. See page thumbnails before you flip. The mirrored copy keeps text as sharp vector content. 100% browser-based using pdf-lib and pdf.js — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-flipper/',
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
    'Mirror all pages with one click',
    'Mirror only specific pages',
    'Flip horizontally or vertically',
    'Combine both flips on the same page',
    'See page thumbnails before flipping',
    'Text and drawings stay sharp vector content',
    'Works on any PDF size',
    '100% browser-based — no server upload',
    'No signup, no watermark',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF flipper free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Flip one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF flipper work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser. You click the H or V button on a thumbnail to queue a flip for that page, or use the Flip All buttons for every page. When you click Flip PDF, the tool rebuilds the flipped pages with pdf-lib using a mirror transform, so the text and drawings in your PDF stay sharp vector content. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All flipping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between flipping and rotating?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Rotating turns a page around its center — the content stays the same, only its direction changes. Flipping mirrors a page like a reflection in a mirror — left becomes right (horizontal flip) or top becomes bottom (vertical flip). Use rotate to fix a sideways scan. Use flip to make a mirrored copy, for example for iron-on transfers, t-shirt printing, or bookbinding layout checks.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why would I mirror a PDF page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The most common reasons: iron-on transfer paper must be printed mirrored so the design reads correctly on fabric; some bookbinding and craft projects need a mirrored copy; and designers sometimes mirror a layout to check balance. A horizontal flip is the one used for iron-on transfers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the flip change the text quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool mirrors the page content with a math transform instead of converting pages to images. Your text and drawings stay sharp vector content — you can zoom in and the letters stay clean. One note: the mirrored page is rebuilt, so interactive parts like form fields and links on flipped pages may not carry over. Regular text, tables, and images are not affected.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I flip only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click the H or V button on any thumbnail to queue a flip for just that page. Queued pages show a badge. Click Flip PDF and only the queued pages are mirrored — the rest stay exactly as they were.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if I flip the wrong way?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Just upload the original PDF again and flip only the pages you need. The tool always works on the original file you upload, so you can start over any time. Your source file is never changed.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Flipper', item: 'https://qrendless.pro/pdf-flipper/' },
  ],
};

export default function PdfFlipperPage() {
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
      <PdfFlipperClient />
    </>
  );
}
