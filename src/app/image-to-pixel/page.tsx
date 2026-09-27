import type { Metadata } from 'next';
import ImageToPixelClient from './ImageToPixelClient';
export const metadata: Metadata = {
  title: 'Free Image to Pixel Art Converter Online | QREndlessPro',
  description: 'Convert any image to pixel art online. Pick pixel size, see live preview, download as PNG. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-to-pixel/' },
  openGraph: { title: 'Free Image to Pixel Art Converter Online | QREndlessPro', description: 'Convert any image to pixel art. Pick pixel size, live preview, download PNG. 100% browser-based.', url: 'https://qrendless.pro/image-to-pixel/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToPixelClient />; }
