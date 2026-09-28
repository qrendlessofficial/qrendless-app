import type { Metadata } from 'next';
import TipCalculatorClient from './TipCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Tip Calculator Online — Split Bill, Calculate Gratuity | QREndlessPro',
  description: 'Free tip calculator. Enter bill amount, choose tip percentage (slider 0-30% with quick buttons 10/15/18/20/25%), and split by number of people. See tip amount, total bill, and per-person share. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/tip-calculator/' },
  openGraph: {
    title: 'Free Tip Calculator Online — Split Bill, Calculate Gratuity | QREndlessPro',
    description: 'Calculate tip and split the bill. Bill amount, tip slider 0-30% with quick presets 10/15/18/20/25%, number of people. Tip, total, per-person. 100% browser-based, free.',
    url: 'https://qrendless.pro/tip-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <TipCalculatorClient />; }
