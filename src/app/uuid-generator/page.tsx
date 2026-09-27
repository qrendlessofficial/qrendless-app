import type { Metadata } from 'next';
import UuidGeneratorClient from './UuidGeneratorClient';

export const metadata: Metadata = {
  title: 'Free UUID Generator Online — UUID v4 v1 v7 | QREndlessPro',
  description:
    'Generate UUID v4, v1, and v7 in bulk online. Cryptographically secure via the Web Crypto API (crypto.getRandomValues). Uppercase toggle, hyphenated toggle, copy-all and copy-first. 100% browser-based, no signup, no upload, unlimited.',
  alternates: { canonical: 'https://qrendless.pro/uuid-generator/' },
  openGraph: {
    title: 'Free UUID Generator Online — UUID v4 v1 v7 | QREndlessPro',
    description:
      'Generate UUID v4, v1, and v7 in bulk. Cryptographically secure via the Web Crypto API. Uppercase, hyphenated, copy to clipboard. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/uuid-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <UuidGeneratorClient />;
}
