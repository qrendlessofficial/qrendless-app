import type { Metadata } from 'next';
import RobotsTxtGeneratorClient from './RobotsTxtGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Robots.txt Generator Online — SEO Crawler Rules | QREndless'),
  description: buildSeoDescription('Generate a robots.txt file for SEO and crawler control. Add User-agent groups, Allow/Disallow path rules, Crawl-delay, and Sitemap URLs. 100% browser-based, no signup, no upload, unlimited.'),
  alternates: { canonical: 'https://qrendless.pro/robots-txt-generator/' },
  openGraph: {
    title: buildSeoTitle('Free Robots.txt Generator Online — SEO Crawler Rules | QREndless'),
    description: buildSeoDescription('Generate a robots.txt file for your website. User-agent groups, Allow/Disallow rules, Crawl-delay, Sitemap URLs. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/robots-txt-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <RobotsTxtGeneratorClient />;
}
