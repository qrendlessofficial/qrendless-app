import type { Metadata } from 'next';
import PdfProtectClient from './PdfProtectClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Password Protect Online — Encrypt PDF | QREndless'),
  description: buildSeoDescription('Free online PDF password protect tool. Add a password to a PDF in your browser. Set user and owner password. No signup, no watermark, no upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf password protect',
    'encrypt pdf online',
    'free pdf password protect',
    'online pdf password protect',
    'lock pdf with password',
    'add password to pdf',
    'pdf password adder',
    'protect pdf with password',
    'secure pdf online',
    'pdf encryption online',
    'pdf password setter',
    'password protect pdf file',
    'free pdf encryptor',
    'pdf password tool no signup',
    'browser-based pdf protector',
    'pdf lock online',
    'pdf password protection online',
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
    canonical: 'https://qrendless.pro/pdf-protect/',
    languages: {
      en: 'https://qrendless.pro/pdf-protect/',
      'x-default': 'https://qrendless.pro/pdf-protect/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Password Protect Online — Encrypt PDF | QREndless'),
    description: buildSeoDescription('Free online PDF password protect tool. Add a password to a PDF in your browser. Set user and owner password. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-protect/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Password Protect — Encrypt PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Password Protect Online — Encrypt PDF | QREndless'),
    description: buildSeoDescription('Free online PDF password protect tool. Add a password in your browser. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Password Protect',
  description:
    'Free online PDF password protect tool. Add a password to a PDF in your browser using pdf-lib. Set a user password (to open) and an owner password (to change permissions). 100% browser-based — no server upload, no signup, no watermark. Note: browser-based pdf-lib has limited encryption support — see FAQ for details.',
  url: 'https://qrendless.pro/pdf-protect/',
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
    'Add a password to a PDF in your browser',
    'Set a user password (to open) and an owner password (to change)',
    'Restrict printing, copying, and editing',
    'Re-saves the PDF with the encryption flag set',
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
      name: 'Is the PDF password protect tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Protect one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF password protect tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. It then writes the password and an /Encrypt dictionary into the PDF structure and re-saves the file. Nothing is sent to a server. Note: pdf-lib\'s browser-based build supports the standard PDF security handler. For the strongest 256-bit AES encryption, a desktop tool like Adobe Acrobat or qpdf is recommended.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF or my password uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF and your password never leave your device. All protection happens inside your browser using pdf-lib. There is no upload, no server, no log of your password anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between a user password and an owner password?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A user password (open password) is required to open and view the PDF. An owner password (permissions password) is required to change the PDF\'s restrictions (print, copy, edit). You can set one or both. If you only set a user password, anyone who opens the file needs that password. If you only set an owner password, anyone can open the file but cannot change the restrictions.',
      },
    },
    {
      '@type': 'Question',
      name: 'What encryption does the tool use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool uses pdf-lib to apply the standard PDF security handler. Browser-based pdf-lib has limited encryption support compared to desktop tools. For documents that need strong 256-bit AES encryption, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk. The tool will tell you in the result card what was applied.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if I forget the password?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'There is no way to recover a forgotten PDF password. The tool does not store your password anywhere. Keep your password in a safe place (a password manager is best). If you forget it, you can try our PDF Unlock tool — but it only works for PDFs where the password is needed to edit, not to open.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I remove a password from a PDF later?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Use our PDF Unlock tool to remove the password. It works for PDFs where the password restricts editing, printing, or copying. For PDFs where a password is required to open the file, you must type the password to unlock it.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the password protection reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Password protection is a structural change — it adds an /Encrypt dictionary and may encrypt the streams. The visible content (text, images, fonts) stays exactly as it was. No re-render, no recompression, no quality loss.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Password Protect', item: 'https://qrendless.pro/pdf-protect/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Password Protect — Encrypt PDF',
  description:
    'Free online PDF password protect tool. Add a password in your browser. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfProtectPage() {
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
      <PdfProtectClient />
    </>
  );
}
