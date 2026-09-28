import type { Metadata } from 'next';
import ImageExifRemoverClient from './ImageExifRemoverClient';
export const metadata: Metadata = {
  title: 'Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndlessPro',
  description: 'Remove EXIF metadata from photos online free. Strip GPS, camera data, timestamps for privacy. JPG, PNG, WebP. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-exif-remover/' },
  openGraph: {
    title: 'Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndlessPro',
    description: 'Remove EXIF metadata from photos online free. Strip GPS, camera data, timestamps for privacy. JPG, PNG, WebP. No upload, 100% browser-based.',
    url: 'https://qrendless.pro/image-exif-remover/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <ImageExifRemoverClient />;
}
