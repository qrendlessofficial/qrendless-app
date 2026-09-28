import type { Metadata } from 'next';
import ImageToBwClient from './ImageToBwClient';
export const metadata: Metadata = {
  title: 'Free Image to Black & White — Grayscale, Threshold, Sepia | QREndlessPro',
  description: 'Convert image to black and white online free. 4 modes: Grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity + contrast. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-to-bw/' },
  openGraph: { title: 'Free Image to Black & White — Grayscale, Threshold, Sepia | QREndlessPro', description: 'Convert image to black and white online free. 4 modes: Grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity + contrast. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-to-bw/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToBwClient />; }
