import type { Metadata } from 'next';
import ImageToBlurClient from './ImageToBlurClient';
export const metadata: Metadata = {
  title: 'Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndlessPro',
  description: 'Blur image online free. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. JPG, PNG, WebP. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-to-blur/' },
  openGraph: { title: 'Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndlessPro', description: 'Blur image online free. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. JPG, PNG, WebP. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-to-blur/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToBlurClient />; }
