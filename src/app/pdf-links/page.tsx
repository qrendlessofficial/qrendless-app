import type { Metadata } from 'next';
import PdfLinksClient from './PdfLinksClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Link Editor Online — Add or Remove Links in a PDF'),
  description: buildSeoDescription('Draw a clickable link box anywhere on a PDF page — it can open a web address or jump to another page — or scan the file and strip every existing link out. Live page preview, exact PDF-point control. 100% browser-based, no signup, no upload.'),
  keywords: [
    'pdf link editor',
    'add link to pdf',
    'remove links from pdf',
    'add hyperlink to pdf',
    'delete pdf links',
    'pdf url link',
    'clickable link in pdf',
    'edit pdf links online',
    'pdf link remover',
    'add web link to pdf',
    'pdf jump to page link',
    'remove all links from pdf',
    'pdf annotation link editor',
    'browser-based pdf link tool',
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
    canonical: 'https://qrendless.pro/pdf-links/',
    languages: {
      en: 'https://qrendless.pro/pdf-links/',
      'x-default': 'https://qrendless.pro/pdf-links/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Link Editor Online — Add or Remove Links in a PDF'),
    description: buildSeoDescription('Draw a clickable link box on any PDF page — open a web address or jump to a page — or strip every existing link out. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-links/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Link Editor — Add or Remove Links in a PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Link Editor Online — Add or Remove Links in a PDF'),
    description: buildSeoDescription('Draw a clickable link box on any PDF page or strip every existing link out. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Link Editor',
  description:
    'Free online PDF link editor. Drag a rectangle on a live page preview to add a clickable link that opens a web address or jumps to another page, with exact PDF-point position inputs. Or scan every page for link annotations and remove all of them or only the ones on chosen pages. Saves a standard PDF that works in every reader. 100% browser-based using pdf.js and pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-links/',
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
    'Add a clickable link box anywhere on a PDF page',
    'Links can open a web address or jump to a page in the same PDF',
    'Drag a rectangle on the live page preview to place the link',
    'Type exact Left, Top, Right, Bottom positions in PDF points',
    'Scan every page and count the existing link annotations',
    'Remove all links at once or only the links on chosen pages',
    'Page-by-page preview with prev/next and a page number box',
    'Saves a standard PDF that works in every PDF reader',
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
      name: 'Is the PDF link editor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit links in one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I add a link to a PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your PDF, pick "Add a link", choose what the link does (open a web address or jump to a page), then drag a rectangle on the page preview where the link should sit. Click "Add link", add more if you like, then click "Save PDF" and download.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I remove all links from a PDF at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Switch to "Remove links" — the tool scans every page and counts the link annotations it finds. Click "Remove ALL links" to strip every one, or use the per-page buttons to remove links only on the pages you pick.',
      },
    },
    {
      '@type': 'Question',
      name: 'What are PDF points for the position fields?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PDF points are the units a PDF uses internally — 72 points equal one inch, and the origin is the bottom-left corner of the page. The drag box on the preview fills these fields for you, so you only need them when you want pixel-perfect placement.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the links work in every PDF reader?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool writes standard link annotations — the same kind Acrobat, Preview, browsers, and phone readers all understand. Web links open your browser; page links jump inside the document.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All scanning and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Link Editor', item: 'https://qrendless.pro/pdf-links/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Link Editor — Add or Remove Links in a PDF',
  description:
    'Draw a clickable link box on any PDF page — open a web address or jump to a page — or strip every existing link out. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfLinksPage() {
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
      <PdfLinksClient />
    </>
  );
}
