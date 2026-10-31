import type { Metadata } from 'next';
import BarcodeScannerClient from './BarcodeScannerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Scanner Online — Camera, Upload, URL | QREndless'),
  description: buildSeoDescription('Free online barcode scanner. Scan barcodes from camera, upload images, or paste URLs. Decode Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR codes and 13+ formats. Batch scan 100+ images. Export to CSV. 100% browser-based, no signup.'),
  keywords: [
    'barcode scanner',
    'barcode reader',
    'online barcode scanner',
    'free barcode scanner',
    'barcode decoder',
    'decode barcode online',
    'read barcode online',
    'EAN-13 scanner',
    'Code128 reader',
    'Data Matrix scanner',
    'QR code scanner',
    'barcode camera scanner',
    'barcode image reader',
    'batch barcode scan',
    'barcode lookup',
    'scan barcode from image',
    'barcode scanner online free',
    '1D barcode scanner',
    '2D barcode scanner',
    'UPC scanner online',
    'online barcode scanner free',
    'scan barcode from image online',
    'barcode reader camera online',
    'decode barcode online free',
    'ean 13 scanner online',
    'upc a scanner free online',
    'code 128 reader online',
    'scan barcode from picture',
    'barcode scanner web app free',
    'online barcode reader unlimited',
    'barcode decoder online',
    'zxing barcode scanner online',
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
    canonical: 'https://qrendless.pro/barcode-scanner/',
    languages: {
      'en': 'https://qrendless.pro/barcode-scanner/',
      'x-default': 'https://qrendless.pro/barcode-scanner/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Scanner Online — Camera, Upload, URL | QREndless'),
    description: buildSeoDescription('Scan barcodes from camera, upload images, or paste URLs. Decode Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR + 13+ formats. Batch scan 100+ images. CSV export. 100% browser-based.'),
    url: 'https://qrendless.pro/barcode-scanner/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Scanner — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Scanner Online — Camera, Upload, URL | QREndless'),
    description: buildSeoDescription('Scan barcodes from camera, upload, or URL. 13+ formats. Batch scan. CSV export. 100% browser-based, free.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Is the barcode scanner free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. No signup, no API key, no credit card. Scan unlimited barcodes free forever. Camera scanning, image upload, and URL paste are all free.' } },
    { '@type': 'Question', name: 'What barcode types can it scan?', acceptedAnswer: { '@type': 'Answer', text: 'Code128, Code39, Code93, EAN-13, EAN-8, UPC-A, UPC-E, Data Matrix, PDF417, QR Code, Aztec, Codabar, ITF, and 13+ more formats. All decoded 100% in your browser.' } },
    { '@type': 'Question', name: 'Can I scan barcodes from my camera?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Click the Camera tab, allow camera access, and scan barcodes in real-time. The scanner continuously looks for barcodes in the camera feed and decodes them instantly.' } },
    { '@type': 'Question', name: 'Can I scan multiple barcode images at once?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Upload or drag-and-drop 100+ barcode images at once. All are decoded in your browser. Export all results to CSV for Excel or Google Sheets.' } },
    { '@type': 'Question', name: 'Can I scan barcodes from a URL?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Paste an image URL (or multiple URLs, one per line) and the scanner will fetch and decode each barcode image automatically.' } },
    { '@type': 'Question', name: 'Is my barcode data safe?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. All barcode scanning happens 100% in your browser. No images or data are sent to any server. Your information stays completely private.' } },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Scanner',
  description: 'Free online barcode scanner with camera, upload, and URL paste modes. Decode 13+ barcode formats. Batch scan 100+ images. CSV export. 100% browser-based.',
  url: 'https://qrendless.pro/barcode-scanner/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Scanner', item: 'https://qrendless.pro/barcode-scanner/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-scanner.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-scanner.png',
  name: 'Barcode Scanner Illustration',
  description: 'Free online barcode scanner using device camera or image upload — decode EAN-13, UPC-A, Code 128, QR Code, Data Matrix, PDF417 online.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeScannerPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }} />
      <BarcodeScannerClient />
    </>
  );
}
