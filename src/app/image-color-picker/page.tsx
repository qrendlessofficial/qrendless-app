import type { Metadata } from 'next';
import ImageColorPickerClient from './ImageColorPickerClient';
export const metadata: Metadata = {
  title: 'Free Image Color Picker Online — Eyedropper From Image | QREndlessPro',
  description: 'Pick any color from an image with this free online eyedropper. Click any pixel to get HEX, RGB and HSL. Copy colors, keep a history of up to 12 picks. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-color-picker/' },
  openGraph: {
    title: 'Free Image Color Picker Online — Eyedropper From Image | QREndlessPro',
    description: 'Pick any color from an image. Click any pixel to get HEX, RGB and HSL. Copy colors, 12-pick history. 100% browser-based, no signup.',
    url: 'https://qrendless.pro/image-color-picker/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageColorPickerClient />; }
