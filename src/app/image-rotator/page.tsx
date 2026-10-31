import type { Metadata } from 'next';
import ImageRotatorClient from './ImageRotatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Rotator Online — Rotate Photo 90, 180, 270° | QREndless'),
  description: buildSeoDescription('Rotate images online free. Turn photos 90°, 180°, or 270° clockwise or counterclockwise. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
  keywords: [
    'image rotator',
    'free image rotator',
    'online image rotator',
    'rotate image online',
    'rotate image 90 degrees',
    'rotate image 180 degrees',
    'rotate image 270 degrees',
    'rotate image custom angle',
    'rotate jpg online',
    'rotate png online',
    'rotate webp online',
    'rotate photo online',
    'rotate picture online',
    'image rotation tool',
    'rotate image without losing quality',
    'browser-based image rotator',
    'free photo rotator',
    'rotate photo left right online',
    'rotate photo 90 degrees online',
    'no signup image rotator',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  alternates: {
    canonical: 'https://qrendless.pro/image-rotator/',
    languages: {
      'en': 'https://qrendless.pro/image-rotator/',
      'x-default': 'https://qrendless.pro/image-rotator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Rotator Online — Rotate Photos 90, 180, 270 Degrees'),
    description: buildSeoDescription('Rotate images online free. Turn photos 90°, 180°, or 270° clockwise or counterclockwise. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/image-rotator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Rotator Online — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Rotator Online — Rotate Photo 90, 180, 270° | QREndless'),
    description: buildSeoDescription('Rotate images online free. Turn photos 90°, 180°, or 270° clockwise or counterclockwise. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image rotator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card, no watermark. Rotate unlimited images at any angle from 0 to 360 degrees. Free forever for personal, commercial, or enterprise use.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I rotate an image by 90 degrees?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image (drag-drop, click to browse, or paste from clipboard), then click the 90° Left or 90° Right button. The preview updates instantly. Click Download to save the rotated image as PNG, JPG, or WebP.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I rotate an image by a custom angle like 45 degrees?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Drag the Custom Angle slider anywhere from 0 to 360 degrees. The preview re-renders instantly. The canvas is resized to fit the entire rotated image so nothing gets cut off.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I rotate?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload PNG, JPG, JPEG, WebP, GIF (first frame), and BMP images. You can download the rotated result as PNG, JPG, or WebP — pick the format that fits your use case in the download row.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. All rotation happens 100% in your browser using the HTML5 Canvas API. Your image never leaves your device. Nothing is uploaded to any server. This is the most private way to rotate an image.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the rotated image lose quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Rotating by 90, 180, or 270 degrees is lossless — pixels are just rearranged. Rotating by other angles (like 45 degrees) resamples the image, but the default PNG export preserves full quality. For JPG and WebP, you control the quality slider (50-100%).',
      },
    },
    {
      '@type': 'Question',
      name: 'What does the auto-trim option do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'When you rotate by an angle that is not a multiple of 90°, the canvas grows to fit the rotated image, which leaves empty (transparent) corners. Auto-trim crops away those transparent edges so the output matches the visible content.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it work on mobile?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The image rotator is fully mobile-first and responsive. You can pick a photo from your camera roll, rotate it, and download it directly on your phone. No app install required — works in any modern mobile browser.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Rotator',
  description:
    'Free online image rotator. Rotate images by 90°, 180°, 270° or any custom angle (0-360°) using the HTML5 Canvas API. Drag-drop, click, or paste images. Download as PNG, JPG, or WebP. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-rotator/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: {
    '@type': 'Organization',
    name: 'QREndless',
    url: 'https://qrendless.pro',
  },
  featureList: [
    'Rotate by 90, 180, 270 degrees (one click)',
    'Custom angle slider 0-360 degrees',
    'Auto-trim transparent edges after rotation',
    'Live preview rendered with Canvas API',
    'Drag-drop, click, or paste image upload',
    'Download as PNG, JPG, or WebP',
    '100% browser-based — no server uploads',
    'Free, no signup, no watermark',
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Rotator', item: 'https://qrendless.pro/image-rotator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Rotator — Rotate Images 90 180 270 Degrees Online',
  description:
    'Free online image rotator screenshot. Drag-drop or paste an image, rotate it by 90°, 180°, 270°, or any custom angle from 0 to 360 degrees, and download as PNG, JPG, or WebP. 100% browser-based via Canvas API — no server uploads.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageRotatorPage() {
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
      <ImageRotatorClient />
    </>
  );
}
