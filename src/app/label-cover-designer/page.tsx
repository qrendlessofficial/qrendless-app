import type { Metadata } from 'next';
import BookCoverDesignerClient from './BookCoverDesignerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Label Designer — Product, Shipping & Barcode Labels with QR'),
  description: buildSeoDescription('Design product labels, shipping labels, thermal roll labels, price tags and jar stickers online free. Real QR codes, 100+ barcode types, print-ready PDF at 300 DPI. 100% browser-based, no signup.'),
  keywords: [
    'label designer online free',
    'label maker online',
    'shipping label maker',
    'product label designer',
    'barcode label maker',
    'thermal label template',
    'zebra label designer',
    'dymo label template',
    '4x6 shipping label template',
    'price tag maker',
    'jar label template',
    'bottle label designer',
    'qr code label design',
    'add barcode to label',
    'upc label maker',
    'ean-13 label template',
    'sticker designer online',
    'hang tag maker',
    'address label template',
    'print ready label pdf',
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
    canonical: 'https://qrendless.pro/label-cover-designer/',
    languages: {
      en: 'https://qrendless.pro/label-cover-designer/',
      'x-default': 'https://qrendless.pro/label-cover-designer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Label Designer — Product, Shipping & Barcode Labels with QR'),
    description: buildSeoDescription('Design product labels, shipping labels, thermal roll labels, price tags and jar stickers online free. Real QR codes, 100+ barcode types, print-ready PDF at 300 DPI. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/label-cover-designer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Label & Cover Designer — Product, Shipping & Barcode Labels with QR | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Label Designer — Product, Shipping & Barcode Labels with QR'),
    description: buildSeoDescription('Design product labels, shipping labels, thermal roll labels, price tags and jar stickers online free. Real QR codes, 100+ barcode types, print-ready PDF at 300 DPI. 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Label & Cover Designer — QR + Barcode Studio',
  description:
    'Free online label design studio for every real-world label job: product and packaging labels, shipping labels, thermal roll sizes (Zebra, DYMO, Brother), price tags, hang tags, jar and bottle stickers. Add real QR codes and 100+ barcode symbologies, then download hi-res PNG, JPEG, WebP or print-ready PDF. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/label-cover-designer/',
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
    'Real-world label canvas presets: shipping 4×6"/4×4"/4×3", letter & A4 sheets, product 4×2"/3×2"/3×1.5", bottle and wine labels, thermal rolls 100×150/100×100/80×80/58×40/58×30 mm, price tags, hang tags, round stickers, jar lids, CD/DVD',
    'Add QR codes powered by the full QREndless QR engine (ECC, colors, quiet zone)',
    'Add every barcode type: UPC-A/E, EAN-13/8, ISBN, Code 128/39/93, ITF-14, GS1-128, GS1 DataBar, MSI, Data Matrix, PDF417, Aztec and 100+ more',
    'Label-first starter templates: thermal shipping, address labels, fragile stickers, UPC retail labels, honey jar rounds, wine bottles, Wi-Fi QR stickers, hang tags, asset tags',
    'Upload your own artwork as the label background (Figma, Canva, any image)',
    'A-to-Z typography: 30+ fonts, size, weight, color, alignment, letter spacing, line height, word wrap, curved text for round labels',
    'Shapes, icons, layer ordering, lock, visibility, duplicate, undo/redo, arrow-key nudging',
    'Save/load project files for repeated label batches',
    'Hi-res export 1x-4x: PNG, JPEG, WebP, print-ready PDF (300 DPI class) sized exactly to the roll or sheet',
    '100% browser-based, no upload, no signup',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Which label sizes and printers does this tool support?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Every common label format: shipping labels (4×6", 4×4", 4×3"), full letter/A5/A4 sheets for laser and inkjet printers, product and bottle labels, price tags, hang tags, round jar stickers, CD/DVD discs — plus true thermal roll sizes in millimeters (100×150, 100×100, 80×80, 58×40, 58×30) for Zebra, DYMO, Brother and Xprinter label printers. You can also set any custom size.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the barcodes real and scannable?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Barcodes are rendered by bwip-js — the industry-standard symbology library — with their correct aspect ratio so they stay scannable. UPC-A, EAN-13, EAN-8, ISBN, Code 128, Code 39, ITF-14, GS1-128 and 100+ more types are supported, the same catalog that powers the QREndless Barcode Generator.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I print on a thermal label printer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Design at a thermal roll size (for example Thermal 100×150mm for 4×6" shipping rolls), then export PNG or PDF at 2x–4x scale. The exported image matches the roll dimensions your printer driver expects, so it feeds correctly through Zebra, DYMO, Brother and Xprinter thermal printers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use my own artwork as the label background?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Upload any PNG, JPEG or WebP as the canvas background — your logo, an export from Figma or Canva, a product photo — then add barcodes, QR codes, text, shapes and icons on top. Every layer stays editable and movable.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my design uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool is 100% browser-based. Your labels, artwork and project files are processed locally with the HTML5 Canvas API and local JavaScript libraries. Nothing is transmitted, stored, or logged anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What formats can I download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG (lossless, transparency-safe), JPEG, WebP, and print-ready PDF sized exactly to your label. Scale multipliers 1x–4x let a 4×6" label export at 1600×2400 px — true 300 DPI.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Label & Cover Designer', item: 'https://qrendless.pro/label-cover-designer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Label & Cover Designer — Product, Shipping & Barcode Labels with QR',
  description:
    'Free online label design studio for product labels, shipping labels, thermal roll sizes, price tags, hang tags and jar stickers. Add real QR codes and 100+ barcode types, then download hi-res PNG, JPEG, WebP or PDF. 100% browser-based.',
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
