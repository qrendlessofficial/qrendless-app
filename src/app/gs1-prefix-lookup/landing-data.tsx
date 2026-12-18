'use client';

/**
 * GS1 Prefix Lookup — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in GS1PrefixLookupClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps (the compact in-tool 3-step
 * grid inside the tool section keeps rendering the same HOW_IT_WORKS data
 * untouched), USE_CASES → useCases, FAQ_ITEMS → faq, SECTION 1 hero
 * title/tagline → hero. Security/problems/free-forever come from the barcode
 * family boilerplate (engine facts — this tool looks up an embedded 250+ entry
 * GS1 prefix table with pure JavaScript, so the bwip-js/ZXing mention is
 * swapped for the tool's real engine; problems #3 is adapted to the tool's
 * real "vs paid databases" guide content because it exports no barcode images).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the real illustration is a 1344×768 landscape webp rendered by
 *   the existing <section> in the client, passed through as the demoImage node.
 * - formats / types / controls / compare: the tool has one input and one
 *   result card; the prefix table is engine data already covered in features,
 *   steps, and FAQ.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Open the Lookup Tool" anchor and real link rows
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Database,
  Shield,
  Globe,
  Search,
  ShoppingCart,
  Package,
  BookOpen,
  Building2,
  Boxes,
  Truck,
  WifiOff,
  Lock,
  Cpu,
} from '@/components/shared/sprite-icons';

export const gs1PrefixLookupLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old SECTION 1 <h1> + tagline) ───
  heroTitle: 'GS1 Prefix Lookup — Barcode Country & Company',
  heroDescription:
    'Identify the country/region and GS1 Member Organization for any EAN-13, UPC-A, ISBN-13, GTIN-14, or SSCC-18 barcode. 250+ real GS1 prefix ranges embedded in the page.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Identify Any Barcode Origin in 3 Steps',
      description:
        'Type the barcode, and the embedded GS1 prefix table returns the country/region and Member Organization instantly.',
    },
    items: [
      {
        num: '01',
        title: 'Enter Your Barcode',
        description:
          'Type or paste any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode. The first 3 digits are the GS1 prefix.',
        icon: Search,
      },
      {
        num: '02',
        title: 'Identify the Prefix Region',
        description:
          'The tool matches the prefix against the embedded 250+ entry GS1 prefix table — returns the country/region and the GS1 Member Organization that issued the company prefix.',
        icon: Database,
      },
      {
        num: '03',
        title: 'Lookup Product or Validate',
        description:
          'Cross-link to the Barcode Lookup tool to fetch product details from OpenFoodFacts, or to the Check Digit Calculator to verify the barcode\u2019s integrity.',
        icon: Globe,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best GS1 Prefix Lookup',
      description:
        'Real GS1 prefix data, embedded in your browser, available instantly and forever free.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Identification',
        description:
          'Type any barcode, see the country/region and GS1 Member Organization immediately. The full 250+ entry GS1 prefix table is embedded in the page — no API, no rate limit.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Database,
        title: 'Real GS1 Data',
        description:
          'Every prefix range is sourced from the official GS1 Prefix List (gs1.org/standards/id-keys/company-prefix). France 300-379, USA 000-019, China 690-699, Bookland 978-979 — all real, all up-to-date.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'The lookup runs entirely in your browser. No data leaves your device. We don\u2019t log, track, or store the barcodes you search.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Cross-Link to Lookup',
        description:
          'Found the country? Click \u201CLookup the full barcode\u201D to query OpenFoodFacts for the actual product details, or \u201CValidate check digit\u201D to verify the barcode integrity.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — engine adapted to this tool) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Your Data Never Leaves Your Device',
      description:
        'No server uploads. No cloud processing. No data collection. Everything runs locally in your browser.',
    },
    items: [
      {
        icon: Shield,
        title: '100% Browser-Based',
        description:
          'The entire 250+ entry GS1 prefix table is embedded in the page\u2019s JavaScript bundle, and every lookup happens in your browser with pure JavaScript. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your codes, texts, and results never leave your device. Nothing is stored, logged, or shared.',
      },
      {
        icon: WifiOff,
        title: 'Works Offline',
        description:
          'Once the page has loaded, the tool keeps working even without an internet connection.',
      },
      {
        icon: Cpu,
        title: 'Instant Local Processing',
        description:
          'Every prefix lookup runs on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'GS1 Prefix Lookup for Every Industry',
      description:
        'From retail grocery to customs paperwork — identify where any barcode was registered in seconds.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail & Grocery',
        description:
          'Identify the country of origin for any EAN-13 / UPC-A barcode on a product label — useful for supply-chain transparency and consumer trust.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Verify the GS1 prefix on SSCC-18 shipping container codes to confirm the origin\u2019s GS1 Member Organization.',
      },
      {
        icon: BookOpen,
        title: 'Books & Publishing',
        description:
          'ISBN-13 barcodes (prefix 978 or 979) are identified as Bookland — books published under the International ISBN Agency.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Audit the country/region of GTIN-14 outer-case barcodes before they enter your warehouse.',
      },
      {
        icon: Boxes,
        title: 'Inventory Management',
        description:
          'Quickly identify where a product came from based on its barcode prefix — useful for parallel-import detection.',
      },
      {
        icon: Truck,
        title: 'Customs & Import',
        description:
          'Use the GS1 prefix to cross-check the declared country of origin on customs paperwork against the barcode prefix region.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; #3 adapted to this tool's
  //     real guide content — the lookup tool exports no barcode images) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Every Barcode-Tool Headache — Fixed',
      description:
        'Real problems people have with online barcode tools, and exactly how this tool solves each one.',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    },
    items: [
      {
        problem:
          'Most barcode generators upload your data to a server and stamp watermarks or sign-up walls on results.',
        solution:
          'This tool looks everything up locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Paid GS1 prefix database subscriptions cost hundreds of dollars a year and are overkill for one quick origin check.',
        solution:
          'The official 250+ entry GS1 prefix table is embedded in the page — instant, accurate, no contract, no signup.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (boilerplate items = old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Instant Identification',
      'Real GS1 Data',
      '100% Private',
      'Cross-Link to Lookup',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The prefix table and lookup logic run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about GS1 prefixes and barcode origins.',
    },
    items: [
      {
        q: 'Is the GS1 prefix lookup tool free?',
        a: 'Yes. No signup, no API key, no credit card. Look up unlimited barcodes free forever — for personal, commercial, or enterprise use.',
      },
      {
        q: 'What is a GS1 prefix?',
        a: 'The first 3 digits of any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode identify the GS1 Member Organization that issued the company prefix — i.e., the country/region of registration.',
      },
      {
        q: 'Does the prefix tell me where the product was manufactured?',
        a: 'No. The prefix identifies the country/region of the brand owner that registered the barcode, NOT the country of manufacture. A barcode with a US prefix (000-019) can belong to a product made in China — the prefix tells you who registered it, not where it was made.',
      },
      {
        q: 'What are the Bookland prefixes (978 and 979)?',
        a: 'Prefix 978 is reserved for ISBN-13 books under the International ISBN Agency. Prefix 979 covers both ISBN-13 books (979-1 to 979-9) and ISMN music scores (979-0).',
      },
      {
        q: 'What is prefix 977?',
        a: 'Prefix 977 is reserved for ISSN (International Standard Serial Number) — periodicals, journals, magazines, and newspapers.',
      },
      {
        q: 'What are the in-store prefixes (020-029 and 200-299)?',
        a: 'These prefixes are reserved for in-store variable-measure products inside a single retail store — they are not unique to a brand and should not be used for products sold across multiple retailers.',
      },
      {
        q: 'Is my barcode data private?',
        a: 'Yes. The entire 250+ entry GS1 prefix table is embedded in the page\u2019s JavaScript bundle. All lookups happen in your browser — no data is sent to any server.',
      },
      {
        q: 'How accurate is the prefix data?',
        a: '100%. The prefix ranges are sourced from the official GS1 prefix allocation table published by GS1 Global Office. The data is public domain and freely reusable.',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Open the Lookup Tool" anchor + real link rows
  //     that cannot be expressed in LandingFinalCta data).
};
