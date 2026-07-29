export const runtime = 'edge';

/**
 * QR Decoder Route — /qr-decoder
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Decoder tool.
 * Renders the shared AppPage shell with initialMode="decoder" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited | QREndlessPro',
  description:
    'Decode any QR code or barcode for free, unlimited. Upload an image and get the data in 9 formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and raw text. Reads all types of QR codes and barcodes: QR Code, Data Matrix, Aztec, PDF417, Code 128, EAN-13, UPC-A, and 8 more. 100% free, no sign up, unlimited use, works offline. Extract WiFi passwords, vCard contacts, and web links from QR codes instantly.',
  keywords: [
    'free QR code decoder',
    'barcode reader online free',
    'decode QR code free unlimited',
    'all types of QR barcode decoder',
    'QR code to JSON free',
    'online barcode decoder no sign up',
    'QR code decoder',
    'decode QR code to JSON',
    'QR code to Python',
    'barcode to JavaScript',
    'QR code converter',
    'decode QR code online',
    'QR code to code',
    'vCard QR decoder',
    'WiFi QR decoder',
    'free barcode scanner online',
    'read QR code online free',
    'decode barcode free',
    'QR code content reader',
    'barcode to code converter',
    'read all barcode types free',
    'free unlimited QR code reader',
    'decode any QR code free',
    'QR code reader free unlimited',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-decoder',
  },
  openGraph: {
    title: 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited | QREndlessPro',
    description:
      'Decode any QR code or barcode for free, unlimited. Get data in 9 formats — JSON, Python, JS, SVG, HTML. Reads all types of QR codes and barcodes. Free, no sign up.',
    url: 'https://qrendless.pro/qr-decoder',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited',
    description:
      'Decode any QR code or barcode for free. Get data in JSON, Python, JS, SVG, HTML. All types of QR and barcode. Free, unlimited, no sign up.',
  },
};

export default function QRDecoderPage() {
  return <AppPage initialMode="decoder" />;
}
