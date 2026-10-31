import type { Metadata } from 'next';
import QuadraticEquationCalculatorClient from './QuadraticEquationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Quadratic Equation Calculator Online — Solve ax² + bx + c = 0 | QREndless'),
  description: buildSeoDescription('Solve any quadratic equation ax² + bx + c = 0 online free. Enter the coefficients a, b, c and instantly get the discriminant (b²−4ac), the two roots (real or complex), and a full step-by-step breakdown of the quadratic formula.'),
  alternates: { canonical: 'https://qrendless.pro/quadratic-equation-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Quadratic Equation Calculator Online — Solve ax² + bx + c = 0 | QREndless'),
    description: buildSeoDescription('Free online quadratic equation solver. Enter a, b, c. Get the discriminant and both roots (real or complex) with a step-by-step quadratic-formula breakdown.'),
    url: 'https://qrendless.pro/quadratic-equation-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <QuadraticEquationCalculatorClient />; }
