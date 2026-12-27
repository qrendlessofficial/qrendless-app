import type { Metadata } from 'next';
import PdfWatermarkClient from './PdfWatermarkClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Watermark Online — Add Watermark to PDF'),
  description: buildSeoDescription('Free online PDF watermark. Add a text or logo watermark to every page of a PDF. Pick text or an image logo, font size, color, opacity, position, rotation, and page range. No signup, no watermark from us, no server upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf watermark',
    'add watermark to pdf',
    'watermark pdf online',
    'free pdf watermark',
    'text watermark pdf',
    'watermark pdf free',
    'pdf watermark online',
    'stamp pdf online',
    'add text to pdf',
    'watermark pdf pages',
    'transparent watermark pdf',
    'rotate watermark pdf',
    'custom pdf watermark',
    'pdf watermark tool',
    'pdf watermark no signup',
    'pdf watermark browser based',
    'add logo text to pdf',
    'overlay text on pdf',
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
    canonical: 'https://qrendless.pro/pdf-watermark/',
    languages: {
      en: 'https://qrendless.pro/pdf-watermark/',
      'x-default': 'https://qrendless.pro/pdf-watermark/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Watermark Online — Add Watermark to PDF'),
    description: buildSeoDescription('Free online PDF watermark. Add text watermark with custom font size, color, opacity, position, and rotation to every page. 100% browser-based with pdf-lib — no signup, no watermark from us.'),
    url: 'https://qrendless.pro/pdf-watermark/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Watermark — Add Watermark to PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Watermark Online — Add Watermark to PDF'),
    description: buildSeoDescription('Free online PDF watermark. Add text watermark to every page. Pick font size, color, opacity, position, rotation. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Watermark',
  description:
    'Free online PDF watermark. Upload a PDF, type your watermark text or upload a logo image, pick a font size, color, opacity, position, rotation, and page range, then download a new PDF with the watermark drawn on the pages you picked. 100% browser-based using pdf-lib — no server upload, no signup, no watermark from us.',
  url: 'https://qrendless.pro/pdf-watermark/',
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
    'Add a text watermark to every page of a PDF',
    'Add a logo image watermark (PNG, JPG, WebP, GIF, BMP, SVG — PNG keeps transparency)',
    'Pick the watermark text, font size, and color',
    'Set opacity from 10% to 100%',
    'Choose a position: center, corner, or edge — or drag it anywhere in the live preview',
    'Rotate the watermark by any angle',
    'Apply to all pages or a custom page range',
    'Preview any page before you stamp',
    '100% browser-based using pdf-lib',
    'No signup, no watermark from us, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF watermark tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no daily limit. We do not add our own watermark to your file. Watermark one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF watermark tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It then loops through every page and calls page.drawText() with your text, font size, color, opacity, rotation, and position. The result is saved as a new PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All watermarking happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I pick the position of the watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Choose Center, Top-left, Top-right, Bottom-left, Bottom-right, Top-center, Bottom-center, Left-center, or Right-center. The tool calculates the right x and y for each page based on the page size.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I make the watermark transparent?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The opacity slider runs from 10% to 100%. Lower opacity makes a faint, see-through watermark behind the text. Higher opacity makes a solid, bold watermark on top.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I rotate the watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick any rotation from -180° to +180°. Common choices are 0° (straight), 45° (diagonal), and -45° (the other diagonal). A diagonal watermark across the center is the classic draft stamp look.',
      },
    },
    {
      '@type': 'Question',
      name: 'What font does the watermark use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You pick the font. There are 17 choices: three standard PDF fonts (Helvetica, Times, Courier — each with bold and italic variants, built into every PDF viewer so they add almost nothing to the file size) plus 14 premium fonts (sans, serif, signature scripts, and display faces). Premium fonts are embedded into the watermarked PDF, so they display correctly on any device even without the font installed.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add an image or logo watermark instead of text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Switch the Watermark type toggle to Logo (image) and upload your image — PNG (keeps transparent backgrounds), JPG, WebP, GIF, BMP, or SVG. Set the logo size, opacity, position, rotation, and Mosaic tiling exactly like a text watermark. The image is embedded into the PDF right in your browser — it is never uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I watermark only specific pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. In the Apply to pages section pick Custom range, set From and To, and tap Add — add as many ranges as you need. Only those pages get the stamp and the rest stay clean. All pages (the default) keeps stamping every page.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Watermark', item: 'https://qrendless.pro/pdf-watermark/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Watermark — Add Watermark to PDF',
  description:
    'Free online PDF watermark. Add a text watermark to every page with custom font size, color, opacity, position, and rotation. 100% browser-based — no server upload, no signup, no watermark from us.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfWatermarkPage() {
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
      <PdfWatermarkClient />
    </>
  );
}
