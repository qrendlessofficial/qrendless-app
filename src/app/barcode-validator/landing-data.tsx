'use client';

/**
 * Barcode Validator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeValidatorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate adapted to this tool's real engine
 * facts (pure-JS mod-10/mod-11 arithmetic in the browser — no bwip-js/ZXing).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists for this tool.
 * - formats / types / controls / compare: the format catalog lives in the tool's
 *   select dropdown (engine JSX); no static landing equivalent existed.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an anchor button and real cross-tool link rows that
 *   LandingFinalCta data cannot express.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  ShieldCheck,
  Shield,
  Lock,
  Cpu,
  WifiOff,
  Zap,
  Database,
  Search,
  CheckCheck,
  ShoppingCart,
  Package,
  BookOpen,
  Library,
  Building2,
  Boxes,
} from '@/components/shared/sprite-icons';

export const barcodeValidatorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero-title section) ───
  heroTitle: 'Barcode Validator — Check Digit & Format Validation',
  heroDescription:
    'Validate any barcode number. Check the check digit, verify the format (EAN-13, UPC-A, Code 128, etc.).',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Valid Barcode',
      description:
        'From raw barcode to verdict in seconds. No install — just type and see.',
    },
    items: [
      {
        num: '01',
        title: 'Enter Your Full Barcode',
        description:
          'Type or paste the FULL barcode (including the check digit). Dashes, spaces, and the GS1 AI(00) prefix on SSCC-18 are stripped automatically.',
        icon: Search,
      },
      {
        num: '02',
        title: 'Pick Your Format',
        description:
          'Select the barcode format (GTIN-8/12/13/14, SSCC-18, ISBN-10, ISSN-8) or let auto-detect pick the right algorithm based on length and content.',
        icon: ShieldCheck,
      },
      {
        num: '03',
        title: 'See the Verdict',
        description:
          'Green checkmark = the check digit math checks out. Red X = the barcode is malformed. Copy the result or cross-link to the lookup tool for product details.',
        icon: CheckCheck,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Barcode Validator',
      description:
        'Instant, private, multi-format. Real mod-10 + mod-11 math — the verdict is computed on your device, not in the cloud.',
    },
    items: [
      {
        icon: ShieldCheck,
        title: 'Multi-Format Validation',
        description:
          'Validates GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. Auto-detect picks the right algorithm based on length and content.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Zap,
        title: 'Instant Verdict',
        description:
          'Green checkmark or red X appears as you type. No submit button, no waiting. The mod-10 and mod-11 algorithms run in microseconds — pure JavaScript arithmetic.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'All validation runs in your browser. No data is sent to any server. The barcodes you validate never leave your device — no logging, no tracking, no cookies.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Database,
        title: 'Cross-Link to Lookup',
        description:
          "Once validated, click 'Lookup this barcode' to fetch product details from OpenFoodFacts, or 'Identify prefix country' to see the GS1 prefix region.",
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — adapted to the validator's
  //     real engine: pure-JS check-digit math, no uploads) ───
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
          'All validation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your codes, texts, and scanned results never leave your device. Nothing is stored, logged, or shared.',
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
          'Encoding, decoding, and export run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Barcode Validation for Every Industry',
      description:
        'From retail shelves to library stacks — every GS1 / ISBN / ISSN barcode depends on a correct check digit.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail & Grocery',
        description:
          'Validate EAN-13 and UPC-A barcodes before printing product labels — a wrong check digit causes scanner failures at retail checkout.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Validate SSCC-18 serial shipping container codes before applying them to pallets and shipping containers.',
      },
      {
        icon: BookOpen,
        title: 'Books & Publishing',
        description:
          'Validate ISBN-10 and ISBN-13 barcodes before submitting to Bowker, Nielsen, or your national ISBN agency.',
      },
      {
        icon: Library,
        title: 'Libraries & Archives',
        description:
          'Validate ISSN-8 barcodes for periodicals, journals, and serial publications.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Validate GTIN-14 outer-case barcodes before they enter your warehouse management system.',
      },
      {
        icon: Boxes,
        title: 'Inventory Management',
        description:
          'Audit your entire barcode database by running bulk validation — catch typos before they cause scanner failures.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate) ───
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
          'This tool encodes everything locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Free generators export tiny, low-resolution images that fail to scan or print cleanly.',
        solution:
          'Export crisp, high-resolution codes in PNG, SVG, and more — no watermarks, no resolution caps.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Multi-format validation — 8 formats',
      'Instant verdict as you type',
      '100% private — nothing leaves your device',
      'Cross-links to lookup tools',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'The mod-10 and mod-11 algorithms run as pure JavaScript inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the barcode validator.',
    },
    items: [
      {
        q: 'Is the barcode validator free?',
        a: 'Yes. No API key, no credit card. Validate unlimited barcodes free forever — for personal, commercial, or enterprise use. The validator runs entirely in your browser, so there is no server cost to pass on to you.',
      },
      {
        q: 'What barcode formats does it validate?',
        a: 'Eight formats: GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. The auto-detect mode picks the right algorithm based on length and content. For SSCC-18, the optional GS1 AI(00) prefix is stripped automatically before validation.',
      },
      {
        q: 'What is the mod-10 algorithm?',
        a: 'Mod-10 (also called the GS1 GTIN algorithm) is used by every GTIN-family barcode: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10 — a single digit 0-9 that makes the full barcode mathematically self-validating.',
      },
      {
        q: 'What is the mod-11 algorithm?',
        a: 'Mod-11 is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the Roman numeral "X". If the result is 11, the check digit is 0.',
      },
      {
        q: "Why does ISBN-10 use 'X' as a check digit?",
        a: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". ISBN-10 codes ending in X are perfectly valid — they just mean the math produced a 10 for that position. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
      },
      {
        q: 'Does a valid check digit mean the barcode is real?',
        a: 'No. A valid check digit only means the barcode is mathematically well-formed — the last digit matches what the algorithm predicts given the previous digits. It does NOT guarantee the barcode is actually assigned to a real product. Use the Barcode Lookup tool to verify a barcode is actually in use, or the GS1 Prefix Lookup tool to identify the country/region of the issuing organization.',
      },
      {
        q: 'Is my barcode data private?',
        a: 'Yes. All validation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The barcodes you validate never leave your device. You can use this tool offline once the page is loaded.',
      },
      {
        q: 'How accurate is the validator?',
        a: "100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users' Manual. Every verdict is the exact mathematical result of the standard algorithm. The validator is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), the Wikipedia UPC-A article sample (036000291452), the Wikipedia ISBN-10 article sample (0306406152), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).",
      },
    ],
  },
};
