import type { Metadata } from 'next';
import DiscountCalculatorClient from './DiscountCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Discount Calculator Online — Sale Price, Markdown, Savings | QREndless'),
  description: buildSeoDescription('Free discount calculator with two modes: (1) original price + discount % to find final sale price and savings; (2) final sale price + discount % to find the original price (reverse). Quick buttons 10/20/25/30/50/70%.'),
  alternates: { canonical: 'https://qrendless.pro/discount-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Discount Calculator Online — Sale Price, Markdown, Savings | QREndless'),
    description: buildSeoDescription('Calculate sale price, savings, and reverse-engineer original price from discount. Quick buttons 10/20/25/30/50/70%, slider 0-100%.'),
    url: 'https://qrendless.pro/discount-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <DiscountCalculatorClient />; }
