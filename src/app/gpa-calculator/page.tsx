import type { Metadata } from 'next';
import GpaCalculatorClient from './GpaCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free GPA Calculator Online — College Grade Point Average | QREndless'),
  description: buildSeoDescription('Calculate your college GPA online free. Enter courses, letter grades, and credit hours. Optional weighted GPA on a 4.0 or 5.0 scale for AP/IB honors courses.'),
  alternates: { canonical: 'https://qrendless.pro/gpa-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free GPA Calculator Online — College Grade Point Average | QREndless'),
    description: buildSeoDescription('Free online GPA calculator. Add courses, letter grades (A+ through F), and credit hours. Optional weighted GPA (AP/IB honors +1) on 4.0 or 5.0 scale.'),
    url: 'https://qrendless.pro/gpa-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <GpaCalculatorClient />; }
