import type { Metadata } from 'next';
import ImageExifRemoverClient from './ImageExifRemoverClient';
export const metadata: Metadata = {
  title: 'Free Image EXIF Remover Online — Strip Metadata for Privacy | QREndlessPro',
  description: 'Strip all EXIF metadata, GPS location, and camera info from your photos. Free, browser-based, no upload, no signup. Protect your privacy online.',
  alternates: { canonical: 'https://qrendless.pro/image-exif-remover/' },
  openGraph: {
    title: 'Free Image EXIF Remover Online — Strip Metadata for Privacy | QREndlessPro',
    description: 'Remove EXIF, GPS, and camera info from images. 100% browser-based, no upload, free, no watermark.',
    url: 'https://qrendless.pro/image-exif-remover/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageExifRemoverClient />;
}
