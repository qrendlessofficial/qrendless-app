import type { Metadata } from 'next';
import TimeCardCalculatorClient from './TimeCardCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Time Card Calculator Online — Work Hours, Pay, Timesheet | QREndless'),
  description: buildSeoDescription('Calculate your weekly work hours and pay online free. Enter start/end times and break minutes for each day, get daily hours, weekly total, regular + overtime (over 40h), and gross pay. Handles overnight shifts. Copy your timesheet.'),
  alternates: { canonical: 'https://qrendless.pro/time-card-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Time Card Calculator Online — Work Hours, Pay, Timesheet | QREndless'),
    description: buildSeoDescription('Free online time card / timesheet calculator. Daily + weekly hours, regular + overtime (40h threshold), gross pay from hourly rate. Overnight-shift aware. Copy to clipboard.'),
    url: 'https://qrendless.pro/time-card-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <TimeCardCalculatorClient />; }
