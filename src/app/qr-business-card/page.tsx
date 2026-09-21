/**
 * Business Card Route — /qr-business-card
 * Smart Digital Business Card & Bio-Link QR Studio
 */
import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Smart Digital Business Card & Bio-Link QR Studio: Create Free Digital Cards',
  description: 'Create smart, serverless digital business cards encoded directly into QR codes. Scan to open instantly. 100% free, works offline forever.',
  keywords: ['business card QR code', 'digital business card', 'bio link QR', 'vCard QR generator', 'smart card QR', 'NFC business card', 'Linktree QR', 'QR business card free', 'digital card QR code', 'contact QR code', 'professional QR card', 'bio page QR', 'link in bio QR', 'smart business card', 'digital visiting card', 'QR code contact card', 'virtual business card QR', 'electronic business card', 'digital name card QR', 'QR code resume', 'portfolio QR code'],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-business-card/',
    languages: {
      'en': 'https://qrendless.pro/qr-business-card/',
      'x-default': 'https://qrendless.pro/qr-business-card/',
    },
  },
  openGraph: {
    title: 'Smart Digital Business Card & Bio-Link QR Studio: Create Free Digital Cards',
    description: 'Create smart, serverless digital business cards encoded directly into QR codes. Scan to open instantly. 100% free, works offline forever.',
    url: 'https://qrendless.pro/qr-business-card/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart Digital Business Card & Bio-Link QR Studio: Create Free Digital Cards',
    description: 'Create smart, serverless digital business cards encoded directly into QR codes. Scan to open instantly. 100% free, works offline forever.',
  },
};

export default function BusinessCardPage() {
  return <AppPage initialMode="bcard" />;
}
