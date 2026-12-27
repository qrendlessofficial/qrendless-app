import type { Metadata } from 'next';
import IpSubnetCalculatorClient from './IpSubnetCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free IP Subnet Calculator — CIDR to Host Range';
const SEO_DESC = 'Enter an IPv4 address and CIDR mask to get network and broadcast addresses, usable host range, wildcard mask, address class and a full binary breakdown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How are the network and broadcast addresses computed?', a: 'The IP and the subnet mask are treated as 32-bit numbers. The network address is IP AND mask (all host bits zeroed), and the broadcast address is network OR wildcard (all host bits set to 1). For 192.168.1.130/24 that yields network 192.168.1.0 and broadcast 192.168.1.255.' },
  { q: 'Why are usable hosts two less than total hosts?', a: 'In every normal subnet the first address is reserved as the network identifier and the last as the broadcast address, so a /24 has 256 total but 254 usable addresses. The two engineering exceptions are /31 point-to-point links (RFC 3021, both addresses usable) and /32 single-host routes — this calculator follows the standard rule and reports 0 usable for those.' },
  { q: 'Does this tool look up my IP online?', a: 'No. Parsing, bitmasking and the binary breakdown all run in your browser with plain JavaScript — the address you type never leaves your device, and nothing is stored.' },
  { q: 'What do the class and private/public chips mean?', a: 'The class chip is the historical classful scheme: A for first octet 0–127, B for 128–191, C for 192–223, D for multicast 224–239, E for reserved 240–255. The private chip checks RFC 1918 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) — those addresses are not routable on the public internet. Modern routing ignores class, but the labels still help when reading legacy documentation.' },
  { q: 'When would I actually use a subnet calculator?', a: 'Planning VLANs and DHCP scopes, checking whether two hosts share a subnet, writing firewall or ACL rules (the wildcard mask maps directly to Cisco syntax), or sizing a department: a /26 gives 62 usable hosts, a /25 gives 126.' },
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
  name: 'IP Subnet Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/ip-subnet-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/ip-subnet-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/ip-subnet-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <IpSubnetCalculatorClient faqs={FAQS} />
    </>
  );
}
