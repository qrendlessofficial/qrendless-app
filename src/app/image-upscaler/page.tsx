import type { Metadata } from 'next';
import ImageUpscalerClient from './ImageUpscalerClient';
export const metadata: Metadata = {
  title: 'Free Image Upscaler Online — 2x 3x 4x | QREndlessPro',
  description: 'Upscale any image 2x, 3x, or 4x online. High-quality smoothing, live preview, download as PNG/JPG/WebP. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-upscaler/' },
  openGraph: { title: 'Free Image Upscaler Online — 2x 3x 4x | QREndlessPro', description: 'Upscale image 2x/3x/4x. High-quality smoothing, live preview. 100% browser-based.', url: 'https://qrendless.pro/image-upscaler/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageUpscalerClient />; }
