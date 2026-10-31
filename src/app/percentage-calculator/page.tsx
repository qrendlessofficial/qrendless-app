import type { Metadata } from 'next';
import PercentageCalculatorClient from './PercentageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Percentage Calculator Online — Calculate % of Number, % Change | QREndless'),
  description: buildSeoDescription('Free online percentage calculator. Three modes: what is X% of Y, X is what % of Y, and % change from X to Y. Live calculation.'),
  alternates: { canonical: 'https://qrendless.pro/percentage-calculator/' },
  openGraph: { title: buildSeoTitle('Free Percentage Calculator Online — Calculate % of Number, % Change | QREndless'), description: buildSeoDescription('Free online percentage calculator. Three modes: % of number, % of total, % change. Live calculation.'), url: 'https://qrendless.pro/percentage-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <PercentageCalculatorClient />; }
