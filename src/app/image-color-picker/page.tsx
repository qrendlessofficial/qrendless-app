import type { Metadata } from 'next';
import ImageColorPickerClient from './ImageColorPickerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndless'),
  description: buildSeoDescription('Pick colors from image online free. Eyedropper tool, get HEX, RGB, HSL codes. 12-color history. No upload, 100% browser-based, no signup.'),
  keywords: [
    'image color picker',
    'pick color from image',
    'eyedropper online',
    'color from image',
    'image color extractor',
    'hex color from image',
    'rgb from image',
    'hsl from image',
    'color picker online',
    'free color picker',
    'online image eyedropper',
    'extract color from photo',
    'color code from image',
    'image to color palette',
    'get color from picture',
    'photo color picker tool',
    'color grabber online',
    'image hex code picker',
    'pick pixel color',
    'browser-based color picker no upload',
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
    canonical: 'https://qrendless.pro/image-color-picker/',
    languages: {
      en: 'https://qrendless.pro/image-color-picker/',
      'x-default': 'https://qrendless.pro/image-color-picker/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndless'),
    description: buildSeoDescription('Pick colors from image online free. Eyedropper tool, get HEX, RGB, HSL codes. 12-color history. No upload, 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/image-color-picker/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndless'),
    description: buildSeoDescription('Pick colors from image online free. Eyedropper tool, get HEX, RGB, HSL codes. 12-color history. No upload, 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Color Picker',
  description:
    'Free online image color picker. Use the eyedropper to pick any color from your image. Get HEX, RGB, and HSL codes instantly. Save up to 12 colors in your history with one-click copy. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-color-picker/',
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
    'Pick any color from JPG, PNG, WebP, GIF, and BMP images',
    'Eyedropper tool with live crosshair preview',
    'Get HEX, RGB, and HSL codes for each color',
    'Save up to 12 colors in your history panel',
    'One-click copy for any color code',
    'Magnifier preview for precise pixel selection',
    '100% browser-based using the HTML5 Canvas API',
    'No signup, no server upload, no watermark',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image color picker free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no daily limit. Pick one color or a thousand — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image color picker work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You upload an image. Hover or click anywhere on the image with the eyedropper tool. The pixel color is read directly from the canvas using the Canvas API and converted to HEX, RGB, and HSL codes. Click Copy to save any code to your clipboard. Nothing is uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All color picking happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What color codes does the tool return?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Three codes for every pick: HEX (like #FF8800), RGB (like rgb(255, 136, 0)), and HSL (like hsl(32, 100%, 50%)). Click any code to copy it to your clipboard.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I save colors I have already picked?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool keeps a history panel of the last 12 colors you picked. Click any swatch to copy its HEX code. This makes it easy to build a palette as you work.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is there a magnifier so I can pick the exact pixel?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The eyedropper shows a small magnified preview of the area under the cursor so you can pick a single pixel precisely, even on busy images.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I pick colors from?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP. All formats are decoded by your browser, so every pixel is readable by the eyedropper.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use the color picker on my phone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool works on any device with a modern browser — phone, tablet, or desktop. Touch and drag to move the eyedropper on mobile.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Color Picker', item: 'https://qrendless.pro/image-color-picker/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Color Picker — Eyedropper Online (HEX, RGB, HSL)',
  description:
    'Free online image color picker. Use the eyedropper to pick any color from your image. Get HEX, RGB, and HSL codes. 12-color history with copy buttons. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageColorPickerPage() {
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
      <ImageColorPickerClient />
    </>
  );
}
