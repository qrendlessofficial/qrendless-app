import type { Metadata } from 'next';
import HtmlToPdfClient from './HtmlToPdfClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free HTML to PDF Converter Online — Convert Web Page to PDF | QREndless'),
  description: buildSeoDescription('Free online HTML to PDF converter. Paste HTML code or enter a URL, click convert, download a PDF. No signup, no watermark, no server upload. 100% browser-based — your content never leaves your device.'),
  keywords: [
    'html to pdf',
    'html to pdf converter',
    'convert html to pdf',
    'web page to pdf',
    'html to pdf online',
    'free html to pdf',
    'html to pdf free',
    'url to pdf',
    'webpage to pdf',
    'save web page as pdf',
    'html to pdf no signup',
    'html to pdf browser based',
    'html to pdf no watermark',
    'html to pdf converter online',
    'html code to pdf',
    'html file to pdf',
    'web to pdf',
    'print html to pdf',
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
    canonical: 'https://qrendless.pro/html-to-pdf/',
    languages: {
      en: 'https://qrendless.pro/html-to-pdf/',
      'x-default': 'https://qrendless.pro/html-to-pdf/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free HTML to PDF Converter Online — Convert Web Page to PDF | QREndless'),
    description: buildSeoDescription('Free online HTML to PDF converter. Paste HTML code or enter a URL, click convert, download a PDF. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/html-to-pdf/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free HTML to PDF Converter — Convert Web Page to PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free HTML to PDF Converter Online — Convert Web Page to PDF | QREndless'),
    description: buildSeoDescription('Free online HTML to PDF converter. Paste HTML code or enter a URL. Convert and download a PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'HTML to PDF Converter',
  description:
    'Free online HTML to PDF converter. Paste HTML code or enter a URL, click convert, and download a PDF. Reads the text content of your HTML and writes it page by page using jsPDF. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/html-to-pdf/',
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
    'Paste HTML code and convert to PDF',
    'Enter a URL to fetch and convert a web page',
    'Auto page breaks for long content',
    'Choose page size (A4, Letter, Legal)',
    'Choose orientation (Portrait or Landscape)',
    'Choose margin (None, Small, Big)',
    '100% browser-based using jsPDF',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the HTML to PDF converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one page or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the HTML to PDF converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You paste HTML code or enter a URL. The tool reads the text content of your HTML and writes it page by page using jsPDF inside your browser. You can pick page size, orientation, and margins. When done, the PDF is downloaded to your device. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my content uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your HTML code never leaves your device. All conversion happens inside your browser using jsPDF. There is no upload, no server copy, no tracking. 100% private. If you enter a URL, the browser fetches the page directly from the source site, not from our server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the PDF keep the exact web page styling?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Not pixel-perfect. This tool reads the text content of your HTML and writes it page by page. It keeps headings, paragraphs, and line breaks but does not preserve fonts, colors, multi-column layouts, or images. For a pixel-perfect snapshot, use your browser Print to PDF option on the live page.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does URL mode sometimes fail?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Most websites block cross-origin requests (CORS). When you enter a URL, your browser tries to fetch the page directly from the source site. If the site does not allow cross-origin reads, the browser blocks it. For best results, open the page in another tab, copy the HTML source (View Source), and paste it into the HTML box on this tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'What page sizes can I pick?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or Legal (long pages used for contracts in the US). You can also pick orientation (Portrait or Landscape) and margins (None, Small, or Big).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I convert a whole HTML file?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Open your HTML file in any text editor, copy the full source, and paste it into the HTML box. The tool reads the whole file and writes the text content into the PDF. Inline CSS and script tags are ignored — only the visible text is included.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the converter work on my phone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, paste your HTML code or enter a URL, and convert.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'HTML to PDF', item: 'https://qrendless.pro/html-to-pdf/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free HTML to PDF Converter — Convert Web Page to PDF',
  description:
    'Preview of the QREndless HTML to PDF converter. Paste HTML code or enter a URL, pick page size and margins, then download a PDF. 100% browser-based using jsPDF.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function HtmlToPdfPage() {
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
      <HtmlToPdfClient />
    </>
  );
}
