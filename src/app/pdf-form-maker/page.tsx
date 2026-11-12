import type { Metadata } from 'next';
import PdfFormMakerClient from './PdfFormMakerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Form Maker — Create Fillable PDF Forms Online'),
  description: buildSeoDescription('Free online PDF form maker. Draw text fields, checkboxes, dropdowns, and radio buttons right on the page preview to prepare a form anyone can fill in Adobe Reader. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf form maker',
    'create fillable pdf',
    'prepare a form',
    'make pdf fillable',
    'add text field to pdf',
    'add checkbox to pdf',
    'create pdf form online free',
    'pdf form creator',
    'fillable pdf generator',
    'add dropdown to pdf',
    'add radio buttons to pdf',
    'pdf acroform creator',
    'make a pdf form online',
    'pdf form builder free',
    'create interactive pdf form',
    'pdf form fields tool',
    'turn pdf into fillable form',
    'editable pdf form maker',
    'no upload pdf form maker',
    'browser based pdf form creator',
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
    canonical: 'https://qrendless.pro/pdf-form-maker/',
    languages: {
      en: 'https://qrendless.pro/pdf-form-maker/',
      'x-default': 'https://qrendless.pro/pdf-form-maker/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Form Maker — Create Fillable PDF Forms Online'),
    description: buildSeoDescription('Free online PDF form maker. Draw text fields, checkboxes, dropdowns, and radio buttons on the page preview to prepare a form. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-form-maker/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Form Maker — Create Fillable PDF Forms Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Form Maker — Create Fillable PDF Forms Online'),
    description: buildSeoDescription('Free online PDF form maker. Draw text fields, checkboxes, dropdowns, and radio buttons on the page preview to prepare a form. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Form Maker',
  description:
    'Free online PDF form maker. Prepare a form by drawing text fields, checkboxes, dropdown lists, and radio groups right on the page preview. Every field is saved as a real fillable AcroForm field that works in Adobe Reader and any PDF app. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-form-maker/',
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
    'Draw text fields, checkboxes, dropdowns, and radio groups by dragging on the page preview',
    'Fields are saved as real fillable AcroForm fields, not flat drawings',
    'Auto-suggested unique field names with inline renaming',
    'Multiline option for text fields with automatic font size',
    'Type one choice per line to build dropdown option lists',
    'Radio buttons with the same group name work together as one choice',
    'Pick border and fill colors for every field',
    'Work page by page with prev/next navigation and a fields list',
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
      name: 'What is a fillable PDF form?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A fillable PDF form has real form fields inside it — text boxes you can type in, checkboxes you can tick, dropdowns you can pick from, and radio buttons. The fields live inside the file itself, so anyone can open the PDF in a reader, click a field, and fill it in. This tool adds those fields to your PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the form work in Adobe Reader and other PDF apps?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool creates standard AcroForm fields, the same kind Adobe Acrobat creates. They work in Adobe Acrobat Reader, Preview on Mac, Chrome and Edge viewers, Foxit, and mobile PDF apps. Anyone can fill the form and save a filled copy.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my file uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All rendering and form creation happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I place a field on the page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick a field type in the right panel — text field, checkbox, dropdown, or radio group — then press and drag on the page preview to draw the box where the field should go. The field appears as a dashed overlay box with its name. You can rename it, tune it, or delete it in the fields list.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is this different from the Form Filler tool?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The Form Filler tool fills fields that already exist in a PDF. The Form Maker (this tool) creates new fields on a PDF that has none — it prepares a form. A common workflow: build the form here first, then use the Form Filler later to fill it with real answers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add dropdowns and radio buttons?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. For a dropdown, draw the box and then type one choice per line in the fields list — the lines become the dropdown options. For a radio group, draw one small box per choice; boxes with the same group name work together, so picking one choice clears the others.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do radio groups work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A radio group is one question with several boxes. Give the group a name, then draw one box per choice on the page. Every box drawn while that group name is selected joins the group and gets a value like Choice 1, Choice 2, and so on. In the filled PDF, only one box in the group can be selected at a time.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit or remove a field after placing it?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every placed field is listed in the right panel with its name, type, and page number. Click a row to highlight it on the preview, type a new name to rename it, set options for dropdowns, or press the X to delete it. Clear page removes every field on the page you are viewing; Clear all removes everything.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Form Maker', item: 'https://qrendless.pro/pdf-form-maker/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Form Maker — Create Fillable PDF Forms Online',
  description:
    'Preview of the QREndless PDF form maker. Upload a PDF, pick a field type, drag on the page preview to place text fields, checkboxes, dropdowns, and radio groups, then create and download the fillable form. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfFormMakerPage() {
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
      <PdfFormMakerClient />
    </>
  );
}
