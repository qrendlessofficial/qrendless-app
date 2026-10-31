import type { Metadata } from 'next';
import LoremIpsumGeneratorClient from './LoremIpsumGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Lorem Ipsum Generator Online — Placeholder Text | QREndless'),
  description: buildSeoDescription('Generate Lorem ipsum placeholder text instantly. Choose paragraphs, sentences, or words (up to 500). 100% browser-based using the Web Crypto API. No signup, no upload, unlimited. Download as .txt.'),
  alternates: { canonical: 'https://qrendless.pro/lorem-ipsum-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Lorem Ipsum Generator Online — Placeholder Text | QREndless'),
    description: buildSeoDescription('Generate Lorem ipsum placeholder text in paragraphs, sentences, or words. 100% browser-based, unlimited, free. Copy or download as .txt.'),
    url: 'https://qrendless.pro/lorem-ipsum-generator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <LoremIpsumGeneratorClient />;
}
