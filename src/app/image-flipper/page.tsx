/**
 * Image Flipper Route — /image-flipper/
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the Free Image Flipper.
 * Renders the ImageFlipperClient (tool + marketing).
 *
 * SEO Architecture (matches barcode-embed / barcode-generator):
 *   1. Next.js Metadata API → title, description, canonical, OG, Twitter, robots
 *   2. JSON-LD schemas (server-rendered for Googlebot):
 *      - SoftwareApplication
 *      - FAQPage (8 Q&As)
 *      - BreadcrumbList
 *      - ImageObject (Google Discover eligibility)
 *
 * 100% browser-based: image processing happens via Canvas API in the client.
 * No server uploads, no API key, no sign-up.
 */

import type { Metadata } from 'next';
import ImageFlipperClient from './ImageFlipperClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Flipper Online — Mirror Photo Horizontal or Vertical | QREndless'),
  description: buildSeoDescription('Flip images online free. Mirror photos horizontally or vertically in one click. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
  keywords: [
    'image flipper',
    'flip image online',
    'mirror image online',
    'flip image horizontally',
    'flip image vertically',
    'free image flipper',
    'online image flipper',
    'mirror photo online',
    'flip photo online',
    'image mirror tool',
    'flip picture online',
    'horizontal flip image',
    'vertical flip image',
    'flip image left right',
    'flip image upside down',
    'flip png image',
    'flip jpg image',
    'flip webp image',
    'image flipper no signup',
    'browser based image flipper',
    'flip image free no watermark',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  category: 'Utilities',
  applicationCategory: 'UtilityApplication',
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
    canonical: 'https://qrendless.pro/image-flipper/',
    languages: {
      'en': 'https://qrendless.pro/image-flipper/',
      'x-default': 'https://qrendless.pro/image-flipper/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Flipper Online — Mirror Photos Horizontally or Vertically'),
    description: buildSeoDescription('Flip images online free. Mirror photos horizontally or vertically in one click. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/image-flipper/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Flipper — Flip Images Horizontally or Vertically — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Flipper Online — Mirror Photo Horizontal or Vertical | QREndless'),
    description: buildSeoDescription('Flip images online free. Mirror photos horizontally or vertically in one click. JPG, PNG, WebP. No upload, 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

// ─── JSON-LD: SoftwareApplication ──────────────────────────────────────────
const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Flipper',
  description:
    'Free online image flipper. Flip images horizontally, vertically, or both using the Canvas API in your browser. Mirror photos, PNGs, JPGs, and WebPs instantly. Download as PNG, JPG, or WebP. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-flipper/',
  applicationCategory: 'ImageApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Flip image horizontally (mirror left-right)',
    'Flip image vertically (mirror top-bottom)',
    'Flip both axes at once',
    'Live preview',
    'Drag-drop, click, or paste upload',
    'Download as PNG, JPG, or WebP',
    '100% browser-based, no server uploads',
    'No signup, no watermark',
  ],
};

// ─── JSON-LD: FAQPage (8 Q&As) ─────────────────────────────────────────────
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image flipper free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The image flipper is 100% free. No signup, no API key, no credit card. Flip unlimited images — photos, PNGs, JPGs, WebPs — for personal or commercial use. Free forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image flipper work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The image flipper uses the HTML5 Canvas API. When you click Flip Horizontal or Flip Vertical, your browser creates a canvas the same size as your image, translates the drawing context to a flipped origin, scales it by -1 on the chosen axis, then draws the image. The result is a brand-new image data URL that you can preview and download. No data leaves your device.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your image never leaves your browser. The flip happens 100% locally using the Canvas API. We do not upload, store, log, or transmit your image anywhere. You can use this tool on sensitive or private photos safely — even offline after the page loads.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between flip horizontal and flip vertical?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Flip horizontal mirrors the image left-to-right (every pixel swaps with the one across the vertical center line — text appears backwards). Flip vertical mirrors the image top-to-bottom (every pixel swaps with the one across the horizontal center line — the image appears upside-down). Flip Both applies both at once — equivalent to a 180-degree rotation.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I flip?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload PNG, JPG, JPEG, WebP, GIF (first frame), BMP, and other browser-supported image formats. You can download the flipped result as PNG (best for transparency), JPG (smallest file, no alpha), or WebP (modern, small, supports alpha).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I flip multiple images at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'This tool flips one image at a time so the live preview stays fast and simple. For batch flipping, you can open multiple browser tabs, or use our Bulk Image Resizer tool which supports folders of images. Each image is processed locally — never uploaded.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does flipping reduce image quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Flipping via the Canvas API is a lossless geometric transform — every pixel is moved to a new position but no pixel data is changed, recompressed, or resampled. The download is a fresh encode of the same pixels. Choose PNG for a guaranteed lossless result; JPG and WebP apply their normal compression on save.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the image flipper work offline?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, if you install QREndless as a PWA. After the first load, the page is cached by your service worker and the Canvas API runs locally — so you can flip images even with no internet connection. Without the PWA install, you need a connection to load the page first.',
      },
    },
  ],
};

// ─── JSON-LD: BreadcrumbList ───────────────────────────────────────────────
const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Flipper', item: 'https://qrendless.pro/image-flipper/' },
  ],
};

// ─── JSON-LD: ImageObject (Google Discover eligibility) ────────────────────
const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Flipper — Flip Images Horizontally or Vertically',
  description:
    'Free online image flipper tool. Mirror images left-right (horizontal flip), top-bottom (vertical flip), or both. 100% browser-based via Canvas API. No uploads, no signup, no watermark. Download as PNG, JPG, or WebP.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageFlipperPage() {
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
      <ImageFlipperClient />
    </>
  );
}
