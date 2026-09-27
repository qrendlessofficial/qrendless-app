import type { Metadata } from 'next';
import ImageToBlurClient from './ImageToBlurClient';
export const metadata: Metadata = {
  title: 'Free Image to Blur Converter Online | QREndlessPro',
  description: 'Blur any image online. Adjust blur radius with live preview, download as PNG/JPG/WebP. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-to-blur/' },
  openGraph: { title: 'Free Image to Blur Converter Online | QREndlessPro', description: 'Blur any image. Adjust blur radius, live preview, download. 100% browser-based.', url: 'https://qrendless.pro/image-to-blur/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToBlurClient />; }
