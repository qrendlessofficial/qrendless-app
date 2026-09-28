import type { Metadata } from 'next';
import TextOnImageClient from './TextOnImageClient';
export const metadata: Metadata = {
  title: 'Free Text on Image Online — Add Captions & Watermarks | QREndlessPro',
  description: 'Add text, captions, and watermarks to any image online. Choose font family, size, color, position (9-point grid), opacity. Tile/repeat watermark mode with angle. 100% browser-based, free, no signup.',
  alternates: { canonical: 'https://qrendless.pro/text-on-image/' },
  openGraph: {
    title: 'Free Text on Image Online — Add Captions & Watermarks | QREndlessPro',
    description: 'Add text, captions, and watermarks to any image. Choose font, size, color, position, opacity. Tile watermark mode. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/text-on-image/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <TextOnImageClient />;
}
