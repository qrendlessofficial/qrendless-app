import type { Metadata } from 'next';
import StatisticsCalculatorClient from './StatisticsCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Statistics Calculator Online — Mean, Median, Mode, Std Dev | QREndless'),
  description: buildSeoDescription('Calculate statistics online free: count, sum, mean, median, mode, min, max, range, variance, standard deviation (population + sample), and sum of squares. Input list, see sorted values.'),
  alternates: { canonical: 'https://qrendless.pro/statistics-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Statistics Calculator Online — Mean, Median, Mode, Std Dev | QREndless'),
    description: buildSeoDescription('Free online statistics calculator. Mean, median, mode, min, max, range, variance, standard deviation (population + sample), sum of squares. Multi-modal mode. Sorted list.'),
    url: 'https://qrendless.pro/statistics-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <StatisticsCalculatorClient />; }
