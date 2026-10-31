import type { Metadata } from 'next';
import ImageWatermarkClient from './ImageWatermarkClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Watermark Online — Add Text Watermark to Photo | QREndless'),
  description: buildSeoDescription('Add text watermark to image online free. Font, size, color, position, opacity, tile/repeat mode for full-image protection. No upload, 100% browser-based.'),
  keywords: [
    'watermark image',
    'add watermark to photo',
    'text watermark online',
    'protect image watermark',
    'repeat watermark',
    'tile watermark',
    'image watermark tool',
    'watermark photos free',
    'online image watermark',
    'free photo watermark',
    'add text to photo',
    'watermark multiple images',
    'image protection watermark',
    'photo watermark online',
    'watermark png',
    'watermark jpg',
    'invisible watermark',
    'diagonal watermark',
    'watermark maker online',
    'copyright watermark image',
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
    canonical: 'https://qrendless.pro/image-watermark/',
    languages: {
      en: 'https://qrendless.pro/image-watermark/',
      'x-default': 'https://qrendless.pro/image-watermark/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Watermark Online — Add Text Watermark to Photo | QREndless'),
    description: buildSeoDescription('Add text watermark to image online free. Font, size, color, position, opacity, tile/repeat mode for full-image protection. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-watermark/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Watermark Online — Add Text Watermark to Photo | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Watermark Online — Add Text Watermark to Photo | QREndless'),
    description: buildSeoDescription('Add text watermark to image online free. Font, size, color, position, opacity, tile/repeat mode for full-image protection. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Watermark',
  description:
    'Free online image watermark tool. Add a text watermark to any image. Choose font family, size, color, opacity, and one of 9 position points. Tile or repeat the watermark across the entire image with an adjustable angle for full-image protection. Download as PNG, JPG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark on output.',
  url: 'https://qrendless.pro/image-watermark/',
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
    'Add a text watermark to JPG, PNG, WebP, GIF, and BMP',
    'Choose font family, size, color, and opacity',
    '9-point position grid (corners, edges, center)',
    'Tile or repeat the watermark across the entire image',
    'Adjustable tile angle (0° to 360°) for diagonal watermarks',
    'Live preview of the watermarked image',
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
      name: 'Is the image watermark tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no daily limit. Watermark one image or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image watermark tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You upload an image (JPG, PNG, WebP, GIF, or BMP). Type your watermark text. Pick a font family, size, color, and opacity. Choose one of 9 position points or enable tile/repeat mode for full-image protection. The watermark is drawn onto the image using the Canvas API and you download the result as PNG, JPG, or WebP. Nothing is uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All watermarking happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I tile or repeat the watermark across the whole image?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Toggle Tile mode and the watermark repeats in a grid across the entire image. You can also rotate the tile by any angle (0° to 360°) for a diagonal pattern that is hard to crop out.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I change the font and color of the watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick from common web font families (Sans, Serif, Mono, Cursive). Set font size from 8 to 200px. Choose any color. Adjust opacity from 10% to 100%.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where can I place the watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Anywhere. Pick one of 9 position points (4 corners, 4 edges, center) or use tile mode to cover the whole image. You can also fine-tune position with margin offsets.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the output image have a watermark added by the tool itself?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The only watermark on the output is the one you typed. The tool does not add its own logo, branding, or link. The file is clean and yours to keep.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP. You can download the watermarked image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Watermark', item: 'https://qrendless.pro/image-watermark/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Watermark — Add Text Watermark to Photo Online',
  description:
    'Free online image watermark tool. Add a text watermark to any image. Font family, size, color, opacity, 9-point position, tile/repeat mode with adjustable angle for full-image protection. 100% browser-based — no server upload, no signup, no watermark on output.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageWatermarkPage() {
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
      <ImageWatermarkClient />
    </>
  );
}
