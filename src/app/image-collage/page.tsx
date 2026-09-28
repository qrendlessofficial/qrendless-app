import type { Metadata } from 'next';
import ImageCollageClient from './ImageCollageClient';

export const metadata: Metadata = {
  title: 'Free Photo Collage Maker — Combine Photos into Grid Online | QREndlessPro',
  description:
    'Make photo collage online free. 2×2, 3×3, 2×3, 3×2 grids, Instagram sizes (1080×1080), contain/cover fit. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-collage/' },
  openGraph: {
    title: 'Free Photo Collage Maker — Combine Photos into Grid Online | QREndlessPro',
    description:
      'Make photo collage online free. 2×2, 3×3, 2×3, 3×2 grids, Instagram sizes (1080×1080), contain/cover fit. No upload, 100% browser-based.',
    url: 'https://qrendless.pro/image-collage/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ImageCollageClient />;
}
