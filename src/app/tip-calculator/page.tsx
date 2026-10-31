import type { Metadata } from 'next';
import TipCalculatorClient from './TipCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Tip Calculator Online — Split Bill, Calculate Gratuity | QREndless'),
  description: buildSeoDescription('Free tip calculator. Enter bill amount, choose tip percentage (slider 0-30% with quick buttons 10/15/18/20/25%), and split by number of people. See tip amount, total bill, and per-person share.'),
  alternates: { canonical: 'https://qrendless.pro/tip-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Tip Calculator Online — Split Bill, Calculate Gratuity | QREndless'),
    description: buildSeoDescription('Calculate tip and split the bill. Bill amount, tip slider 0-30% with quick presets 10/15/18/20/25%, number of people. Tip, total, per-person.'),
    url: 'https://qrendless.pro/tip-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <TipCalculatorClient />; }
