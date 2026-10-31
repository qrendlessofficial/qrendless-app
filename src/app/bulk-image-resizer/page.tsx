import type { Metadata } from 'next';
import BulkImageResizerClient from './BulkImageResizerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Bulk Image Resizer — Resize Multiple Photos at Once | QREndless'),
  description: buildSeoDescription('Resize multiple images at once. Batch resize photos by pixels or percentage, download all as ZIP. No upload, 100% browser-based, no signup, unlimited.'),
  keywords: [
    'bulk image resizer',
    'batch resize images',
    'resize multiple images',
    'bulk resize online',
    'resize images in bulk',
    'batch image resizer free',
    'mass image resizer',
    'bulk image size reducer',
    'resize multiple photos at once',
    'bulk image converter',
    'batch photo resizer',
    'resize images for web',
    'compress and resize images in bulk',
    'bulk image optimizer',
    'batch resize jpg',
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
    canonical: 'https://qrendless.pro/bulk-image-resizer/',
    languages: {
      en: 'https://qrendless.pro/bulk-image-resizer/',
      'x-default': 'https://qrendless.pro/bulk-image-resizer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Bulk Image Resizer — Resize Multiple Images at Once'),
    description: buildSeoDescription('Resize multiple images at once. Batch resize photos by pixels or percentage, download all as ZIP. No upload, 100% browser-based, no signup, unlimited.'),
    url: 'https://qrendless.pro/bulk-image-resizer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/images/barcode-tools/bulk-image-resizer.png', width: 1344, height: 768, alt: 'Free Bulk Image Resizer — resize multiple images at once and download as ZIP' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Bulk Image Resizer — Resize Multiple Photos at Once | QREndless'),
    description: buildSeoDescription('Resize many images at once by pixels or percentage. Download all as a ZIP. 100% browser-based, free, no signup, unlimited.'),
    images: ['/images/barcode-tools/bulk-image-resizer.png'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the bulk image resizer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no watermark. Resize as many images as you want in one batch — 10, 50, 200 — all for free, all in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many images can I resize at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool processes as many images as your browser can hold in memory. For best performance, keep batches under ~200 images. Each image is resized on an HTML5 canvas, then bundled into a single ZIP you download in one click.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I resize in bulk?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF, and BMP files. For output, pick PNG, JPG, or WebP. The tool resizes every image to the same dimensions and bundles them into one ZIP archive.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I resize by percentage instead of pixels?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Switch the resize mode to Percentage and drag the slider from 10% to 200%. Each image is resized by that percent of its own original size, so a 4000px image becomes 800px at 20% while a 2000px image becomes 400px.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the tool maintain aspect ratio?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Toggle Maintain Aspect Ratio on, and the tool locks the width-to-height ratio. Enter a target width and the height is calculated automatically (or vice versa). Turn it off to stretch images to any exact dimensions.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every image is resized 100% in your browser via the HTML5 Canvas API. No image is uploaded to any server. The ZIP is generated client-side with JSZip. Your photos stay private on your device.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Bulk Image Resizer',
  description:
    'Free bulk image resizer. Resize many images at once to a fixed width, height, or percentage. Batch resize JPG, PNG, and WebP — download all as a single ZIP. 100% browser-based, no upload, no signup.',
  url: 'https://qrendless.pro/bulk-image-resizer/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Bulk Image Resizer', item: 'https://qrendless.pro/bulk-image-resizer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/bulk-image-resizer.png',
  url: 'https://qrendless.pro/images/barcode-tools/bulk-image-resizer.png',
  name: 'Bulk Image Resizer Illustration',
  description: 'Free bulk image resizer — resize multiple images at once to a fixed width, height, or percentage and download all as a single ZIP. 100% browser-based.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BulkImageResizerPage() {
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
      <BulkImageResizerClient />
    </>
  );
}
