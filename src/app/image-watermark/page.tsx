import type { Metadata } from 'next';
import ImageWatermarkClient from './ImageWatermarkClient';
export const metadata: Metadata = {
  title: 'Free Image Watermark Online — Add Text Watermark to Photos | QREndlessPro',
  description: 'Add a text watermark to any image online. Choose font, size, color, position (9-point grid), opacity, and tile/repeat mode for full-image protection. 100% browser-based, free, no signup, unlimited.',
  alternates: { canonical: 'https://qrendless.pro/image-watermark/' },
  openGraph: {
    title: 'Free Image Watermark Online — Add Text Watermark to Photos | QREndlessPro',
    description: 'Add a text watermark to any image. Font, size, color, position, opacity, tile/repeat mode. 100% browser-based, free, no signup, unlimited.',
    url: 'https://qrendless.pro/image-watermark/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageWatermarkClient />;
}
