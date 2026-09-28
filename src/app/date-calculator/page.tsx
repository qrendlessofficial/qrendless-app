import type { Metadata } from 'next';
import DateCalculatorClient from './DateCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Date Calculator Online — Date Difference, Add/Subtract Days | QREndlessPro',
  description: 'Calculate the difference between two dates in days, weeks, months, and years — or add/subtract days to a date. Handles month and year boundaries correctly. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/date-calculator/' },
  openGraph: {
    title: 'Free Date Calculator Online — Date Difference, Add/Subtract Days | QREndlessPro',
    description: 'Free online date calculator. Find the difference between two dates in days/weeks/months/years, or add/subtract days from a date. Handles month/year boundaries correctly. 100% browser-based.',
    url: 'https://qrendless.pro/date-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <DateCalculatorClient />; }
