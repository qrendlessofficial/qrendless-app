import type { Metadata } from 'next';
import ImageToPdfClient from './ImageToPdfClient';
export const metadata: Metadata = {
  title: 'Free Image to PDF Converter Online | QREndlessPro',
  description: 'Convert any image to PDF online. Pick page size and orientation, live preview, download as PDF. 100% browser-based, no signup, no watermark.',
  alternates: { canonical: 'https://qrendless.pro/image-to-pdf/' },
  openGraph: { title: 'Free Image to PDF Converter Online | QREndlessPro', description: 'Convert image to PDF. Pick page size, live preview, download. 100% browser-based.', url: 'https://qrendless.pro/image-to-pdf/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ImageToPdfClient />; }
