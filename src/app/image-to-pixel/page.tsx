import type { Metadata } from 'next';
import ImageToPixelClient from './ImageToPixelClient';
export const metadata: Metadata = {
  title: 'Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndlessPro',
  description: 'Convert image to pixel art online free. 8 styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, palette. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-to-pixel/' },
  openGraph: { title: 'Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndlessPro', description: 'Convert image to pixel art online free. 8 styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, palette. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-to-pixel/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToPixelClient />; }
