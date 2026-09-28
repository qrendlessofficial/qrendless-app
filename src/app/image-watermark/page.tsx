import type { Metadata } from 'next';
import ImageWatermarkClient from './ImageWatermarkClient';
export const metadata: Metadata = {
  title: 'Free Image Watermark Online — Add Text Watermark to Photo | QREndlessPro',
  description: 'Add text watermark to image online free. Font, size, color, position, opacity, tile/repeat mode for full-image protection. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-watermark/' },
  openGraph: {
    title: 'Free Image Watermark Online — Add Text Watermark to Photo | QREndlessPro',
    description: 'Add text watermark to image online free. Font, size, color, position, opacity, tile/repeat mode for full-image protection. No upload, 100% browser-based.',
    url: 'https://qrendless.pro/image-watermark/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageWatermarkClient />;
}
