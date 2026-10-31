import type { Metadata } from 'next';
import BoxShadowGeneratorClient from './BoxShadowGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free CSS Box Shadow Generator Online | QREndless'),
  description: buildSeoDescription('Generate CSS box-shadow declarations visually. Adjust X/Y offset, blur, spread, color, opacity and inset toggle with a live preview. Copy pixel-perfect CSS instantly. 100% browser-based, no signup.'),
  alternates: { canonical: 'https://qrendless.pro/box-shadow-generator/' },
  openGraph: {
    title: buildSeoTitle('Free CSS Box Shadow Generator Online | QREndless'),
    description: buildSeoDescription('Visually generate CSS box-shadows with live preview. X/Y offset, blur, spread, color, opacity and inset toggle. 8 curated presets. Copy clean CSS instantly. 100% browser-based, free.'),
    url: 'https://qrendless.pro/box-shadow-generator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() {
  return <BoxShadowGeneratorClient />;
}
