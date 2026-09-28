import type { Metadata } from 'next';
import ExifViewerClient from './ExifViewerClient';

export const metadata: Metadata = {
  title: 'Free Image EXIF Viewer Online — View Photo Metadata & Camera Settings | QREndlessPro',
  description:
    'View EXIF metadata of any JPEG photo online. See camera make & model, lens, focal length, aperture, shutter speed, ISO, flash, orientation, date taken, and GPS location. 100% browser-based, no upload, no signup.',
  alternates: { canonical: 'https://qrendless.pro/image-exif-viewer/' },
  openGraph: {
    title:
      'Free Image EXIF Viewer Online — View Photo Metadata & Camera Settings | QREndlessPro',
    description:
      'View EXIF metadata of any JPEG photo. Camera, lens, focal length, aperture, shutter, ISO, GPS, date. 100% browser-based.',
    url: 'https://qrendless.pro/image-exif-viewer/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ExifViewerClient />;
}
