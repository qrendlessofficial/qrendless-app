import type { Metadata } from 'next';
import ImageSplitterClient from './ImageSplitterClient';
export const metadata: Metadata = {
  title: 'Free Image Splitter Online — Cut Image into Grid Pieces | QREndlessPro',
  description: 'Split any image into a grid of pieces (2×2, 3×3, 4×4, 5×5). Perfect for Instagram 9-grid posts. Download all pieces as one ZIP. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-splitter/' },
  openGraph: {
    title: 'Free Image Splitter Online — Cut Image into Grid Pieces | QREndlessPro',
    description: 'Split an image into 4 / 9 / 16 / 25 grid pieces. Download all as a ZIP. 100% browser-based.',
    url: 'https://qrendless.pro/image-splitter/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageSplitterClient />;
}
