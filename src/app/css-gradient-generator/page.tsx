import type { Metadata } from 'next';
import CssGradientGeneratorClient from './CssGradientGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free CSS Gradient Generator Online — Linear Radial Conic | QREndless'),
  description: buildSeoDescription('Generate beautiful CSS gradients online — linear, radial, and conic. Pick colors, set stops, angles, and center positions. Live preview, copy CSS or Tailwind class. 100% browser-based, free, no signup.'),
  alternates: { canonical: 'https://qrendless.pro/css-gradient-generator/' },
  openGraph: {
    title: buildSeoTitle('Free CSS Gradient Generator Online — Linear Radial Conic | QREndless'),
    description: buildSeoDescription('Create linear, radial, and conic CSS gradients with a live preview. Up to 6 color stops, angle and center controls. Copy CSS or Tailwind. 100% browser-based, free, no signup.'),
    url: 'https://qrendless.pro/css-gradient-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <CssGradientGeneratorClient />;
}
