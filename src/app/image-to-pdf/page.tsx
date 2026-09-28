import type { Metadata } from 'next';
import ImageToPdfClient from './ImageToPdfClient';
export const metadata: Metadata = {
  title: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro',
  description: 'Convert images to PDF online free. Multi-image, A4/Letter/Fit page size, margins, quality. JPG, PNG, WebP, GIF, BMP. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-to-pdf/' },
  openGraph: { title: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro', description: 'Convert images to PDF online free. Multi-image, A4/Letter/Fit page size, margins, quality. JPG, PNG, WebP, GIF, BMP. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-to-pdf/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToPdfClient />; }
