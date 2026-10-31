import type { Metadata } from 'next';
import ColorPaletteGeneratorClient from './ColorPaletteGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Color Palette Generator Online — Hex RGB HSL | QREndless'),
  description: buildSeoDescription('Generate harmonious color palettes online — Random, Monochromatic, Complementary, Analogous, and Triadic. Hex, RGB, and HSL values for each swatch. Lock colors, copy as CSS variables, download PNG. 100% browser-based, free, no signup.'),
  alternates: { canonical: 'https://qrendless.pro/color-palette-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Color Palette Generator Online — Hex RGB HSL | QREndless'),
    description: buildSeoDescription('Generate harmonious color palettes (Monochromatic, Complementary, Analogous, Triadic) with hex, RGB, and HSL values. Lock colors, copy CSS variables, download PNG. 100% browser-based, free, unlimited.'),
    url: 'https://qrendless.pro/color-palette-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <ColorPaletteGeneratorClient />;
}
