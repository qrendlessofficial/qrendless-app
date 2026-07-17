/**
 * QR Restyle Route — /qr-restyle
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Restyle tool.
 * Renders the shared AppPage shell with initialMode="restyle" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Restyle Tool — Extract Style, Change Data | QREndless',
  description:
    'Upload any styled QR code, auto-extract colors and data, generate new QR with your content keeping the original style. Quick modes for URLs, vCard, WiFi. Custom schema for any format. 100% browser-based, free.',
  keywords: [
    'QR restyle',
    'restyle QR code',
    'QR code color extractor',
    'change QR data',
    'QR code style transfer',
    'branded QR code',
    'QR code rebrand',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-restyle',
  },
  openGraph: {
    title: 'Free QR Restyle Tool — Extract Style, Change Data | QREndless',
    description:
      'Upload any styled QR code, auto-extract colors and data, generate new QR with your content keeping the original style. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-restyle',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Restyle Tool | QREndless',
    description:
      'Extract style from any QR code, change the data, keep the look. Free, no sign-up.',
  },
};

export default function QRRestylePage() {
  return <AppPage initialMode="restyle" />;
}
