import type { Metadata } from 'next';
import ExifViewerClient from './ExifViewerClient';

export const metadata: Metadata = {
  title: 'Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndlessPro',
  description:
    'View EXIF data from photos online free. Camera, lens, aperture, shutter speed, GPS, date taken. Copy as JSON. No upload, 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/image-exif-viewer/' },
  openGraph: {
    title:
      'Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndlessPro',
    description:
      'View EXIF data from photos online free. Camera, lens, aperture, shutter speed, GPS, date taken. Copy as JSON. No upload, 100% browser-based.',
    url: 'https://qrendless.pro/image-exif-viewer/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ExifViewerClient />;
}
