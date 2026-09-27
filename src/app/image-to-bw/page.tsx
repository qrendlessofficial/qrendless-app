import type { Metadata } from 'next';
import ImageToBwClient from './ImageToBwClient';
export const metadata: Metadata = {
  title: 'Free Image to Black & White Converter Online | QREndlessPro',
  description: 'Convert any image to black and white (grayscale) online. Adjust intensity, live preview, download as PNG/JPG/WebP. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-to-bw/' },
  openGraph: { title: 'Free Image to Black & White Converter Online | QREndlessPro', description: 'Convert image to black and white grayscale. Adjust intensity, live preview. 100% browser-based.', url: 'https://qrendless.pro/image-to-bw/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToBwClient />; }
