import type { Metadata } from 'next';
import FuelCostCalculatorClient from './FuelCostCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Fuel Cost Calculator Online — Trip Fuel, MPG, Liters, Price | QREndless'),
  description: buildSeoDescription('Calculate trip fuel cost online free. Enter distance, fuel efficiency (MPG or L/100km), and fuel price to get fuel needed (gallons or liters), total cost, and cost per mile or km. Supports both US and metric systems.'),
  alternates: { canonical: 'https://qrendless.pro/fuel-cost-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Fuel Cost Calculator Online — Trip Fuel, MPG, Liters, Price | QREndless'),
    description: buildSeoDescription('Free online fuel cost calculator. Distance × efficiency × price = total cost. US (MPG, gallons, $/gal) and metric (L/100km, liters, $/L) modes. Cost per mile/km.'),
    url: 'https://qrendless.pro/fuel-cost-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <FuelCostCalculatorClient />; }
