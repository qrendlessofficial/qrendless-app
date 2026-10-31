import type { Metadata } from 'next';
import AgeCalculatorClient from './AgeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Age Calculator Online — Calculate Age from Birthdate | QREndless'),
  description: buildSeoDescription('Free online age calculator. Enter your birthdate to get exact age in years, months, days, plus total days, weeks, hours, day of week born, and days until your next birthday.'),
  alternates: { canonical: 'https://qrendless.pro/age-calculator/' },
  openGraph: { title: buildSeoTitle('Free Age Calculator Online — Calculate Age from Birthdate | QREndless'), description: buildSeoDescription('Free online age calculator. Years, months, days, total days/weeks/hours, day of week born, next birthday countdown.'), url: 'https://qrendless.pro/age-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <AgeCalculatorClient />; }
