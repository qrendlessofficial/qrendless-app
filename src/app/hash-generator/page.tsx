import type { Metadata } from 'next';
import HashGeneratorClient from './HashGeneratorClient';

export const metadata: Metadata = {
  title: 'Free Hash Generator Online — MD5 SHA-1 SHA-256 SHA-512 | QREndlessPro',
  description:
    'Compute MD5, SHA-1, SHA-256, SHA-384, SHA-512 hashes of text or files instantly in your browser. 100% browser-based using native Web Crypto API. No upload, no signup, unlimited.',
  alternates: { canonical: 'https://qrendless.pro/hash-generator/' },
  openGraph: {
    title: 'Free Hash Generator Online — MD5 SHA-1 SHA-256 SHA-512 | QREndlessPro',
    description:
      'Compute MD5, SHA-1, SHA-256, SHA-384, SHA-512 hashes of text or files. 100% browser-based using native Web Crypto API. No upload, no signup, unlimited, free.',
    url: 'https://qrendless.pro/hash-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <HashGeneratorClient />;
}
