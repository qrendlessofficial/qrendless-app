/**
 * QR Encrypt Route — /qr-encrypt
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Password Protect tool.
 * Renders the shared AppPage shell with initialMode="protect" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Password Protect — Encrypt & Secure QR Codes | QREndlessPro',
  description:
    'Password protect your QR codes with AES encryption. Only users with the correct password can decode the content. Secure sharing for sensitive data. Free, no sign-up.',
  keywords: [
    'QR code password protect',
    'encrypted QR code',
    'secure QR code',
    'QR code encryption',
    'password QR code',
    'locked QR code',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-encrypt',
  },
  openGraph: {
    title: 'Free QR Code Password Protect — Encrypt & Secure QR Codes | QREndlessPro',
    description:
      'Password protect your QR codes with AES encryption. Only users with the correct password can decode the content. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-encrypt',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Password Protect | QREndlessPro',
    description:
      'Password protect your QR codes with AES encryption. Secure sharing for sensitive data. Free.',
  },
};

export default function QREncryptPage() {
  return <AppPage initialMode="protect" />;
}
