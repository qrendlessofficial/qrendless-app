import type { Metadata } from 'next';
import PdfCropClient from './PdfCropClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages'),
  description: buildSeoDescription('Free online PDF crop tool. Drag to crop every page or give each page its own crop — choose CropBox, TrimBox, BleedBox, ArtBox or MediaBox. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf crop',
    'crop pdf',
    'pdf cropper',
    'crop pdf online',
    'free pdf crop',
    'crop pdf pages',
    'trim pdf margins',
    'crop pdf margins',
    'pdf trim',
    'cut pdf',
    'pdf crop tool',
    'pdf crop no signup',
    'pdf crop browser based',
    'pdf crop no watermark',
    'pdf crop specific pages',
    'reduce pdf margins',
    'pdf page crop online',
    'crop pdf white space',
    'pdf cropbox',
    'pdf trimbox',
    'pdf bleedbox',
    'pdf artbox',
    'pdf mediabox',
    'set page boxes',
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
    canonical: 'https://qrendless.pro/pdf-crop/',
    languages: {
      en: 'https://qrendless.pro/pdf-crop/',
      'x-default': 'https://qrendless.pro/pdf-crop/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages'),
    description: buildSeoDescription('Free online PDF crop tool. Drag to crop every page or give each page its own crop — CropBox, TrimBox, BleedBox, ArtBox or MediaBox. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-crop/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Crop Online — Crop PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Crop Online — Crop PDF Pages'),
    description: buildSeoDescription('Free online PDF crop tool. Drag to crop every page or give each page its own crop — CropBox, TrimBox, BleedBox, ArtBox or MediaBox. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Crop',
  description:
    'Free online PDF crop tool. Drag 8 handles to crop every page or give each page its own crop, and choose which PDF page box receives the rectangle — CropBox, TrimBox, BleedBox, ArtBox or MediaBox. Every box is verified inside the saved file. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-crop/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Drag 8 handles to crop visually on the page',
    'Give each page its own crop with the 1-by-1 page slider',
    'Choose CropBox, TrimBox, BleedBox, ArtBox or MediaBox',
    'Type exact width and height in points',
    'Aspect ratio presets (1:1, 16:9, A4, Letter and more)',
    'Crop all pages or specific pages (e.g. 1, 3, 5-7)',
    'See page dimensions before and after',
    'Every box is verified inside the saved PDF',
    'Crop is saved permanently in the PDF',
    'Works on any PDF size',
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
      name: 'Is the PDF crop tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Crop one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF crop tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf-lib and renders the pages with pdf.js. You slide through the pages 1-by-1 and drag 8 handles to draw a crop box right on each page (or type exact width and height in points, or snap to an aspect ratio). You pick which of the five PDF page boxes receives the rectangle — CropBox, TrimBox, BleedBox, ArtBox or MediaBox — then click Crop PDF. The tool sets the chosen box on every target page, re-opens the saved file and verifies every box landed exactly where you drew it, then offers the download. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All cropping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What do the points (pt) units mean?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Points (pt) are the PDF\'s native unit — 1 point is about 1/72 of an inch. A standard letter page is 612 by 792 points. The Crop Size inputs and the page dimension readouts in this tool are both in points, so what you type is exactly what gets written into the PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I crop only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick "Specific pages" and either slide to each page and draw its own crop, or type a list like "1, 3, 5-7". Page numbers start at 1. Commas list single pages and dashes give a range. Every page you list gets the crop applied. The rest keep their original size.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between CropBox, TrimBox, BleedBox, ArtBox and MediaBox?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'CropBox is the visible page area — every PDF viewer displays it, so cropping the CropBox shows immediately. MediaBox is the physical page size; changing it resizes the real page. TrimBox, BleedBox and ArtBox are print-production boxes that print shops and layout apps read, but viewers keep displaying the CropBox, so setting them does not change what you see on screen. This tool writes the box you pick accurately and verifies it inside the saved file before you download.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the crop permanent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any PDF viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does cropping delete the cropped-out content?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Cropping only changes the crop box — the visible area of each page. The original content is still inside the PDF, just hidden from view. To remove the hidden content fully (and reduce file size), use the PDF Compressor tool after cropping. Some advanced viewers may show the hidden area if the user disables the crop box.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if I crop too much and cut off important content?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Just upload the original PDF again and use smaller margins. The tool always works on the original file you upload, so you can start over any time. It never modifies the file you pick — it builds a new cropped copy and lets you download that.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Crop', item: 'https://qrendless.pro/pdf-crop/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Crop Online — Crop PDF Pages',
  description:
    'Preview of the QREndless PDF crop tool. Upload a PDF, drag 8 handles to draw the crop box on each page, choose CropBox, TrimBox, BleedBox, ArtBox or MediaBox, apply to all pages or specific pages, then download the cropped PDF. 100% browser-based using pdf-lib.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfCropPage() {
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
      <PdfCropClient />
    </>
  );
}
