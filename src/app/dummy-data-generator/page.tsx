import type { Metadata } from 'next';
import DummyDataGeneratorClient from './DummyDataGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Dummy Data Generator Online — Fake Test Data | QREndless'),
  description: buildSeoDescription('Generate fake test data for development and testing — names, emails, phones, cities, countries, usernames, passwords, dates of birth, companies, job titles, and UUIDs. Export as JSON, CSV, or SQL INSERT. 100% browser-based, no signup, unlimited.'),
  alternates: { canonical: 'https://qrendless.pro/dummy-data-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Dummy Data Generator Online — Fake Test Data | QREndless'),
    description: buildSeoDescription('Generate fake names, emails, phones, addresses, companies, and UUIDs for development and testing. JSON, CSV, or SQL INSERT output. 100% browser-based, no signup, unlimited.'),
    url: 'https://qrendless.pro/dummy-data-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <DummyDataGeneratorClient />;
}
