import type { Metadata } from 'next';
import RoiCalculatorClient from './RoiCalculatorClient';
export const metadata: Metadata = {
  title: 'Free ROI Calculator Online — Return on Investment, Annualized ROI | QREndlessPro',
  description: 'Free ROI calculator. Enter initial investment, final value, and investment duration in years. See ROI %, net profit, and annualized ROI (CAGR). 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/roi-calculator/' },
  openGraph: {
    title: 'Free ROI Calculator Online — Return on Investment, Annualized ROI | QREndlessPro',
    description: 'Calculate return on investment (ROI), net profit, and annualized ROI (CAGR). Enter initial investment, final value, and duration in years. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/roi-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <RoiCalculatorClient />; }
