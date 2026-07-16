/**
 * QR Encrypt Route — /qr-encrypt
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Password Protect
 * (encryption) tool. Renders the shared AppPage shell with initialMode="protect"
 * so the correct tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Password Protect — AES-256 Encryption | QREndless',
  description:
    'Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan. 100% browser-based, free, no sign-up.',
  keywords: [
    'QR code password protect',
    'encrypted QR code',
    'secure QR code',
    'AES-256 QR code',
    'QR code lock',
    'password protect QR code',
    'QR code encryption',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-encrypt',
  },
  openGraph: {
    title: 'Free QR Code Password Protect — AES-256 Encryption | QREndless',
    description:
      'Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-encrypt',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Password Protect | QREndless',
    description:
      'Encrypt QR codes with AES-256 password protection. Free, no sign-up.',
  },
};

export default function QREncryptPage() {
  return <AppPage initialMode="protect" />;
}
