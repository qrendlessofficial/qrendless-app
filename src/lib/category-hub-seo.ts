/**
 * category-hub-seo.ts — JSON-LD builders for the category hub pages.
 * Shared by /calculators/, /barcode/, /image-tools/ and /generators/ so the
 * structured data can never drift from the visible tool lists.
 */

import { BASE_URL } from '@/lib/route-config';
import { CATEGORY_HUBS, hubFlatTools, hubToolCount, type HubKind } from '@/lib/category-hub-data';

export function hubItemListJsonLd(kind: HubKind) {
  const hub = CATEGORY_HUBS[kind];
  const tools = hubFlatTools(kind);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: hub.seoHeading,
    url: `${BASE_URL}${kind === 'calculators' ? '/calculators/' : kind === 'barcode' ? '/barcode/' : kind === 'image' ? '/image-tools/' : '/generators/'}`,
    isPartOf: { '@type': 'WebSite', name: 'QREndless', url: `${BASE_URL}/` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: hubToolCount(kind),
      itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.label,
        url: `${BASE_URL}${t.href}`,
      })),
    },
  };
}

export function hubFaqJsonLd(kind: HubKind) {
  const hub = CATEGORY_HUBS[kind];
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: hub.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}
