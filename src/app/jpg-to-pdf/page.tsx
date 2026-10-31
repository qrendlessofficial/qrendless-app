import type { Metadata } from 'next';
import JpgToPdfClient from './JpgToPdfClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free JPG to PDF Converter Online — Images to PDF | QREndless'),
  description: buildSeoDescription('Free online JPG to PDF converter. Combine JPG, PNG, and WebP images into one PDF. Reorder, pick page size, set margins. No signup, no watermark, no server upload. 100% browser-based — your photos never leave your device.'),
  keywords: [
    'jpg to pdf',
    'jpg to pdf converter',
    'image to pdf',
    'png to pdf',
    'convert jpg to pdf',
    'jpg to pdf online',
    'free jpg to pdf',
    'jpg to pdf free',
    'images to pdf',
    'combine images into pdf',
    'multiple images to pdf',
    'pictures to pdf',
    'photo to pdf',
    'webp to pdf',
    'jpg to pdf no signup',
    'jpg to pdf browser based',
    'jpg to pdf no watermark',
    'jpeg to pdf converter online',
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
    canonical: 'https://qrendless.pro/jpg-to-pdf/',
    languages: {
      en: 'https://qrendless.pro/jpg-to-pdf/',
      'x-default': 'https://qrendless.pro/jpg-to-pdf/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free JPG to PDF Converter Online — Images to PDF | QREndless'),
    description: buildSeoDescription('Free online JPG to PDF converter. Combine JPG, PNG, and WebP images into one PDF. Reorder pages, pick page size, set margins. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/jpg-to-pdf/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free JPG to PDF Converter — Images to PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free JPG to PDF Converter Online — Images to PDF | QREndless'),
    description: buildSeoDescription('Free online JPG to PDF converter. Combine JPG, PNG, and WebP images into one PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'JPG to PDF Converter',
  description:
    'Free online JPG to PDF converter. Combine JPG, PNG, and WebP images into a single PDF document. Reorder pages by drag and drop, pick page size (A4, Letter, or fit to image), set margins. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/jpg-to-pdf/',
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
    'Combine many JPG, PNG, and WebP images into one PDF',
    'Reorder images by drag and drop',
    'Remove any image with one click',
    'Pick page size: A4, Letter, or fit to image',
    'Pick page orientation: auto, portrait, or landscape',
    'Set margins: none, small, or big',
    'Each image stays sharp at its native size',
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
      name: 'Is the JPG to PDF converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one image or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the JPG to PDF converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your images inside your browser. It uses pdf-lib to embed each image as a page in a new PDF. You can pick page size, orientation, and margins. When you click "Create PDF", the file is built on your device. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All work happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I convert to PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, and WebP files. You can mix all three in the same PDF. JPG and PNG are embedded directly. WebP is converted to PNG inside your browser first, then embedded.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I reorder the images before making the PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Drag any image card up or down the list to reorder. The order of the list is the order of the pages in the PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'What page sizes can I pick?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or "Fit to image" where each page is exactly the size of its image. You can also pick orientation (auto, portrait, or landscape) and margins (none, small, or big).',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the PDF be a big file?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The PDF size is close to the sum of your image sizes. If your images are large (say 5 MB each), the PDF will be large too. To make smaller PDFs, resize or compress your images first using our Image Resizer tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I combine many images into one PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. You can add as many images as you want. Each image becomes one page in the PDF. Reorder them, remove the ones you do not want, then click "Create PDF". One file with all your images.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'JPG to PDF', item: 'https://qrendless.pro/jpg-to-pdf/' },
  ],
};

export default function JpgToPdfPage() {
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
      <JpgToPdfClient />
    </>
  );
}
