import type { Metadata } from 'next';
import FractionCalculatorClient from './FractionCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Fraction Calculator Online — Add, Subtract, Multiply, Divide Fractions | QREndless'),
  description: buildSeoDescription('Add, subtract, multiply, and divide fractions online free. Get a simplified fraction result plus decimal value, with step-by-step working shown.'),
  alternates: { canonical: 'https://qrendless.pro/fraction-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Fraction Calculator Online — Add, Subtract, Multiply, Divide Fractions | QREndless'),
    description: buildSeoDescription('Free online fraction calculator. Add, subtract, multiply, divide fractions. Simplified result + decimal value + step shown. Handles division by zero.'),
    url: 'https://qrendless.pro/fraction-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <FractionCalculatorClient />; }
