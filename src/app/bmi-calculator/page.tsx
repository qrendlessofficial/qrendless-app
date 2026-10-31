import type { Metadata } from 'next';
import BmiCalculatorClient from './BmiCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free BMI Calculator Online — Body Mass Index, Healthy Weight | QREndless'),
  description: buildSeoDescription('Free online BMI calculator. Metric or imperial. Enter height and weight to get your Body Mass Index, category (underweight/normal/overweight/obese), and healthy weight range.'),
  alternates: { canonical: 'https://qrendless.pro/bmi-calculator/' },
  openGraph: { title: buildSeoTitle('Free BMI Calculator Online — Body Mass Index, Healthy Weight | QREndless'), description: buildSeoDescription('Free online BMI calculator. Metric or imperial. Body Mass Index, category, and healthy weight range.'), url: 'https://qrendless.pro/bmi-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <BmiCalculatorClient />; }
