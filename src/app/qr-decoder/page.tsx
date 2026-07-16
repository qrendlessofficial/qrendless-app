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
  title: 'Free QR Code Decoder — Convert Barcode to JSON, Python, JS & 9 Formats | QREndless',
  description:
    'Decode any QR code or barcode image and convert to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw. Deep vCard, WiFi, URL parsing. 14 barcode formats. 100% browser-based, free.',
  keywords: [
    'QR code decoder',
    'decode QR code to JSON',
    'QR code to Python',
    'barcode to JavaScript',
    'QR code converter',
    'decode QR code online',
    'QR code to code',
    'vCard QR decoder',
    'WiFi QR decoder',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-decoder',
  },
  openGraph: {
    title: 'Free QR Code Decoder — Convert Barcode to JSON, Python, JS | QREndless',
    description:
      'Decode any QR code or barcode and convert to 9 code formats. Deep vCard, WiFi, URL parsing. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-decoder',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Decoder — Barcode to Code | QREndless',
    description:
      'Decode any QR code or barcode and convert to JSON, Python, JS, SVG, HTML. Free, no sign-up.',
  },
};

export default function QRDecoderPage() {
  return <AppPage initialMode="decoder" />;
}
