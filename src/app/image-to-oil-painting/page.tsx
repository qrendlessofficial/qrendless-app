import type { Metadata } from 'next';
import ImageToOilPaintingClient from './ImageToOilPaintingClient';
export const metadata: Metadata = {
  title: 'Free Image to Oil Painting Converter Online | QREndlessPro',
  description: 'Convert any image to an oil painting effect online. Adjust brush intensity, live preview, download as PNG/JPG/WebP. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-to-oil-painting/' },
  openGraph: { title: 'Free Image to Oil Painting Converter Online | QREndlessPro', description: 'Convert image to oil painting. Adjust brush intensity, live preview. 100% browser-based.', url: 'https://qrendless.pro/image-to-oil-painting/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToOilPaintingClient />; }
