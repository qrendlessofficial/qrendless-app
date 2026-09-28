import type { Metadata } from 'next';
import ImageBorderClient from './ImageBorderClient';
export const metadata: Metadata = {
  title: 'Free Image Border Adder Online — Add Frame to Photo | QREndlessPro',
  description: 'Add a colored border or frame to any image online. Solid, Double, or Rounded border styles. Adjust width, color, inner padding. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-border/' },
  openGraph: { title: 'Free Image Border Adder Online — Add Frame to Photo | QREndlessPro', description: 'Add a colored border or frame to any image. Solid, Double, or Rounded styles. 100% browser-based, no signup.', url: 'https://qrendless.pro/image-border/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageBorderClient />; }
