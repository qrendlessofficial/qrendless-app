import type { Metadata } from 'next';
import ChromeExtensionClient from './ChromeExtensionClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Chrome QR Code Extension — QREndless Toolkit | QREndless'),
  description: buildSeoDescription('Free Chrome extension for QR codes — generate, scan, customize & share QR codes from your browser. WiFi, vCard, batch QR & more. 100% offline, no server. Download and install directly.'),
  keywords: [
    'Chrome QR code extension',
    'QR code generator Chrome',
    'free Chrome extension QR',
    'QR scanner Chrome extension',
    'browser QR code tool',
    'offline QR generator',
    'WiFi QR Chrome',
    'vCard QR extension',
    'batch QR generator Chrome',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/chrome-extension/',
    languages: {
      'en': 'https://qrendless.pro/chrome-extension/',
      'x-default': 'https://qrendless.pro/chrome-extension/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Chrome QR Code Extension — QREndless Toolkit | QREndless'),
    description: buildSeoDescription('Free Chrome extension for QR codes — generate, scan, customize & share from your browser. 100% offline, no server. Download and install directly.'),
    url: 'https://qrendless.pro/chrome-extension/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'QREndless Chrome QR Code Extension' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Chrome QR Code Extension — QREndless Toolkit | QREndless'),
    description: buildSeoDescription('Free Chrome extension for QR codes — generate, scan, customize & share. 100% offline, no server. Download and install directly.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Is this Chrome extension free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, completely free. No premium tiers, no watermarks, no sign-up. GPL open source.' } },
    { '@type': 'Question', name: 'Does it work offline?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. All QR code generation and scanning happens in your browser. No internet needed after install.' } },
    { '@type': 'Question', name: 'Is my data safe?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. No data is sent to any server. All QR codes are generated and stored locally in your browser.' } },
    { '@type': 'Question', name: 'Do I need the Chrome Web Store?', acceptedAnswer: { '@type': 'Answer', text: 'No. You download the extension directly from our website and install it using Chrome Developer mode. No Web Store account needed.' } },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndless Chrome QR Toolkit',
  applicationCategory: 'Browser Extension',
  operatingSystem: 'Chrome',
  url: 'https://qrendless.pro/chrome-extension/',
  downloadUrl: 'https://qrendless.pro/downloads/qrendless-extension.zip',
  softwareVersion: '1.0.0',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  author: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  description: 'Free Chrome extension for QR codes — generate, scan, customize & share. 6 tabs: Page QR, Text QR, Scan QR, WiFi QR, vCard QR, Batch QR. 100% offline.',
  featureList: [
    'Page QR — generate QR from current browser URL',
    'Text QR — generate QR from any text (all 1,421+ types)',
    'Scan QR — scan QR codes from images using jsQR',
    'WiFi QR — generate WiFi network QR codes',
    'vCard QR — generate contact card QR codes',
    'Batch QR — generate up to 50 QR codes at once',
    'Right-click context menus (5 options)',
    'Keyboard shortcuts (Alt+Q, Alt+S, Alt+Shift+Q)',
    'Dark/light theme toggle',
    'QR history with export/import',
    '100% offline — no server, no tracking',
  ],
};

const howToSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to Install the QREndless Chrome Extension',
  description: 'Install the free QREndless QR extension in Chrome without the Web Store.',
  estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
  totalTime: 'PT2M',
  step: [
    { '@type': 'HowToStep', position: 1, name: 'Download the extension', text: 'Download the qrendless-extension.zip file from qrendless.pro/downloads/qrendless-extension.zip.' },
    { '@type': 'HowToStep', position: 2, name: 'Extract the ZIP', text: 'Right-click the downloaded ZIP and extract it to a folder on your computer.' },
    { '@type': 'HowToStep', position: 3, name: 'Open Chrome extensions', text: 'Open Chrome and type chrome://extensions/ in the address bar.' },
    { '@type': 'HowToStep', position: 4, name: 'Enable Developer mode', text: 'Click the Developer mode toggle in the top right corner of the extensions page.' },
    { '@type': 'HowToStep', position: 5, name: 'Load unpacked', text: 'Click Load unpacked and select the extracted folder. The extension is now installed.' },
  ],
};

export default function ChromeExtensionPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />
      <ChromeExtensionClient />
    </>
  );
}
