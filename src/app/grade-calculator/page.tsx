import type { Metadata } from 'next';
import GradeCalculatorClient from './GradeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Grade Calculator — Weighted Grades & Final Exam';
const SEO_DESC =
  'Computes your weighted current grade from up to 6 assignments and solves for the final-exam score needed to hit any target course grade.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the weighted grade computed?',
    a: 'Each scored row contributes score × weight to a running sum. The grade is that sum divided by the total weight of the rows you filled in: grade = Σ(score × weight) ÷ Σ(weight). Rows left blank are ignored entirely, so you can compute a grade mid-semester with only the assignments graded so far.',
  },
  {
    q: 'What happens if my weights do not add up to 100%?',
    a: 'The calculator still returns a valid weighted average over whatever weights you entered, but a chip warns you whenever the total differs from 100. If your syllabus states weights as exact percentages of the course grade, normalize the weights so they sum to 100 — otherwise the result will not match your instructor formula.',
  },
  {
    q: 'Where does the final-exam formula come from?',
    a: 'Your course grade is a weighted mix: final = current × (1 − w) + exam × w, where w is the final weight as a fraction. Solving for the exam score gives needed = (desired − current × (1 − w)) ÷ w. The tool guards against a zero weight, which would make the equation unsolvable.',
  },
  {
    q: 'What does a needed score above 100% mean?',
    a: 'It means the target grade is mathematically unreachable at that final weight — even a perfect exam score falls short. The chip flags it in red. Either more weight must sit on the work already graded, or the target grade needs to come down. A needed score at or below 0% means the target is already locked in.',
  },
  {
    q: 'Are my grades sent anywhere?',
    a: 'No. Everything is computed with plain JavaScript in your browser — scores, weights, and targets never touch a server, database, or analytics script. Refresh the page and the fields reset.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

const appSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Grade Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/grade-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/grade-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/grade-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GradeCalculatorClient faqs={FAQS} />
    </>
  );
}
