import type { Metadata } from 'next';
import ConcreteCalculatorClient from './ConcreteCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Concrete Calculator Online — Yards, Bags, Cubic Meters for Slab | QREndless'),
  description: buildSeoDescription('Calculate concrete needed for your slab online free. Enter length, width, thickness and get cubic feet, cubic yards, cubic meters, and the number of 40lb / 60lb / 80lb bags of concrete to buy. Includes cost estimate.'),
  alternates: { canonical: 'https://qrendless.pro/concrete-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Concrete Calculator Online — Yards, Bags, Cubic Meters for Slab | QREndless'),
    description: buildSeoDescription('Free online concrete calculator. Volume in cubic feet, cubic yards, and cubic meters. Number of 40lb, 60lb, 80lb concrete bags needed. Cost estimate from price per yard.'),
    url: 'https://qrendless.pro/concrete-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <ConcreteCalculatorClient />; }
