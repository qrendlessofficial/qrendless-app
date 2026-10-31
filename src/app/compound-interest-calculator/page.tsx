import type { Metadata } from 'next';
import CompoundInterestClient from './CompoundInterestClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Compound Interest Calculator Online — Investment Growth | QREndless'),
  description: buildSeoDescription('Free compound interest calculator. Enter principal, annual rate, compounding frequency (daily/weekly/monthly/quarterly/annually), years, and optional monthly contributions. See final amount, total interest, total contributions, and year-by-year growth.'),
  alternates: { canonical: 'https://qrendless.pro/compound-interest-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Compound Interest Calculator Online — Investment Growth | QREndless'),
    description: buildSeoDescription('Calculate compound interest with regular contributions. Principal, rate, daily/weekly/monthly/quarterly/annual compounding, years. Year-by-year growth table.'),
    url: 'https://qrendless.pro/compound-interest-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <CompoundInterestClient />; }
