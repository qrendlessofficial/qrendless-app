import type { Metadata } from 'next';
import MarkupCalculatorClient from './MarkupCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Markup Calculator Online — Profit Margin, Selling Price, Cost | QREndlessPro',
  description: 'Free online markup calculator. Enter cost + markup % to find selling price, profit, and profit margin %. Or enter cost + selling price to recover markup % and margin %. Live calculation.',
  alternates: { canonical: 'https://qrendless.pro/markup-calculator/' },
  openGraph: {
    title: 'Free Markup Calculator Online — Profit Margin, Selling Price, Cost | QREndlessPro',
    description: 'Calculate selling price, profit, and profit margin from cost + markup %, or recover markup % from cost + selling price. Live calculation.',
    url: 'https://qrendless.pro/markup-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <MarkupCalculatorClient />; }
