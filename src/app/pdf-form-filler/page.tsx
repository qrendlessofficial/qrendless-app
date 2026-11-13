import type { Metadata } from 'next';
import PdfFormFillerClient from './PdfFormFillerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Form Filler Online — Fill & Flatten PDF Forms'),
  description: buildSeoDescription('Fill PDF form fields online — text boxes, checkboxes, radio groups, dropdowns. Optional flattening locks answers in. 100% browser-based, no signup, no upload, no watermark.'),
  keywords: [
    'pdf form filler',
    'fill pdf form online',
    'pdf form filler free',
    'fill out pdf forms',
    'flatten pdf form',
    'pdf acroform filler',
    'complete pdf form online',
    'pdf checkbox filler',
    'fill pdf application form',
    'online form filler no upload',
    'browser-based pdf form filler',
    'pdf flattening tool',
    'fillable pdf',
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
    canonical: 'https://qrendless.pro/pdf-form-filler/',
    languages: {
      en: 'https://qrendless.pro/pdf-form-filler/',
      'x-default': 'https://qrendless.pro/pdf-form-filler/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Form Filler Online — Fill & Flatten PDF Forms'),
    description: buildSeoDescription('Fill PDF form fields online — text, checkboxes, radios, dropdowns. Optional flattening. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-form-filler/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Form Filler — Fill & Flatten PDF Forms | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Form Filler Online — Fill & Flatten PDF Forms'),
    description: buildSeoDescription('Fill PDF form fields online — text, checkboxes, radios, dropdowns. Optional flattening. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Form Filler',
  description:
    'Free online PDF form filler. Lists every fillable field in your PDF — text boxes, checkboxes, radio groups, dropdowns, and option lists — then writes your values into the form. Optional flattening bakes answers into the page. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-form-filler/',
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
    'Lists every form field with name, type, and current value',
    'Fill text boxes, checkboxes, radio groups, dropdowns, option lists',
    'Clear fields button resets every answer',
    'Optional flatten — bake answers into the page permanently',
    'Live filled-fields counter',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF form filler free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Fill one form or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What kinds of form fields can it fill?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Text boxes, checkboxes, radio button groups, and dropdown lists (including multi-select lists). Signature fields and plain buttons must be handled in your PDF reader.',
      },
    },
    {
      '@type': 'Question',
      name: 'What does "Flatten after filling" do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Flattening bakes your answers permanently into the page. After flattening, nobody can change the values in a PDF editor — the form becomes a regular page. Keep an unflattened original if you may need to edit later.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All form filling happens inside your browser using pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Form Filler', item: 'https://qrendless.pro/pdf-form-filler/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Form Filler — Fill & Flatten PDF Forms',
  description:
    'Fill PDF form fields online — text boxes, checkboxes, radio groups, dropdowns. Optional flattening. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfFormFillerPage() {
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
      <PdfFormFillerClient />
    </>
  );
}
