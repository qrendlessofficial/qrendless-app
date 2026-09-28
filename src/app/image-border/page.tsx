import type { Metadata } from 'next';
import ImageBorderClient from './ImageBorderClient';
export const metadata: Metadata = {
  title: 'Free Image Border Adder — Add Frame to Photo Online | QREndlessPro',
  description: 'Add border to image online free. Solid, double, rounded styles, custom width, color, inner padding. JPG, PNG, WebP. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-border/' },
  openGraph: { title: 'Free Image Border Adder — Add Frame to Photo Online | QREndlessPro', description: 'Add border to image online free. Solid, double, rounded styles, custom width, color, inner padding. JPG, PNG, WebP. No upload, 100% browser-based.', url: 'https://qrendless.pro/image-border/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageBorderClient />; }
