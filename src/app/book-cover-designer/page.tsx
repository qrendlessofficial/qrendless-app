import type { Metadata } from 'next';
import BookCoverDesignerClient from './BookCoverDesignerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Book Cover & Label Designer — Add QR Code + Barcode to Any Design'),
  description: buildSeoDescription('Design book covers, labels and packaging online free. Upload any Figma or Canva export, add QR codes, barcodes, text and images, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based.'),
  keywords: [
    'book cover designer',
    'book cover maker online free',
    'add barcode to design',
    'add qr code to design',
    'label designer online',
    'barcode label maker',
    'qr code label design',
    'isbn barcode on book cover',
    'product label designer',
    'packaging design tool online',
    'canva design with barcode',
    'figma design qr code',
    'free cover design tool',
    'brand label maker',
    'qr code on packaging',
    'barcode generator for labels',
    'print ready book cover',
    'design studio browser based',
    'qr barcode design tool',
    'free online label maker no signup',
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
    canonical: 'https://qrendless.pro/book-cover-designer/',
    languages: {
      en: 'https://qrendless.pro/book-cover-designer/',
      'x-default': 'https://qrendless.pro/book-cover-designer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Book Cover & Label Designer — Add QR Code + Barcode to Any Design'),
    description: buildSeoDescription('Design book covers, labels and packaging online free. Upload any Figma or Canva export, add QR codes, barcodes, text and images, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based.'),
    url: 'https://qrendless.pro/book-cover-designer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Book Cover & Label Designer — Add QR Code + Barcode to Any Design | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Book Cover & Label Designer — Add QR Code + Barcode to Any Design'),
    description: buildSeoDescription('Design book covers, labels and packaging online free. Upload any Figma or Canva export, add QR codes, barcodes, text and images, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Book Cover & Label Designer — QR + Barcode Studio',
  description:
    'Free online design studio for book covers, labels and packaging. Upload any design export (Figma, Canva, Photoshop or any image), add QR codes, barcodes, text and images, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/book-cover-designer/',
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Upload any design as canvas background — Figma, Canva, Photoshop exports, any image',
    'Add QR codes powered by the full QREndless QR engine (ECC, colors, quiet zone)',
    'Add every barcode type: Code 128/39/93, EAN-13/8, UPC-A/E, ISBN, ITF-14, Codabar, Pharmacode, GS1-128, Data Matrix, PDF417, Aztec',
    'A-to-Z typography: 30+ fonts, size, weight, color, alignment, letter spacing, line height, word wrap',
    'Separate image uploads — each file becomes its own movable layer',
    'Shapes, layer ordering, lock, visibility, duplicate, undo/redo, arrow-key nudging',
    'Canvas presets: book covers, labels, business cards, square posts, A4 posters, custom size',
    'Save/load project files for repeated redesigns',
    'Hi-res export 1x-4x: PNG, JPEG, WebP, print-ready PDF (300 DPI class)',
    '100% browser-based, no upload, no signup',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Can I upload a design made in Figma or Canva?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Export your design from Figma or Canva as PNG, JPEG, or WebP and upload it here as the canvas background. It becomes the base layer — you can then add QR codes, barcodes, text, shapes and extra images on top, reposition anything, and download the finished artwork.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the QR codes and barcodes real and scannable?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. QR codes come from the same engine that powers the QREndless QR generator, and barcodes are rendered by bwip-js — the industry-standard symbology library. Barcodes are drawn with their correct aspect ratio so they stay scannable, and exports at 2x-4x scale are print-safe.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which barcode types are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ISBN-13, ITF-14, Interleaved 2 of 5, Codabar, Pharmacode, GS1-128, QR Code, Data Matrix, PDF417 and Aztec — the full engine, not a subset.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my design uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool is 100% browser-based. Your design, images and project files are processed locally with the HTML5 Canvas API and local JavaScript libraries. Nothing is transmitted, stored, or logged anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What formats can I download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG (lossless, transparency-safe), JPEG (smallest for photos), WebP (modern compression), and print-ready PDF sized exactly to your canvas. Scale multipliers 1x-4x let a 6×9 inch book cover export at 1800×2700 px — true 300 DPI.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I save my work and redesign later?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Save the project as a .json file from the Export tab — it stores every layer, font choice, QR and barcode setting inside one portable file. Load it back anytime to tweak text, swap the barcode, or reuse the layout for your next product.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Book Cover & Label Designer', item: 'https://qrendless.pro/book-cover-designer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Book Cover & Label Designer — Add QR Code + Barcode to Any Design',
  description:
    'Free online design studio for book covers, labels and packaging. Upload any design export, add QR codes, barcodes, text and images, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function Page() {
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
      <BookCoverDesignerClient />
    </>
  );
}
