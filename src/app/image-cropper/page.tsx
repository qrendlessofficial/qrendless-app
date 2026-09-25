import type { Metadata } from 'next';
import ImageCropperClient from './ImageCropperClient';

export const metadata: Metadata = {
  title: 'Free Image Cropper Online — Crop Images to Any Size | QREndlessPro',
  description:
    'Free online image cropper. Crop images to any size, aspect ratio (1:1, 4:3, 16:9, 9:16, 3:4, 2:3), or circle shape. 100% browser-based with HTML5 Canvas — no upload, no signup. Download as PNG, JPG, WebP.',
  keywords: [
    'image cropper',
    'online image cropper',
    'free image cropper',
    'crop image online',
    'image cropping tool',
    'crop pictures online',
    'photo cropper',
    'crop photo online',
    'rectangle crop image',
    'circle crop image',
    'crop image to size',
    'crop image aspect ratio',
    'crop image 1:1',
    'crop image 16:9',
    'crop image for instagram',
    'crop image for youtube thumbnail',
    'browser image cropper',
    'no upload image cropper',
    'private image cropper',
    'crop png online',
    'crop jpg online',
    'crop webp online',
    'canvas image cropper',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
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
    canonical: 'https://qrendless.pro/image-cropper/',
    languages: {
      en: 'https://qrendless.pro/image-cropper/',
      'x-default': 'https://qrendless.pro/image-cropper/',
    },
  },
  openGraph: {
    title: 'Free Image Cropper Online — Crop Images to Any Size | QREndlessPro',
    description:
      'Crop images to any size, aspect ratio (1:1, 16:9, 9:16), or circle. 100% browser-based — no upload, no signup. Download as PNG, JPG, WebP.',
    url: 'https://qrendless.pro/image-cropper/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      { url: '/og-image.png', width: 1200, height: 630, alt: 'Free Image Cropper Online — QREndlessPro' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Image Cropper Online — Crop Images to Any Size | QREndlessPro',
    description: 'Crop images to any size, aspect ratio, or circle. 100% browser-based. Download PNG, JPG, WebP.',
    images: ['/og-image.png'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image cropper free to use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no account, no API key, no credit card. Crop unlimited images for free, forever. Use it for personal, school, or business work.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The image cropper runs 100% in your browser using the HTML5 Canvas API. Your image never leaves your device. There is no upload, no server processing, and no logging. This is great for private or sensitive photos.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I upload?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload PNG, JPG (JPEG), WebP, GIF (first frame), and BMP. Drag and drop a file, click to browse, or paste an image from your clipboard. Large images up to 50 megapixels are supported, depending on your device memory.',
      },
    },
    {
      '@type': 'Question',
      name: 'What output formats can I download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can download the cropped image as PNG (lossless, supports transparency), JPG (small file, no transparency), or WebP (modern, small file, supports transparency). Pick the format that fits your project.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I crop to a specific aspect ratio like 1:1 or 16:9?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick from preset ratios: Free, 1:1 (square, Instagram), 4:3, 3:2, 16:9 (YouTube thumbnail, widescreen), 9:16 (Stories, TikTok, Reels), 3:4, and 2:3. The crop box snaps to the chosen ratio as you drag.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I make a circular crop?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Choose the Circle crop mode, drag to select a region, and the result is a circle cut out of your image. Download as PNG or WebP to keep the transparent corners. JPG does not support transparency.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the image cropper work on mobile?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The cropper is fully responsive and uses touch events. Drag with one finger to draw a crop box on any phone or tablet. The layout adapts to small screens so the crop area stays usable.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I crop very large images?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, up to what your device can handle. The browser canvas has limits that vary by device (usually around 4096 to 8192 pixels per side, or 100 megapixels total). If your image is larger, the cropper still works on the displayed size and gives you a cropped result at the natural resolution of the selected region.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Free Image Cropper',
  description:
    'Free online image cropper. Crop images to any size, aspect ratio (1:1, 4:3, 3:2, 16:9, 9:16, 3:4, 2:3), or circle shape. 100% browser-based with the HTML5 Canvas API — no upload, no signup. Download as PNG, JPG, or WebP. Drag-drop, click, or paste to upload. Mobile-first responsive design.',
  url: 'https://qrendless.pro/image-cropper/',
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
  featureList: [
    'Rectangle crop',
    'Circle crop',
    'Aspect ratio presets: 1:1, 4:3, 3:2, 16:9, 9:16, 3:4, 2:3',
    'Live preview',
    'PNG, JPG, WebP download',
    'Drag-drop, click, paste upload',
    '100% browser-based, no upload',
    'Mobile-first responsive',
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Cropper', item: 'https://qrendless.pro/image-cropper/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.png',
  url: 'https://qrendless.pro/og-image.png',
  name: 'Free Image Cropper Online — QREndlessPro',
  description: 'Free browser-based image cropper with rectangle and circle crop modes, aspect ratio presets (1:1, 16:9, 9:16), and PNG/JPG/WebP download. No upload, no signup.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndlessPro',
  creator: { '@type': 'Organization', name: 'QREndlessPro' },
  copyrightNotice: 'QREndlessPro',
};

export default function ImageCropperPage() {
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
      <ImageCropperClient />
    </>
  );
}
