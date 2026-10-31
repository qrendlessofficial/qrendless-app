import type { Metadata } from 'next';
import Base64EncoderDecoderClient from './Base64EncoderDecoderClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Base64 Encoder Decoder Online — UTF-8 Safe | QREndless'),
  description: buildSeoDescription('Encode and decode Base64 online. UTF-8 safe, handles text and files, chunked processing for large inputs. 100% browser-based, no signup, no upload, unlimited.'),
  alternates: { canonical: 'https://qrendless.pro/base64-encoder-decoder/' },
  openGraph: { title: buildSeoTitle('Free Base64 Encoder Decoder Online — UTF-8 Safe | QREndless'), description: buildSeoDescription('Encode and decode Base64 online. UTF-8 safe, handles text and files, chunked processing for large inputs. 100% browser-based, no signup, no upload, unlimited.'), url: 'https://qrendless.pro/base64-encoder-decoder/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <Base64EncoderDecoderClient />; }
