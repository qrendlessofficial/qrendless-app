import type { Metadata } from 'next';
import ImageCombinerClient from './ImageCombinerClient';

export const metadata: Metadata = {
  title: 'Free Image Combiner Online — Stitch Images Side by Side | QREndlessPro',
  description:
    'Combine multiple images into one. Stitch images side by side (horizontal) or stacked (vertical). Adjust gap, background color, alignment, normalize heights/widths. 100% browser-based — no upload, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-combiner/' },
  openGraph: {
    title: 'Free Image Combiner Online — Stitch Images Side by Side | QREndlessPro',
    description:
      'Combine multiple images into one. Stitch horizontally or vertically. Gap, background color, alignment, normalize heights/widths. 100% browser-based.',
    url: 'https://qrendless.pro/image-combiner/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ImageCombinerClient />;
}
