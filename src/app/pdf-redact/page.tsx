import type { Metadata } from 'next';
import PdfRedactClient from './PdfRedactClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Redaction Online — Black Out Text in PDF | QREndless'),
  description: buildSeoDescription('Free online PDF redaction tool. Search any word or phrase in your PDF and black out every match with a solid black rectangle. 100% browser-based using pdf.js and pdf-lib — no signup, no watermark, no server upload. Your PDF never leaves your device.'),
  keywords: [
    'pdf redaction',
    'redact pdf online',
    'free pdf redaction',
    'black out pdf text',
    'redact pdf free',
    'pdf redactor',
    'redact text in pdf',
    'pdf redaction tool',
    'redact pdf no signup',
    'redact pdf browser based',
    'redact pdf no watermark',
    'pdf text blackout',
    'hide text in pdf',
    'cover pdf text',
    'pdf censor tool',
    'redact pdf online free',
    'pdf redaction online',
    'free pdf redactor',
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
    canonical: 'https://qrendless.pro/pdf-redact/',
    languages: {
      en: 'https://qrendless.pro/pdf-redact/',
      'x-default': 'https://qrendless.pro/pdf-redact/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Redaction Online — Black Out Text in PDF | QREndless'),
    description: buildSeoDescription('Free online PDF redaction tool. Search a word or phrase and black out every match in your PDF. 100% browser-based — no signup, no server upload.'),
    url: 'https://qrendless.pro/pdf-redact/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Redaction — Black Out Text in PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Redaction Online — Black Out Text in PDF | QREndless'),
    description: buildSeoDescription('Free online PDF redaction tool. Search a word or phrase and black out every match in your PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Redaction',
  description:
    'Free online PDF redaction tool. Search any word or phrase in your PDF and black out every match with a solid black rectangle. The tool finds text with pdf.js, then draws black boxes on top with pdf-lib. 100% browser-based — no server uploads, no signup, no watermark. Note: this covers text with black rectangles. For true redaction (removing text data from the file), use Adobe Acrobat.',
  url: 'https://qrendless.pro/pdf-redact/',
  applicationCategory: 'SecurityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Search a word or phrase across the whole PDF',
    'Finds every match on every page',
    'Blacks out each match with a solid rectangle',
    'Shows the count of redactions before download',
    'Case-insensitive matching by default',
    'Optional case-sensitive and whole-word modes',
    '100% browser-based using pdf.js and pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF redaction tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Redact one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF redaction tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF twice inside your browser. First it uses pdf.js to read the text on every page and find every match for your keyword (with its position and size). Then it uses pdf-lib to load the same PDF and draw a solid black rectangle on top of every match. The new PDF is saved for you to download. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All text search and redaction happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does this tool really remove the text from the PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. This tool covers the matching text with a solid black rectangle drawn on top of the page. The text itself is still inside the PDF file. Anyone with a PDF editor can move or delete the black boxes and the text shows again. For true redaction that removes the text data from the file, use Adobe Acrobat or another full PDF editor. This tool is the easy, free way to visually hide text in a PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I redact a scanned PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Scanned PDFs are images, not text. This tool searches the text layer inside a real PDF. If the PDF is just photos of pages, there is no text layer to search and no matches will be found. Run an OCR tool first to add a text layer, then use this redaction tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between case-sensitive and whole-word modes?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'By default the tool is case-insensitive (so "john" finds "John" and "JOHN"). Turn on case-sensitive to match only the exact case you typed. Turn on whole-word to match only the full word (so "john" matches "John" but not "Johnson"). Both options can be combined.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the redaction boxes line up exactly with the text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Usually yes. The tool reads the exact position and size of each text item from the PDF and draws a black rectangle that covers it. In rare cases (custom fonts, unusual text spacing) the box may be slightly too small or too large. The tool adds a small padding to make sure the text is fully covered. You can preview the result by opening the downloaded PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I redact a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then redact that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Redact', item: 'https://qrendless.pro/pdf-redact/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Redaction — Black Out Text in PDF',
  description:
    'Preview of the QREndless PDF redaction tool. Upload a PDF, type a keyword, find every match, and black out all of them. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfRedactPage() {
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
      <PdfRedactClient />
    </>
  );
}
