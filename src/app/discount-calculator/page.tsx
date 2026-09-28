import type { Metadata } from 'next';
import DiscountCalculatorClient from './DiscountCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Discount Calculator Online — Sale Price, Markdown, Savings | QREndlessPro',
  description: 'Free discount calculator with two modes: (1) original price + discount % to find final sale price and savings; (2) final sale price + discount % to find the original price (reverse). Quick buttons 10/20/25/30/50/70%. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/discount-calculator/' },
  openGraph: {
    title: 'Free Discount Calculator Online — Sale Price, Markdown, Savings | QREndlessPro',
    description: 'Calculate sale price, savings, and reverse-engineer original price from discount. Quick buttons 10/20/25/30/50/70%, slider 0-100%. 100% browser-based, free.',
    url: 'https://qrendless.pro/discount-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <DiscountCalculatorClient />; }
