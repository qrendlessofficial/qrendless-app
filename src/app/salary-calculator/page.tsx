import type { Metadata } from 'next';
import SalaryCalculatorClient from './SalaryCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Salary Calculator Online — Hourly to Annual, Annual to Hourly | QREndless'),
  description: buildSeoDescription('Free salary calculator. Enter an amount and pay frequency (hourly, daily, weekly, bi-weekly, monthly, annual). See equivalents in all 6 frequencies plus take-home after tax.'),
  alternates: { canonical: 'https://qrendless.pro/salary-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Salary Calculator Online — Hourly to Annual, Annual to Hourly | QREndless'),
    description: buildSeoDescription('Convert hourly to annual, annual to hourly, and all 6 pay frequencies instantly. Configurable tax rate for take-home pay.'),
    url: 'https://qrendless.pro/salary-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SalaryCalculatorClient />; }
