import type { Metadata } from 'next';
import ImageToOilPaintingClient from './ImageToOilPaintingClient';
export const metadata: Metadata = {
  title: 'Free Image to Oil Painting — Photo to Art Effect Online | QREndlessPro',
  description: 'Convert photo to oil painting online free. 3 styles: Oil (Kuwahara), Watercolor, Impasto with grain. Adjustable brush size. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-to-oil-painting/' },
  openGraph: { title: 'Free Image to Oil Painting — Photo to Art Effect Online | QREndlessPro', description: 'Convert photo to oil painting online free. 3 styles: Oil (Kuwahara), Watercolor, Impasto with grain. Adjustable brush size. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-to-oil-painting/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToOilPaintingClient />; }
