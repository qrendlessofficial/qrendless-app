import type { Metadata } from 'next';
import TextCaseConverterClient from './TextCaseConverterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Text Case Converter Online — UPPER lower Title camelCase | QREndless'),
  description: buildSeoDescription('Convert text between 9 case formats online: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE. Live preview, copy & swap. 100% browser-based, free, no signup.'),
  alternates: { canonical: 'https://qrendless.pro/text-case-converter/' },
  openGraph: {
    title: buildSeoTitle('Free Text Case Converter Online — UPPER lower Title camelCase | QREndless'),
    description: buildSeoDescription('Convert text between 9 case formats: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE. Live preview, copy & swap. 100% browser-based, free.'),
    url: 'https://qrendless.pro/text-case-converter/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <TextCaseConverterClient />;
}
