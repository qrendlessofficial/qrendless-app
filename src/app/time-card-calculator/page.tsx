import type { Metadata } from 'next';
import TimeCardCalculatorClient from './TimeCardCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Time Card Calculator Online — Work Hours, Pay, Timesheet | QREndlessPro',
  description: 'Calculate your weekly work hours and pay online free. Enter start/end times and break minutes for each day, get daily hours, weekly total, regular + overtime (over 40h), and gross pay. Handles overnight shifts. Copy your timesheet. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/time-card-calculator/' },
  openGraph: {
    title: 'Free Time Card Calculator Online — Work Hours, Pay, Timesheet | QREndlessPro',
    description: 'Free online time card / timesheet calculator. Daily + weekly hours, regular + overtime (40h threshold), gross pay from hourly rate. Overnight-shift aware. Copy to clipboard. 100% browser-based.',
    url: 'https://qrendless.pro/time-card-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <TimeCardCalculatorClient />; }
