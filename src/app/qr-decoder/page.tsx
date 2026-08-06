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
  title: 'Free QR Code+Barcode Decoder — Read All Types, 9 Code Formats | QREndlessPro',
  description:
    'Decode any QR or barcode free, unlimited. Upload image → JSON, Python, JS, SVG, HTML, CSS, Markdown, Base64, raw. All barcode types. No sign-up, offline.',
  keywords: [
    'free QR code decoder',
    'barcode decoder online free',
    'decode QR code from image',
    'QR code to JSON',
    'QR code to Python',
    'QR code to JavaScript',
    'QR code to SVG',
    'QR code to HTML',
    'QR code to CSS',
    'QR code to Markdown',
    'QR code to Base64',
    'vCard QR decoder',
    'WiFi QR decoder',
    'URL parser from QR code',
    'decode Data Matrix online',
    'EAN-13 decoder',
    'Code 128 decoder',
    'barcode to code converter',
    'decode any QR code free',
    'free unlimited QR code reader',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-decoder',
    languages: {
      'en': 'https://qrendless.pro/qr-decoder',
      'x-default': 'https://qrendless.pro/qr-decoder',
    },
  },
  openGraph: {
    title: 'Free QR Code+Barcode Decoder — Read All Types, 9 Code Formats | QREndlessPro',
    description:
      'Decode any QR or barcode free, unlimited. Upload image → JSON, Python, JS, SVG, HTML, CSS, Markdown, Base64, raw. All barcode types. No sign-up, offline.',
    url: 'https://qrendless.pro/qr-decoder',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code+Barcode Decoder — Read All Types, 9 Code Formats | QREndlessPro',
    description:
      'Decode any QR or barcode free, unlimited. Upload image → JSON, Python, JS, SVG, HTML, CSS, Markdown, Base64, raw. All barcode types. No sign-up, offline.',
  },
};

export default function QRDecoderPage() {
  return <AppPage initialMode="decoder" />;
}
