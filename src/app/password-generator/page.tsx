import type { Metadata } from 'next';
import PasswordGeneratorClient from './PasswordGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Password Generator Online — Strong Secure Passwords | QREndless'),
  description: buildSeoDescription('Generate strong, secure, random passwords online. Choose length, character sets, exclude ambiguous characters. 100% browser-based using the Web Crypto API. No signup, no upload, unlimited.'),
  alternates: { canonical: 'https://qrendless.pro/password-generator/' },
  openGraph: { title: buildSeoTitle('Free Password Generator Online — Strong Secure Passwords | QREndless'), description: buildSeoDescription('Generate strong random passwords with the Web Crypto API. Length 8-64, uppercase, lowercase, numbers, symbols. 100% browser-based, unlimited, free.'), url: 'https://qrendless.pro/password-generator/' },
  twitter: { card: 'summary_large_image', title: buildSeoTitle('Free Password Generator Online — Strong Secure Passwords | QREndless'), description: buildSeoDescription('Generate strong random passwords with the Web Crypto API. Length 8-64, uppercase, lowercase, numbers, symbols. 100% browser-based, unlimited, free.') },
  robots: { index: true, follow: true },
};
export default function Page() { return <PasswordGeneratorClient />; }
