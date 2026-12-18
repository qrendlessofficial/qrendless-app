'use client';

/**
 * SSCC-18 Generator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in SSCCGeneratorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, SECTION 1 hero title/tagline → hero. Security/problems/
 * free-forever come from the barcode family boilerplate (engine facts — this
 * tool computes mod-10 in pure JavaScript and previews with bwip-js, and
 * exports CSV/TXT rather than barcode images, so boilerplate items #1 and #3
 * are adapted to those real engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the real illustration is a 1344×768 landscape webp rendered by
 *   the existing <section> in the client, passed through as the demoImage node.
 * - formats / types / controls / compare: the tool's inputs (extension digit,
 *   GS1 prefix, serial, count) are live engine controls already covered in
 *   steps and FAQ; no per-card landing copy exists for them.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Open the Generator" anchor and real link rows
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Package,
  Download,
  Shield,
  Settings,
  Hash,
  Building2,
  Truck,
  Boxes,
  ShoppingCart,
  FileDown,
  WifiOff,
  Lock,
  Cpu,
} from '@/components/shared/sprite-icons';

export const ssccGeneratorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old SECTION 1 <h1> + tagline) ───
  heroTitle: 'SSCC-18 Generator — Serial Shipping Container Codes',
  heroDescription:
    'Generate valid Serial Shipping Container Codes for pallets, cartons, and shipping containers. Enter your GS1 Company Prefix + extension + starting serial + count — get up to 1000 SSCC-18 codes with auto-computed check digits.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Batch of SSCC-18 Codes',
      description:
        'From GS1 prefix to printable batch in seconds. No install, no signup — just type and generate.',
    },
    items: [
      {
        num: '01',
        title: 'Enter Your GS1 Prefix',
        description:
          'Type your 7-digit GS1 Company Prefix (issued by your local GS1 Member Organization — e.g., GS1 US, GS1 UK, GS1 Germany).',
        icon: Settings,
      },
      {
        num: '02',
        title: 'Pick Extension + Serial',
        description:
          'Pick the extension digit (0-9, used to increase capacity) and the starting 9-digit serial number. The tool auto-pads with leading zeros.',
        icon: Hash,
      },
      {
        num: '03',
        title: 'Generate & Export',
        description:
          'Pick the count (1-1000), click Generate. Each serial increments by 1, the mod-10 check digit is computed for each, and the full SSCC-18 codes appear in a table — ready to copy or download as CSV/TXT.',
        icon: Download,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best SSCC-18 Generator',
      description:
        'Batch generation, real GS1 mod-10 math, CSV/TXT export. Pure JavaScript arithmetic — everything runs on your device, nothing leaves your browser.',
    },
    items: [
      {
        icon: Zap,
        title: 'Batch Generation',
        description:
          'Generate up to 1000 SSCC-18 codes in one click. Each serial number auto-increments by 1, and each check digit is computed using the real GS1 mod-10 algorithm.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Package,
        title: 'Real GS1 Format',
        description:
          'SSCC-18 = AI(00) + 1-digit extension + 7-digit GS1 Company Prefix + 9-digit serial number + 1-digit mod-10 check digit. The full 18-digit code is GS1-compliant and scannable by every WMS and ERP system.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Download,
        title: 'CSV + TXT Export',
        description:
          'Download the generated SSCCs as a CSV file (with index, full code, and human-readable columns) for your warehouse management system, or as plain text (one SSCC per line) for label printers.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'All generation runs in your browser. Your GS1 Company Prefix and serial numbers never leave your device — no server, no logging, no tracking.',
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
          'All SSCC-18 generation and the bwip-js barcode preview happen in your browser with pure JavaScript — the real GS1 mod-10 algorithm. No data is sent to any server.',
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
          'Encoding, generation, and export run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'SSCC-18 Codes for Every Logistics Scenario',
      description:
        'From pallet labels to EDI 856 advance shipping notices — SSCC-18 is the backbone of modern supply-chain identification.',
    },
    items: [
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Generate SSCC-18 labels for pallets and shipping containers. Required by every major retailer (Walmart, Target, Costco, Tesco) for advanced shipping notices (ASN).',
      },
      {
        icon: Building2,
        title: 'Warehouse Management',
        description:
          'Generate batches of SSCC-18 codes for your WMS (SAP, Oracle, Manhattan). Each pallet gets a unique serial so you can track it through the warehouse.',
      },
      {
        icon: Truck,
        title: 'Cross-Docking',
        description:
          'Pre-generate SSCC-18 labels for cross-dock operations. Apply the label at receiving, scan it through sortation, and confirm delivery with the same code.',
      },
      {
        icon: Boxes,
        title: 'Cycle Counting',
        description:
          'Use SSCC-18 codes for cycle-count pallet identification. Each pallet has a unique serial that ties back to your inventory system.',
      },
      {
        icon: ShoppingCart,
        title: 'Retail Compliance',
        description:
          'Meet retailer vendor compliance requirements (Walmart mandates SSCC-18 on every pallet). Generate, print, apply, ship.',
      },
      {
        icon: FileDown,
        title: 'ASN Generation',
        description:
          'Generate the SSCC-18 codes you need for your Advance Shipping Notice (EDI 856) before the truck leaves the dock.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; #3 adapted to this tool's
  //     real CSV/TXT export feature — it does not export barcode images) ───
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
          'This tool generates everything locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Getting a batch of SSCC-18s into your WMS or label printer means re-typing codes by hand.',
        solution:
          'Export the full batch as CSV (with index, full code, and human-readable columns) or TXT (one SSCC per line) — no watermarks, no caps.',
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
      'Batch Generation',
      'Real GS1 Format',
      'CSV + TXT Export',
      '100% Private',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The GS1 mod-10 math and CSV/TXT export run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about SSCC-18 serial shipping container codes.',
    },
    items: [
      {
        q: 'Is the SSCC-18 generator free?',
        a: 'Yes. No signup, no API key, no credit card. Generate unlimited SSCC-18 codes free forever — for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
      },
      {
        q: 'What is an SSCC-18?',
        a: 'The Serial Shipping Container Code (SSCC-18) is an 18-digit GS1 identification number used to identify logistic units (pallets, cartons, shipping containers). It is required by major retailers for ASN (Advance Shipping Notice) compliance.',
      },
      {
        q: 'What is the structure of an SSCC-18?',
        a: 'SSCC-18 = 1-digit extension digit + 7-digit GS1 Company Prefix + 9-digit serial number + 1-digit mod-10 check digit. The GS1 Application Identifier (00) is prepended for human-readable display.',
      },
      {
        q: 'What is the extension digit?',
        a: 'The extension digit is a single digit (0-9) that increases the capacity of the SSCC-18. It is typically 0 for standard use, but you can use 1-9 to segment different product lines, facilities, or shipping lanes.',
      },
      {
        q: 'Where do I get a GS1 Company Prefix?',
        a: 'From your local GS1 Member Organization — GS1 US (gs1us.org), GS1 UK (gs1uk.org), GS1 Germany (gs1-germany.de), etc. Prefixes are licensed annually and range from 6-12 digits depending on your company size.',
      },
      {
        q: 'How is the check digit computed?',
        a: 'The check digit is computed using the mod-10 (sometimes called the "GS1 check digit") algorithm: multiply digits alternately by 3 and 1 from right-to-left, sum the products, and the check digit makes the total a multiple of 10.',
      },
      {
        q: 'Are the generated SSCC-18 codes globally unique?',
        a: 'Yes — as long as your GS1 Company Prefix is valid and your serial numbers do not repeat within the same prefix, every SSCC-18 is globally unique. The GS1 system guarantees uniqueness through the combination of company prefix + serial number.',
      },
      {
        q: 'Is my data private?',
        a: 'Yes. All generation runs in your browser. Your GS1 Company Prefix and serial numbers never leave your device — no server, no logging, no tracking.',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Open the Generator" anchor + real link rows
  //     that cannot be expressed in LandingFinalCta data).
};
