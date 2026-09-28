import type { Metadata } from 'next';
import ImageCombinerClient from './ImageCombinerClient';

export const metadata: Metadata = {
  title: 'Free Image Combiner — Stitch Photos Side by Side Online | QREndlessPro',
  description:
    'Combine images online free. Stitch photos side by side or stacked, gap, alignment, normalize. No upload, 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-combiner/' },
  openGraph: {
    title: 'Free Image Combiner — Stitch Photos Side by Side Online | QREndlessPro',
    description:
      'Combine images online free. Stitch photos side by side or stacked, gap, alignment, normalize. No upload, 100% browser-based, no signup.',
    url: 'https://qrendless.pro/image-combiner/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ImageCombinerClient />;
}
