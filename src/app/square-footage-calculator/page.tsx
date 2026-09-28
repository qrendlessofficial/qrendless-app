import type { Metadata } from 'next';
import SquareFootageCalculatorClient from './SquareFootageCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Square Footage Calculator Online — Area in Sq Ft, Sq M | QREndlessPro',
  description: 'Free online square footage calculator. Enter length × width in feet or meters to get area in sq ft and sq m. Multi-room mode adds rooms together. Optional cost calculator: area × price per sq ft = total cost. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/square-footage-calculator/' },
  openGraph: {
    title: 'Free Square Footage Calculator Online — Area in Sq Ft, Sq M | QREndlessPro',
    description: 'Calculate area in square feet and square meters from length × width. Multi-room mode for total area of a home. Optional cost estimator using price per sq ft. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/square-footage-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SquareFootageCalculatorClient />; }
