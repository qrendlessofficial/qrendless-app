import type { Metadata } from 'next';
import PercentageCalculatorClient from './PercentageCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Percentage Calculator Online — Calculate % of Number, % Change | QREndlessPro',
  description: 'Free online percentage calculator. Three modes: what is X% of Y, X is what % of Y, and % change from X to Y. Live calculation, 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/percentage-calculator/' },
  openGraph: { title: 'Free Percentage Calculator Online — Calculate % of Number, % Change | QREndlessPro', description: 'Free online percentage calculator. Three modes: % of number, % of total, % change. Live calculation, 100% browser-based, no signup.', url: 'https://qrendless.pro/percentage-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <PercentageCalculatorClient />; }
