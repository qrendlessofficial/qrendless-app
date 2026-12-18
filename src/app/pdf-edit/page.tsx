import type { Metadata } from 'next';
import PdfEditClient from './PdfEditClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Editor Online — Edit Text, Shapes, Images'),
  description: buildSeoDescription('Free online PDF editor. Add text, images, shapes, highlights, whiteout boxes, and freehand drawings on any page. Move, resize, undo, redo, and save a clean PDF. No signup, no watermark, no server upload. 100% browser-based.'),
  keywords: [
    'pdf editor',
    'pdf editor online',
    'free pdf editor',
    'edit pdf online',
    'edit pdf free',
    'add text to pdf editor',
    'add image to pdf editor',
    'draw on pdf',
    'highlight pdf online',
    'whiteout pdf',
    'pdf whiteout tool',
    'annotate and edit pdf',
    'pdf editor no signup',
    'pdf editor no watermark',
    'pdf editor browser based',
    'edit pdf without adobe',
    'online pdf editor free no upload',
    'pdf editor with undo redo',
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
    canonical: 'https://qrendless.pro/pdf-edit/',
    languages: {
      en: 'https://qrendless.pro/pdf-edit/',
      'x-default': 'https://qrendless.pro/pdf-edit/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Editor Online — Edit Text, Shapes, Images'),
    description: buildSeoDescription('Free online PDF editor. Add text, images, shapes, highlights, whiteout, and drawings. Undo, redo, save. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-edit/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Editor — Edit Text, Shapes, Images | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Editor Online — Edit Text, Shapes, Images'),
    description: buildSeoDescription('Free online PDF editor. Add text, images, shapes, highlights, whiteout, drawings. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Edit',
  description:
    'Free online PDF editor. Add text, images, rectangles, ellipses, lines, highlights, whiteout boxes, and freehand drawings on any page of your PDF. Move, resize, and restyle objects, undo and redo every change, and save a clean edited PDF. Works page by page across the whole document. 100% browser-based using pdf-lib and pdf.js — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-edit/',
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
    'Add text anywhere on any page',
    'Insert images and logos',
    'Draw rectangles, ellipses, and lines',
    'Freehand pen drawing',
    'Semi-transparent highlight boxes',
    'Whiteout boxes to cover content',
    'Move and resize objects',
    'Color, stroke width, and font size controls',
    'Full undo and redo history',
    'Page-by-page editing with filmstrip navigation',
    'Saves a clean PDF with pdf-lib',
    '100% browser-based — no server upload',
    'No signup, no watermark',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF editor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What can I add with the PDF editor?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Nine tools cover the everyday jobs: text boxes with your chosen font size and color, images and logos from your device, rectangles, ellipses, straight lines, a freehand pen, semi-transparent highlight boxes, whiteout boxes that cover content with solid white, and a select tool to move, resize, restyle, or delete anything you placed.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All editing and saving happens inside your browser using pdf-lib and pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit the text that is already inside my PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Not directly. Existing PDF text is stored in complex page streams, so most free editors — including this one — do not rewrite it. The standard workflow is to cover the old text with a whiteout box and type the replacement next to it with the text tool. Everything you add is fully editable: move it, restyle it, or delete it at any time before you save.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I undo a mistake?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every change you commit — added, moved, resized, restyled, or deleted — is recorded. Click Undo to step back and Redo to step forward, or use Ctrl+Z and Ctrl+Shift+Z on your keyboard. The history remembers dozens of steps.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit different pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click a page in the filmstrip above the canvas to switch pages. Your objects stay on the page you drew them on. When you save, every page keeps its own edits.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the edited PDF keep its quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The editor draws your additions onto the original PDF with pdf-lib — the original pages are not re-rendered or recompressed. Your original text and images stay exactly as they were, and your additions are saved as clean vector shapes and text.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which fonts can I use for added text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The text tool uses the Helvetica font family built into every PDF viewer, in regular and bold. This keeps the saved file small and the text readable on every device — no font downloads, no missing-font surprises.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Edit', item: 'https://qrendless.pro/pdf-edit/' },
  ],
};

export default function PdfEditPage() {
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
      <PdfEditClient />
    </>
  );
}
