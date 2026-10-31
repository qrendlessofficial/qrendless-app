import type { Metadata } from 'next';
import RoiCalculatorClient from './RoiCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free ROI Calculator Online — Return on Investment, Annualized ROI | QREndless'),
  description: buildSeoDescription('Free ROI calculator. Enter initial investment, final value, and investment duration in years. See ROI %, net profit, and annualized ROI (CAGR).'),
  alternates: { canonical: 'https://qrendless.pro/roi-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free ROI Calculator Online — Return on Investment, Annualized ROI | QREndless'),
    description: buildSeoDescription('Calculate return on investment (ROI), net profit, and annualized ROI (CAGR). Enter initial investment, final value, and duration in years.'),
    url: 'https://qrendless.pro/roi-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <RoiCalculatorClient />; }
