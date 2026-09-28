import type { Metadata } from 'next';
import UnitConverterClient from './UnitConverterClient';
export const metadata: Metadata = {
  title: 'Free Unit Converter Online — Length, Weight, Temperature, Volume | QREndlessPro',
  description: 'Convert units online free across 7 categories: length, weight, temperature, volume, area, speed, and digital storage. Live conversion, base-unit math, special temperature formulas. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/unit-converter/' },
  openGraph: {
    title: 'Free Unit Converter Online — Length, Weight, Temperature, Volume | QREndlessPro',
    description: 'Free online unit converter. 7 categories: length, weight, temperature, volume, area, speed, digital storage. Live conversion with base-unit math. 100% browser-based, no signup.',
    url: 'https://qrendless.pro/unit-converter/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <UnitConverterClient />; }
