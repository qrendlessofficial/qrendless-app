/**
 * QR Template Generator Route — /qr-template-generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Template tool.
 * Renders the shared AppPage shell with initialMode="template" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Code Template Generator — Professional Designs | QREndlessPro',
  description:
    'Create QR codes from professional templates for business cards, events, restaurants, WiFi, and more. Customizable designs with instant preview. Free, no sign-up.',
  keywords: [
    'QR code template',
    'QR code generator template',
    'business card QR code',
    'event QR code',
    'restaurant QR code',
    'QR code design template',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-template-generator',
  },
  openGraph: {
    title: 'Free QR Code Template Generator — Professional Designs | QREndlessPro',
    description:
      'Create QR codes from professional templates for business cards, events, restaurants, and more. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-template-generator',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Template Generator | QREndlessPro',
    description:
      'Create QR codes from professional templates for business cards, events, restaurants, and more. Free.',
  },
};

export default function QRTemplatePage() {
  return <AppPage initialMode="template" />;
}
