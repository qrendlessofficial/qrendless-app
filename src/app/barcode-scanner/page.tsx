import type { Metadata } from 'next';
import BarcodeScannerClient from './BarcodeScannerClient';

export const metadata: Metadata = {
  title: 'Free Barcode Scanner Online — Read 1D & 2D Barcodes | QREndlessPro',
  description: 'Free online barcode scanner. Upload barcode images to decode Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR codes and more. 100% browser-based, no signup. Export results to CSV.',
  keywords: [
    'barcode scanner',
    'barcode reader',
    'online barcode scanner',
    'decode barcode',
    'read barcode online',
    'barcode decoder',
    'free barcode scanner',
    'EAN-13 reader',
    'Code128 scanner',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/barcode-scanner/',
  },
  openGraph: {
    title: 'Free Barcode Scanner Online — Read 1D & 2D Barcodes | QREndlessPro',
    description: 'Free barcode scanner. Decode any barcode type from images. 100% browser-based. No signup.',
    url: 'https://qrendless.pro/barcode-scanner/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default function BarcodeScannerPage() {
  return <BarcodeScannerClient />;
}
