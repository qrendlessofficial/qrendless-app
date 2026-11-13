import type { Metadata } from 'next';
import PdfBackgroundClient from './PdfBackgroundClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Background Tool — Add Color or Image Background'),
  description: buildSeoDescription('Add a background to any PDF: a color tint or a full-page image with cover, contain, or stretch fit. Apply to all pages or one page, control opacity, download instantly. 100% browser-based, no signup.'),
  keywords: [
    'pdf background',
    'add background to pdf',
    'pdf background color',
    'pdf background image',
    'change pdf background',
    'pdf page background',
    'pdf tint overlay',
    'pdf backdrop',
    'color pdf pages',
    'pdf cover image',
    'pdf background online free',
    'browser pdf background tool',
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
    canonical: 'https://qrendless.pro/pdf-background/',
    languages: {
      en: 'https://qrendless.pro/pdf-background/',
      'x-default': 'https://qrendless.pro/pdf-background/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Background Tool — Add Color or Image Background'),
    description: buildSeoDescription('Add a background to any PDF: a color tint or a full-page image. All pages or one, opacity control, instant download. 100% browser-based, no upload, no signup.'),
    url: 'https://qrendless.pro/pdf-background/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Background Tool — Color and Image Backgrounds | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Background Tool — Add Color or Image Background'),
    description: buildSeoDescription('Add a color tint or image background to any PDF with opacity control. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Background',
  description:
    'Free online PDF background tool. Adds a full-page color tint or image background to every page or a single page, with opacity, fit mode (cover, contain, stretch), and instant download. 100% browser-based using pdf-lib — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-background/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Full-page color tint with any hex color',
    'Image backgrounds in PNG, JPG, WebP, GIF, BMP, SVG',
    'Cover, contain, and stretch fit modes',
    'Opacity slider from 5% to 100%',
    'Apply to every page or one chosen page',
    'Instant download with before/after size report',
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
      name: 'Is the PDF background tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Style one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the background go behind the text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It is drawn as a full-page layer over your pages, so with a low opacity it reads like a tint behind the text. Keep the opacity slider low (20-40%) so black text stays perfectly readable.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which image formats work as a background?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG, JPG, WebP, GIF, BMP, and SVG. The image is normalized in your browser and placed full-page in cover, contain, or stretch mode.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I style only the first page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Switch "Apply to" to "This page only" and pick the page number. Perfect for cover pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Everything runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Background', item: 'https://qrendless.pro/pdf-background/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Background Tool — Color and Image Backgrounds',
  description:
    'Add a background to any PDF: a color tint or a full-page image. All pages or one, opacity control, instant download. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfBackgroundPage() {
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
      <PdfBackgroundClient />
    </>
  );
}
