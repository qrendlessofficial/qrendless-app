import type { Metadata } from 'next';
import ImageCollageClient from './ImageCollageClient';

export const metadata: Metadata = {
  title: 'Free Image Collage Maker Online — Combine Photos into Grid | QREndlessPro',
  description:
    'Combine multiple photos into a grid collage online. Choose 2×2, 3×3, 2×3 or 3×2 layout, gap, background color, Contain or Cover fit, and Square / Portrait / Landscape canvas. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-collage/' },
  openGraph: {
    title: 'Free Image Collage Maker Online — Combine Photos into Grid | QREndlessPro',
    description:
      'Combine multiple photos into a grid collage. 2×2 / 3×3 / 2×3 / 3×2 layouts, gap, background color, Contain or Cover fit, Square / Portrait / Landscape. 100% browser-based.',
    url: 'https://qrendless.pro/image-collage/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ImageCollageClient />;
}
