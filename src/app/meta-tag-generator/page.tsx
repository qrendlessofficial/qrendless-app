import type { Metadata } from 'next';
import MetaTagGeneratorClient from './MetaTagGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Meta Tag Generator Online — SEO Open Graph Twitter | QREndless'),
  description: buildSeoDescription('Generate SEO meta tags online — title, description, Open Graph, Twitter Card summary_large_image, canonical link, robots. Live char counters for title (60) and description (160). 100% browser-based, no signup, free.'),
  alternates: { canonical: 'https://qrendless.pro/meta-tag-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Meta Tag Generator Online — SEO Open Graph Twitter | QREndless'),
    description: buildSeoDescription('Generate SEO meta tags — title, description, Open Graph, Twitter Cards, canonical, robots — as an HTML snippet for your <head>. Live char counters, HTML-escaped output. 100% browser-based, free.'),
    url: 'https://qrendless.pro/meta-tag-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <MetaTagGeneratorClient />;
}
