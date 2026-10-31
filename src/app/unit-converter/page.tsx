import type { Metadata } from 'next';
import UnitConverterClient from './UnitConverterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Unit Converter Online — Length, Weight, Temperature, Volume | QREndless'),
  description: buildSeoDescription('Convert units online free across 7 categories: length, weight, temperature, volume, area, speed, and digital storage. Live conversion, base-unit math, special temperature formulas.'),
  alternates: { canonical: 'https://qrendless.pro/unit-converter/' },
  openGraph: {
    title: buildSeoTitle('Free Unit Converter Online — Length, Weight, Temperature, Volume | QREndless'),
    description: buildSeoDescription('Free online unit converter. 7 categories: length, weight, temperature, volume, area, speed, digital storage. Live conversion with base-unit math.'),
    url: 'https://qrendless.pro/unit-converter/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <UnitConverterClient />; }
