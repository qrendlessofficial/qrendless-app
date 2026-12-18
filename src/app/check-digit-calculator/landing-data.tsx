'use client';

/**
 * Check Digit Calculator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in CheckDigitCalculatorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, SECTION 1.5 hero title/tagline → hero. Security/problems/
 * free-forever come from the barcode family boilerplate (engine facts — this
 * tool is pure JavaScript arithmetic, so the bwip-js/ZXing mention is swapped
 * for the tool's real engine; problems #3 is adapted to the calculator's real
 * FAQ content because the tool exports no barcode images).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the real illustration is a 1344×768 landscape webp rendered by
 *   the existing <section> in the client, passed through as the demoImage node.
 * - formats / types / controls / compare: the 7 barcode formats are already
 *   visible in the tool's live format selector and covered in features + FAQ;
 *   the engine catalog has no per-format card content beyond terse hints.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Open the Calculator" anchor and real link rows
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Database,
  Copy,
  Calculator,
  Hash,
  WifiOff,
  Lock,
  Cpu,
  ShoppingCart,
  Package,
  BookOpen,
  Library,
  Building2,
  Boxes,
} from '@/components/shared/sprite-icons';

export const checkDigitCalculatorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old SECTION 1.5 <h1> + tagline) ───
  heroTitle: 'Check Digit Calculator — GTIN, EAN, UPC, ISBN, ISSN, SSCC',
  heroDescription:
    'Enter the first N-1 digits of any barcode. Get the check digit instantly. Supports GTIN-8, GTIN-12, GTIN-13, GTIN-14, SSCC-18, ISBN-10, ISSN-8.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Calculate a Check Digit in 3 Steps',
      description:
        'Type the payload, pick a format, and the check digit appears instantly — pure JavaScript arithmetic, no server.',
    },
    items: [
      {
        num: '01',
        title: 'Enter the First N-1 Digits',
        description:
          'Type or paste the payload (every digit except the check digit). Dashes, spaces, and non-digit characters are stripped automatically. The tool detects the format from the length.',
        icon: Hash,
      },
      {
        num: '02',
        title: 'Pick a Format (or Auto-Detect)',
        description:
          'Select the barcode format (GTIN-8/12/13/14, SSCC-18, ISBN-10, ISSN-8) or let auto-detect pick the right algorithm based on the payload length.',
        icon: Calculator,
      },
      {
        num: '03',
        title: 'Copy the Check Digit',
        description:
          'The check digit appears instantly as you type. Copy the check digit alone or the full barcode (payload + check digit) with one click.',
        icon: Copy,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Check Digit Calculator',
      description:
        'Real GS1 mod-10 and mod-11 algorithms. 8 barcode formats supported. Pure JavaScript arithmetic.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Computation',
        description:
          'Check digit appears as you type. No submit button, no waiting. Pure JavaScript arithmetic computes the result in microseconds.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: 'Private',
        description:
          'No data leaves your browser. No server, no API, no logging. The math runs entirely on your device — type sensitive barcodes without worry.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Database,
        title: '8 Barcode Formats',
        description:
          'GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, ISSN-8. Auto-detect picks the right algorithm based on length.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Copy,
        title: 'Copy & Use',
        description:
          'Copy the check digit alone or the full barcode (payload + check digit) with one click. Paste into your barcode generator, spreadsheet, or ERP system.',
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
          'All check-digit math runs in your browser with pure JavaScript arithmetic — the exact GS1 mod-10 and mod-11 formulas. No data is sent to any server.',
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
          'Every computation runs on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Check Digits for Every Industry',
      description:
        'Retail, logistics, publishing, libraries, manufacturing, and inventory teams all compute check digits before printing or shipping.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail & Grocery',
        description:
          'Compute EAN-13 and UPC-A check digits before printing product labels — a wrong check digit causes scanner failures at retail checkout.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Compute SSCC-18 serial shipping container check digits for pallets, cartons, and shipping containers.',
      },
      {
        icon: BookOpen,
        title: 'Books & Publishing',
        description:
          'Compute ISBN-10 and ISBN-13 check digits before submitting to Bowker, Nielsen, or your national ISBN agency.',
      },
      {
        icon: Library,
        title: 'Libraries & Archives',
        description:
          'Compute ISSN-8 check digits for periodicals, journals, and serial publications.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Compute GTIN-14 outer-case check digits before they enter your warehouse management system.',
      },
      {
        icon: Boxes,
        title: 'Inventory Management',
        description:
          'Audit your entire barcode database by computing missing check digits — fill gaps before they cause scanner failures.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; #3 adapted to this tool's
  //     real FAQ/guide content — the calculator exports no barcode images) ───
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
          'This tool computes everything locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'A wrong check digit fails at the scanner — the cashier types the number by hand, and a wrong SSCC can route a pallet to the wrong dock.',
        solution:
          'The tool applies the exact GS1 mod-10 / mod-11 algorithms, verified against real barcodes such as Nutella (EAN-13 3017620422003) and Coca-Cola (EAN-13 5449000000996).',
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
      'Instant Computation',
      'Private',
      '8 Barcode Formats',
      'Copy & Use',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The check-digit math runs inside your browser with pure JavaScript, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about check digits.',
    },
    items: [
      {
        q: 'Is the check digit calculator free?',
        a: 'Yes. No API key, no credit card. Compute unlimited check digits for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
      },
      {
        q: 'What barcode formats does it support?',
        a: 'Eight formats: GTIN-8 / EAN-8 (7 payload digits), GTIN-12 / UPC-A (11 payload digits), GTIN-13 / EAN-13 / ISBN-13 / ISSN-13 (12 payload digits), GTIN-14 / ITF-14 (13 payload digits), SSCC-18 (17 payload digits), ISBN-10 (9 payload digits), and ISSN-8 (7 payload digits). The auto-detect mode picks the right format based on the length of your payload.',
      },
      {
        q: 'What is the mod-10 algorithm?',
        a: 'The mod-10 (GS1) algorithm is used for all GTIN-family barcodes: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (the position immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10. This produces a single digit 0-9 that makes the full barcode mathematically self-validating.',
      },
      {
        q: 'What is the mod-11 algorithm?',
        a: 'The mod-11 algorithm is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the letter "X". If the result is 11, the check digit is 0.',
      },
      {
        q: "Why does ISBN-10 use 'X' as a check digit?",
        a: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". This is why some ISBN-10 codes end in "X" instead of a digit. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
      },
      {
        q: 'Is my data private?',
        a: 'Yes. All computation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The digits you type never leave your device. You can use this tool offline once the page is loaded.',
      },
      {
        q: 'Can I use this for commercial purposes?',
        a: 'Yes. The tool is free for any commercial use. No attribution required. Compute check digits for product packaging, shipping labels, book ISBNs, periodical ISSNs, pallet SSCCs, or any other business use.',
      },
      {
        q: 'How accurate is the calculator?',
        a: '100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users\' Manual. Every output is the exact mathematical result of the standard algorithm. The tool is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Open the Calculator" anchor + real link rows
  //     that cannot be expressed in LandingFinalCta data).
};
