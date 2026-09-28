import type { Metadata } from 'next';
import ImageUpscalerClient from './ImageUpscalerClient';
export const metadata: Metadata = {
  title: 'Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndlessPro',
  description: 'Upscale images online free. Enlarge photos 2x, 3x, or 4x with smooth, sharp, or Lanczos resampling + edge enhance. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-upscaler/' },
  openGraph: { title: 'Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndlessPro', description: 'Upscale images online free. Enlarge photos 2x, 3x, or 4x with smooth, sharp, or Lanczos resampling + edge enhance. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-upscaler/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageUpscalerClient />; }
