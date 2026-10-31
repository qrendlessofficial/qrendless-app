import type { Metadata } from 'next';
import PdfCropClient from './PdfCropClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages | QREndless'),
  description: buildSeoDescription('Free online PDF crop tool. Trim margins from every page or specific pages. Crop in points or percent. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf crop',
    'crop pdf',
    'pdf cropper',
    'crop pdf online',
    'free pdf crop',
    'crop pdf pages',
    'trim pdf margins',
    'crop pdf margins',
    'pdf trim',
    'cut pdf',
    'pdf crop tool',
    'pdf crop no signup',
    'pdf crop browser based',
    'pdf crop no watermark',
    'pdf crop specific pages',
    'reduce pdf margins',
    'pdf page crop online',
    'crop pdf white space',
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
    canonical: 'https://qrendless.pro/pdf-crop/',
    languages: {
      en: 'https://qrendless.pro/pdf-crop/',
      'x-default': 'https://qrendless.pro/pdf-crop/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF crop tool. Trim margins from every page or specific pages in points or percent. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-crop/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Crop Online — Crop PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF crop tool. Trim margins from every page or specific pages in points or percent. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Crop',
  description:
    'Free online PDF crop tool. Trim margins from every page or specific pages in points or percent. The crop is saved permanently inside the PDF so it shows in any viewer. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-crop/',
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
    'Crop margins from every page with one click',
    'Crop only specific pages (e.g. 1, 3, 5-7)',
    'Pick margins in points or percent',
    'Set top, bottom, left, and right separately',
    'See page dimensions before and after',
    'Crop is saved permanently in the PDF',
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
      name: 'Is the PDF crop tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Crop one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF crop tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf-lib. You set margins for top, bottom, left, and right (in points or percent). The tool then sets the crop box on each page you pick. The crop box tells the PDF viewer which part of the page to show. The crop is saved permanently inside the PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All cropping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between points and percent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Points (pt) are absolute units — 1 point is about 1/72 of an inch. Use points when you want a precise cut (e.g. trim 50 points from each side). Percent (%) is relative to the page size — 10% off the top of an 800-point-tall page trims 80 points. Use percent when you want the same fraction on every page even if pages have different sizes.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I crop only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick "Specific pages" and type a list like "1, 3, 5-7". Page numbers start at 1. Commas list single pages and dashes give a range. Every page you list gets the crop applied. The rest keep their original size.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the crop permanent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any PDF viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does cropping delete the cropped-out content?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Cropping only changes the crop box — the visible area of each page. The original content is still inside the PDF, just hidden from view. To remove the hidden content fully (and reduce file size), use the PDF Compressor tool after cropping. Some advanced viewers may show the hidden area if the user disables the crop box.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if I crop too much and cut off important content?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Just upload the original PDF again and use smaller margins. The tool always works on the original file you upload, so you can start over any time. It never modifies the file you pick — it builds a new cropped copy and lets you download that.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Crop', item: 'https://qrendless.pro/pdf-crop/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Crop Online — Crop PDF Pages',
  description:
    'Preview of the QREndless PDF crop tool. Upload a PDF, set top, bottom, left, and right margins in points or percent, apply to all pages or specific pages, then download the cropped PDF. 100% browser-based using pdf-lib.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfCropPage() {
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
      <PdfCropClient />
    </>
  );
}
