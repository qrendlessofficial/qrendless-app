import type { Metadata } from 'next';
import SquareFootageCalculatorClient from './SquareFootageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Square Footage Calculator Online — Area in Sq Ft, Sq M | QREndless'),
  description: buildSeoDescription('Free online square footage calculator. Enter length × width in feet or meters to get area in sq ft and sq m. Multi-room mode adds rooms together. Optional cost calculator: area × price per sq ft = total cost.'),
  alternates: { canonical: 'https://qrendless.pro/square-footage-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Square Footage Calculator Online — Area in Sq Ft, Sq M | QREndless'),
    description: buildSeoDescription('Calculate area in square feet and square meters from length × width. Multi-room mode for total area of a home. Optional cost estimator using price per sq ft.'),
    url: 'https://qrendless.pro/square-footage-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SquareFootageCalculatorClient />; }
