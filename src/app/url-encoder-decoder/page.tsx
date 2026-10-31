import type { Metadata } from 'next';
import UrlEncoderDecoderClient from './UrlEncoderDecoderClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free URL Encoder Decoder Online — Percent Encoding | QREndless'),
  description: buildSeoDescription('Encode and decode URLs, query strings, and form data with percent-encoding. Convert special characters to %XX or + form, preserve URL structure, and safely decode invalid input. 100% browser-based, free, no signup.'),
  alternates: { canonical: 'https://qrendless.pro/url-encoder-decoder/' },
  openGraph: {
    title: buildSeoTitle('Free URL Encoder Decoder Online — Percent Encoding | QREndless'),
    description: buildSeoDescription('Encode and decode URLs and query strings with percent-encoding. Preserve URL structure, switch %20 vs +, and safely decode malformed input. 100% browser-based, free, no signup.'),
    url: 'https://qrendless.pro/url-encoder-decoder/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <UrlEncoderDecoderClient />;
}
