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
  title: 'Free QR Code Decoder & Barcode Reader — Unlimited, No Sign Up | QREndless',
  description:
    'Decode any QR code or barcode for free. Upload an image and get the data in 9 formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and raw text. Reads 14 barcode types including QR, EAN, UPC, Code 128. 100% free, unlimited use, no sign up, works offline.',
  keywords: [
    'free QR code decoder',
    'barcode reader online free',
    'decode QR code free unlimited',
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
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-decoder',
  },
  openGraph: {
    title: 'Free QR Code Decoder & Barcode Reader — Unlimited | QREndless',
    description:
      'Decode any QR code or barcode for free. Get data in 9 formats — JSON, Python, JS, SVG, HTML. Reads 14 barcode types. Free, unlimited, no sign up.',
    url: 'https://qrendless.pro/qr-decoder',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Decoder & Barcode Reader | QREndless',
    description:
      'Decode any QR code or barcode for free. Get data in JSON, Python, JS, SVG, HTML. Free, unlimited, no sign up.',
  },
};

export default function QRDecoderPage() {
  return <AppPage initialMode="decoder" />;
}
