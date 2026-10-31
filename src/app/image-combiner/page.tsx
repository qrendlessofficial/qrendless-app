import type { Metadata } from 'next';
import ImageCombinerClient from './ImageCombinerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Combiner — Stitch Photos Side by Side Online | QREndless'),
  description: buildSeoDescription('Combine images online free. Stitch photos side by side or stacked, gap, alignment, normalize. No upload, 100% browser-based, no signup.'),
  keywords: [
    'image combiner',
    'combine images',
    'combine images online',
    'stitch photos side by side',
    'merge images online',
    'combine photos into one',
    'combine jpg images',
    'combine png images',
    'image collage online',
    'free image combiner',
    'online image combiner',
    'photo combiner tool',
    'stack images vertically',
    'horizontal image combiner',
    'vertical image combiner',
    'join images online',
    'image merger online',
    'combine two photos',
    'side by side photo maker',
    'browser-based image combiner no upload',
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
    canonical: 'https://qrendless.pro/image-combiner/',
    languages: {
      en: 'https://qrendless.pro/image-combiner/',
      'x-default': 'https://qrendless.pro/image-combiner/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Combiner — Stitch Photos Side by Side Online | QREndless'),
    description: buildSeoDescription('Combine images online free. Stitch photos side by side or stacked, gap, alignment, normalize. No upload, 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/image-combiner/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Combiner — Stitch Photos Side by Side Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Combiner — Stitch Photos Side by Side Online | QREndless'),
    description: buildSeoDescription('Combine images online free. Stitch photos side by side or stacked, gap, alignment, normalize. No upload, 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Combiner',
  description:
    'Free online image combiner. Combine multiple images into one. Choose horizontal (side by side) or vertical (stacked) layout. Set gap, alignment, and normalize heights or widths for a clean result. Download as PNG, JPG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark on output.',
  url: 'https://qrendless.pro/image-combiner/',
  applicationCategory: 'ImageApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Combine multiple JPG, PNG, WebP, GIF, and BMP images',
    'Horizontal (side by side) or vertical (stacked) layout',
    'Adjustable gap between images (0 to 100px)',
    'Top, center, or bottom alignment per row or column',
    'Normalize heights (horizontal) or widths (vertical)',
    'Live preview of the combined image',
    '100% browser-based using the HTML5 Canvas API',
    'No signup, no server upload, no watermark on output',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image combiner free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no daily limit. Combine two images or fifty — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image combiner work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You upload two or more images. Pick horizontal (side by side) or vertical (stacked) layout. Set the gap, alignment, and whether to normalize heights or widths. The combined image is drawn onto a canvas using the Canvas API and you download it as PNG, JPG, or WebP. Nothing is uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All combining happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I stitch photos side by side?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick Horizontal layout. All images are placed in a row. Use Normalize heights so all images share the same height. Set the gap (0 to 100px) between them.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I stack images vertically?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick Vertical layout. All images are placed in a column. Use Normalize widths so all images share the same width. Set the gap (0 to 100px) between them.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I align images of different sizes?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. For horizontal layout, align each image to the top, middle, or bottom of the row. For vertical layout, align each image to the left, center, or right of the column.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I combine?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP. You can download the combined image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the output image have a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool does not add its own logo, branding, or link. The combined image is clean and yours to keep.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Combiner', item: 'https://qrendless.pro/image-combiner/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Combiner — Stitch Photos Side by Side or Stacked Online',
  description:
    'Free online image combiner. Combine multiple images into one. Horizontal (side by side) or vertical (stacked) layout. Gap, alignment, normalize heights or widths. 100% browser-based — no server upload, no signup, no watermark on output.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageCombinerPage() {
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
      <ImageCombinerClient />
    </>
  );
}
