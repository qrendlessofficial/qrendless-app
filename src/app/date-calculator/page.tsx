import type { Metadata } from 'next';
import DateCalculatorClient from './DateCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Date Calculator Online — Date Difference, Add/Subtract Days | QREndless'),
  description: buildSeoDescription('Calculate the difference between two dates in days, weeks, months, and years — or add/subtract days to a date. Handles month and year boundaries correctly.'),
  alternates: { canonical: 'https://qrendless.pro/date-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Date Calculator Online — Date Difference, Add/Subtract Days | QREndless'),
    description: buildSeoDescription('Free online date calculator. Find the difference between two dates in days/weeks/months/years, or add/subtract days from a date. Handles month/year boundaries correctly.'),
    url: 'https://qrendless.pro/date-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <DateCalculatorClient />; }
