import type { Metadata } from 'next';
import ImageBorderClient from './ImageBorderClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Border Adder — Add Frame to Photo Online | QREndless'),
  description: buildSeoDescription('Add border to image online free. Solid, double, rounded styles, custom width, color, inner padding. JPG, PNG, WebP. No upload, 100% browser-based.'),
  keywords: [
    'image border',
    'add border to image',
    'add frame to photo',
    'image frame online',
    'photo border maker',
    'border around image',
    'free image border',
    'online image border',
    'picture border tool',
    'image outline online',
    'add white border to photo',
    'image padding tool',
    'image frame generator',
    'solid border image',
    'double border image',
    'rounded border image',
    'color border photo',
    'custom border image',
    'photo border adder free',
    'browser-based image border no upload',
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
    canonical: 'https://qrendless.pro/image-border/',
    languages: {
      en: 'https://qrendless.pro/image-border/',
      'x-default': 'https://qrendless.pro/image-border/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Border Adder — Add Frame to Photo Online | QREndless'),
    description: buildSeoDescription('Add border to image online free. Solid, double, rounded styles, custom width, color, inner padding. JPG, PNG, WebP. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-border/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Border Adder — Add Frame to Photo Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Border Adder — Add Frame to Photo Online | QREndless'),
    description: buildSeoDescription('Add border to image online free. Solid, double, rounded styles, custom width, color, inner padding. JPG, PNG, WebP. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Border',
  description:
    'Free online image border adder. Add a colored border or frame to any image. Choose solid, double, or rounded border styles. Set border width, color, inner padding, and background. Download as PNG, JPG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark on output.',
  url: 'https://qrendless.pro/image-border/',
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
    'Add a colored border or frame to JPG, PNG, WebP, GIF, and BMP',
    'Solid, double, or rounded border styles',
    'Custom border width (1 to 100px) and color',
    'Inner padding between image and border',
    'Custom background color behind the image',
    'Live preview of the bordered image',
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
      name: 'Is the image border tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no daily limit. Border one image or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image border tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You upload an image. Choose a border style (solid, double, or rounded). Set the border width, color, inner padding, and background color. The bordered image is drawn using the Canvas API and you download it as PNG, JPG, or WebP. Nothing is uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All bordering happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What border styles can I add?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick from three styles: Solid (a single line border), Double (two parallel lines with a gap), or Rounded (border with rounded corners). Set the width from 1 to 100px and choose any color.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I set the inner padding and background?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Inner padding adds space between your image and the border (0 to 100px). Background color fills that padding area with any color you choose — useful for fitting images into a square or matching a brand color.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add a white border to my photo?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Set the border color to white, choose a width (10 to 30px is common for Instagram-style borders), and click Download. Your photo gets an instant white frame.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I add a border to?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP. You can download the bordered image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the output image have a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool does not add its own logo, branding, or link. The only border on the output is the one you designed. The file is clean and yours to keep.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Border', item: 'https://qrendless.pro/image-border/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Border — Add Frame to Photo Online',
  description:
    'Free online image border adder. Add a colored border or frame to any image. Solid, double, or rounded styles. Custom width, color, inner padding, and background. 100% browser-based — no server upload, no signup, no watermark on output.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageBorderPage() {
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
      <ImageBorderClient />
    </>
  );
}
