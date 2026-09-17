import type { Metadata } from 'next';
import BarcodeEmbedClient from './BarcodeEmbedClient';

export const metadata: Metadata = {
  title: 'Free Barcode Embed Widget — Add Barcodes to Your Website | QREndlessPro',
  description: 'Free barcode embed widget. Generate HTML code to add barcodes to your website. Code128, EAN-13, UPC-A, Data Matrix and 100+ types. No signup, works with any website.',
  keywords: [
    'barcode widget',
    'barcode embed',
    'barcode HTML code',
    'embed barcode on website',
    'free barcode widget',
    'barcode image URL',
    'QR code embed widget',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/barcode-embed/',
  },
  openGraph: {
    title: 'Free Barcode Embed Widget — Add Barcodes to Your Website | QREndlessPro',
    description: 'Free barcode embed widget. Generate HTML code for your website. 100+ barcode types. No signup.',
    url: 'https://qrendless.pro/barcode-embed/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default function BarcodeEmbedPage() {
  return <BarcodeEmbedClient />;
}
