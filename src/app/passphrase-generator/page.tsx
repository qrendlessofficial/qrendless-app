import type { Metadata } from 'next';
import PassphraseGeneratorClient from './PassphraseGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Passphrase Generator Online — Diceware Word Passphrases | QREndless'),
  description: buildSeoDescription('Generate strong, memorable Diceware-style passphrases online. Choose 3-10 words from a 200-word list, separator, optional number & symbol. 100% browser-based using the Web Crypto API. No signup, no upload, unlimited.'),
  alternates: { canonical: 'https://qrendless.pro/passphrase-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Passphrase Generator Online — Diceware Word Passphrases | QREndless'),
    description: buildSeoDescription('Generate memorable Diceware-style passphrases with the Web Crypto API. 3-10 words, separator, optional number & symbol. 100% browser-based, unlimited, free.'),
    url: 'https://qrendless.pro/passphrase-generator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <PassphraseGeneratorClient />;
}
