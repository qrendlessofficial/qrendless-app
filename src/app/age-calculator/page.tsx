import type { Metadata } from 'next';
import AgeCalculatorClient from './AgeCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Age Calculator Online — Calculate Age from Birthdate | QREndlessPro',
  description: 'Free online age calculator. Enter your birthdate to get exact age in years, months, days, plus total days, weeks, hours, day of week born, and days until your next birthday. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/age-calculator/' },
  openGraph: { title: 'Free Age Calculator Online — Calculate Age from Birthdate | QREndlessPro', description: 'Free online age calculator. Years, months, days, total days/weeks/hours, day of week born, next birthday countdown. 100% browser-based, no signup.', url: 'https://qrendless.pro/age-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <AgeCalculatorClient />; }
