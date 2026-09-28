import type { Metadata } from 'next';
import ImageSplitterClient from './ImageSplitterClient';
export const metadata: Metadata = {
  title: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
  description: 'Split image into grid pieces online free. 2×2 to 5×5 grids, download as ZIP for Instagram 9-grid. No upload, 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-splitter/' },
  openGraph: {
    title: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
    description: 'Split image into grid pieces online free. 2×2 to 5×5 grids, download as ZIP for Instagram 9-grid. No upload, 100% browser-based, no signup.',
    url: 'https://qrendless.pro/image-splitter/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageSplitterClient />;
}
