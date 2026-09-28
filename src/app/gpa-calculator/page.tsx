import type { Metadata } from 'next';
import GpaCalculatorClient from './GpaCalculatorClient';
export const metadata: Metadata = {
  title: 'Free GPA Calculator Online — College Grade Point Average | QREndlessPro',
  description: 'Calculate your college GPA online free. Enter courses, letter grades, and credit hours. Optional weighted GPA on a 4.0 or 5.0 scale for AP/IB honors courses. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/gpa-calculator/' },
  openGraph: {
    title: 'Free GPA Calculator Online — College Grade Point Average | QREndlessPro',
    description: 'Free online GPA calculator. Add courses, letter grades (A+ through F), and credit hours. Optional weighted GPA (AP/IB honors +1) on 4.0 or 5.0 scale. 100% browser-based, no signup.',
    url: 'https://qrendless.pro/gpa-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <GpaCalculatorClient />; }
