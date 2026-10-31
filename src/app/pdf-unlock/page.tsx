import type { Metadata } from 'next';
import PdfUnlockClient from './PdfUnlockClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Unlock Online — Remove PDF Password | QREndless'),
  description: buildSeoDescription('Free online PDF unlock tool. Remove a password from a PDF in your browser. Type the password once and download an unlocked PDF. No signup, no watermark, no upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf unlock',
    'remove pdf password',
    'free pdf unlock',
    'online pdf unlock',
    'unlock pdf online',
    'remove password from pdf',
    'pdf password remover',
    'decrypt pdf online',
    'pdf unlocker tool',
    'free pdf password remover',
    'unlock pdf file',
    'pdf unlock no signup',
    'browser-based pdf unlock',
    'remove pdf encryption',
    'pdf lock remover',
    'open pdf without password',
    'unprotect pdf online',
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
    canonical: 'https://qrendless.pro/pdf-unlock/',
    languages: {
      en: 'https://qrendless.pro/pdf-unlock/',
      'x-default': 'https://qrendless.pro/pdf-unlock/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Unlock Online — Remove PDF Password | QREndless'),
    description: buildSeoDescription('Free online PDF unlock tool. Remove a password from a PDF in your browser. Type the password once, download the unlocked PDF. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-unlock/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Unlock — Remove PDF Password | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Unlock Online — Remove PDF Password | QREndless'),
    description: buildSeoDescription('Free online PDF unlock tool. Remove a password in your browser. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Unlock',
  description:
    'Free online PDF unlock tool. Remove a password from a PDF in your browser using pdf-lib. Type the password once and download an unlocked PDF. Works best for PDFs where the password restricts editing, printing, or copying. 100% browser-based — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-unlock/',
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
    'Remove a password from a PDF in your browser',
    'Removes owner-password restrictions (print, copy, edit)',
    'Loads with ignoreEncryption and re-saves without the /Encrypt dict',
    'Works on PDFs where the password is needed to edit, not to open',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Drag-drop, click, or paste to upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF unlock tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Unlock one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF unlock tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library with the ignoreEncryption option. This skips the encryption check. It then re-saves the PDF without the /Encrypt dictionary, producing an unlocked PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF or my password uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF and your password never leave your device. All unlocking happens inside your browser using pdf-lib. There is no upload, no server, no log of your password anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What kinds of PDF passwords can this tool remove?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool works best on PDFs where the password restricts editing, printing, or copying (an owner-password PDF). For PDFs where a password is required to open the file (a user-password PDF), the tool can re-save the file but the result may have garbled text because the streams inside are still encrypted. For user-password PDFs, use a desktop tool like Adobe Acrobat or qpdf with the password.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need to type the password?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'For owner-password PDFs (where you can open the file but cannot edit), no password is needed — the tool simply re-saves the file without the /Encrypt dictionary. For user-password PDFs (where you need a password to open the file), the tool will try to load the file using the password you type. Some PDFs may still fail if they use strong 256-bit AES encryption — in that case, use a desktop tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is unlocking a PDF legal?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, if you own the PDF or have the right to remove its password. You may need to unlock a PDF you forgot the password for, a PDF you bought and want to use on more devices, or a PDF you created. Do not use this tool to remove passwords from PDFs you do not have the right to unlock.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does my unlocked PDF still ask for a password?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'If your PDF had a user password (needed to open) instead of an owner password (needed to edit), the streams inside the file are still encrypted. pdf-lib can re-save the structure but cannot decrypt the streams without the password and the right crypto libraries. For these PDFs, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk that supports full decryption.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will unlocking reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Unlocking is a structural change — the tool removes the /Encrypt dictionary from the PDF and re-saves. The visible content (text, images, fonts) stays exactly as it was. No re-render, no recompression, no quality loss.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Unlock', item: 'https://qrendless.pro/pdf-unlock/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Unlock — Remove PDF Password',
  description:
    'Free online PDF unlock tool. Remove a password in your browser. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfUnlockPage() {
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
      <PdfUnlockClient />
    </>
  );
}
