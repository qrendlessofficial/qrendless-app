import type { Metadata } from 'next';
import PdfRotatorClient from './PdfRotatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Rotator Online — Rotate PDF Pages | QREndless'),
  description: buildSeoDescription('Free online PDF rotator. Rotate all pages or specific pages by 90°, 180°, or 270°. See page thumbnails, pick which pages to rotate. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf rotator',
    'rotate pdf',
    'rotate pdf online',
    'free pdf rotator',
    'pdf rotator free',
    'rotate pdf pages',
    'rotate pdf 90 degrees',
    'rotate pdf 180',
    'rotate pdf 270',
    'rotate pdf clockwise',
    'rotate pdf counterclockwise',
    'flip pdf',
    'change pdf orientation',
    'rotate pdf permanent',
    'pdf rotator no signup',
    'pdf rotator browser based',
    'pdf rotator no watermark',
    'rotate specific pdf pages',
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
    canonical: 'https://qrendless.pro/pdf-rotator/',
    languages: {
      en: 'https://qrendless.pro/pdf-rotator/',
      'x-default': 'https://qrendless.pro/pdf-rotator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Rotator Online — Rotate PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF rotator. Rotate all pages or specific pages by 90°, 180°, or 270°. See thumbnails first. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-rotator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Rotator — Rotate PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Rotator Online — Rotate PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF rotator. Rotate all or specific pages by 90°, 180°, 270°. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Rotator',
  description:
    'Free online PDF rotator. Rotate every page or only the pages you pick by 90° clockwise, 90° counterclockwise, or 180°. See page thumbnails before you rotate. The rotation is saved permanently inside the PDF. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-rotator/',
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
    'Rotate all pages with one click',
    'Rotate only specific pages (e.g. 1, 3, 5-7)',
    'Pick 90° clockwise, 90° counterclockwise, or 180°',
    'See page thumbnails before rotating',
    'Rotation is saved permanently in the PDF',
    'Works on any PDF size',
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
      name: 'Is the PDF rotator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Rotate one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF rotator work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf-lib. You pick a rotation (90°, 180°, or 270°) and choose to apply it to all pages or only specific pages. The tool adds your rotation to the current page rotation and saves the result. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All rotation happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What rotations can I apply?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can rotate by 90° clockwise (right), 90° counterclockwise (left), or 180° (upside down then back, which is the same as flipping). The tool adds your rotation to any existing rotation, so applying 90° twice gives you 180°.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I rotate only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick "Specific pages" and type a list like "1, 3, 5-7". Page numbers start at 1. You can use commas to list single pages and dashes for ranges. Every page you list will be rotated. The rest stay as they were.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the rotation permanent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The rotation is saved inside the PDF file itself. When you download the new PDF and open it in any PDF viewer, the pages will be rotated. The change is permanent — you do not need to re-rotate every time you open the file.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if I rotate a page the wrong way?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Just upload the original PDF again and pick the correct rotation. You can also apply the opposite rotation (e.g. apply 270° to undo a 90° rotation) to fix a mistake. The tool always works on the original file you upload, so you can start over any time.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the rotation reduce the PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Rotation in a PDF is a metadata change, not a re-render. The tool simply tells the PDF viewer which way to display each page. The text and images inside the PDF stay exactly as they were, with no quality loss.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Rotator', item: 'https://qrendless.pro/pdf-rotator/' },
  ],
};

export default function PdfRotatorPage() {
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
      <PdfRotatorClient />
    </>
  );
}
