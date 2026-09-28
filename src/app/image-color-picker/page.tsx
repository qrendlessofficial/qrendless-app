import type { Metadata } from 'next';
import ImageColorPickerClient from './ImageColorPickerClient';
export const metadata: Metadata = {
  title: 'Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndlessPro',
  description: 'Pick colors from image online free. Eyedropper tool, get HEX, RGB, HSL codes. 12-color history. No upload, 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-color-picker/' },
  openGraph: {
    title: 'Free Image Color Picker — Eyedropper Online (HEX, RGB) | QREndlessPro',
    description: 'Pick colors from image online free. Eyedropper tool, get HEX, RGB, HSL codes. 12-color history. No upload, 100% browser-based, no signup.',
    url: 'https://qrendless.pro/image-color-picker/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageColorPickerClient />; }
