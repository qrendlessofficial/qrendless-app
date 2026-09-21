import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';

export const metadata: Metadata = {
  title: 'Smart QR Code Generator: Auto-Detect & Format Any Text | QREndlessPro',
  description: 'Paste any text and get a beautiful Smart Card QR code with tappable Call, Email & Website buttons. Auto-detects phones, emails, URLs. Free & browser-based.',
  keywords: 'smart QR code, QR code auto detect, text to QR code, business card QR, smart card QR, QR code with buttons, tappable QR code, formatted QR card, OmniQR, intelligent QR code',
  alternates: {
    canonical: 'https://qrendless.pro/smart-qr/',
  },
  openGraph: {
    title: 'Smart QR Code Generator: Auto-Detect & Format Any Text | QREndlessPro',
    description: 'Paste any text and get a beautiful Smart Card QR code with tappable Call, Email & Website buttons. Free & browser-based.',
    url: 'https://qrendless.pro/smart-qr/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart QR Code Generator: Auto-Detect & Format Any Text | QREndlessPro',
    description: 'Paste any text and get a beautiful Smart Card QR code with tappable Call, Email & Website buttons. Free & browser-based.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SmartQRPage() {
  return <AppPageShell initialMode="smartqr" />;
}
