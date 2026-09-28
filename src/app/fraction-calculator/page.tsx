import type { Metadata } from 'next';
import FractionCalculatorClient from './FractionCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Fraction Calculator Online — Add, Subtract, Multiply, Divide Fractions | QREndlessPro',
  description: 'Add, subtract, multiply, and divide fractions online free. Get a simplified fraction result plus decimal value, with step-by-step working shown. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/fraction-calculator/' },
  openGraph: {
    title: 'Free Fraction Calculator Online — Add, Subtract, Multiply, Divide Fractions | QREndlessPro',
    description: 'Free online fraction calculator. Add, subtract, multiply, divide fractions. Simplified result + decimal value + step shown. Handles division by zero. 100% browser-based.',
    url: 'https://qrendless.pro/fraction-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <FractionCalculatorClient />; }
