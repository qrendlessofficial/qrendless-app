'use client';

/**
 * Barcode Generator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeGeneratorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate (bwip-js engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no ToolDemoImage node exists; the marketing hero's CTA button +
 *   illustration are passed through as the demoImage node from the client.
 * - formats / types / controls / compare: the interactive "100+ Barcode Types"
 *   picker is kept as live JSX (buttons wired to goToType) and passed through
 *   the guide slot; no static replacement was invented.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Start Now" button and real link rows that cannot
 *   be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import { TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';
import {
  Zap,
  Shield,
  Lock,
  Cpu,
  WifiOff,
  Download,
  Globe,
  ShoppingCart,
  Package,
  Building2,
  Smartphone,
  Users,
  MousePointerClick,
  Settings2,
  FileDown,
} from '@/components/shared/sprite-icons';

export const barcodeGeneratorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old marketing-view <h1> + tagline) ───
  heroTitle: 'Barcode Generator — Create 100+ Barcode Types Online',
  heroDescription:
    'Generate EAN-13, UPC-A, Code 128, Data Matrix, PDF417, GS1 DataBar, and 100+ barcode types. Download as PNG or SVG.',

  // ─── How it works (from old HOW_IT_WORKS; num = '01','02','03';
  //     title WITHOUT the leading "1. " prefix; no details — the old content
  //     had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Create a Barcode in 3 Steps',
      description:
        'Pick a barcode type, type your data, and download — everything runs inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Choose Your Type',
        description: `Select from ${TOTAL_BARCODE_TYPES}+ barcode types — Code128, EAN-13, Data Matrix, PDF417, GS1 DataBar, HIBC, postal codes and more. Each type is optimized for its use case.`,
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Enter Your Data',
        description:
          'Type the text, number, or code you want to encode. Adjust colors, size, and scale. See your barcode update instantly.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download Free',
        description:
          'Download as PNG for web use or SVG for print. Both are free. Ready to use immediately.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Barcode Generator',
      description: 'More barcode types than most paid generators.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Generation',
        description:
          'Barcodes appear instantly as you type. No waiting, no page reload. Pure JavaScript rendering in your browser.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'No data leaves your browser. No server uploads. No tracking. Your barcode data stays on your device.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Download,
        title: 'Download Free',
        description:
          'Export as PNG for web or SVG for print. Both formats are free. Print-ready quality.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Offline with PWA.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — bwip-js engine facts) ───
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
          'All barcode generation and scanning happens in your browser with bwip-js and the ZXing engine. No data is sent to any server.',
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
      title: 'Barcodes for Every Industry',
      description:
        'From retail products to postal services — generate the right barcode type for your needs.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Products',
        description:
          'Generate EAN-13, UPC-A barcodes for product packaging, shelf labels, and point-of-sale scanning.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Create Code128, GS1-128 barcodes for shipping labels, tracking numbers, and warehouse management.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Print Data Matrix codes for parts tracking, quality control, and production line identification.',
      },
      {
        icon: Smartphone,
        title: 'Mobile Tickets',
        description:
          'Generate Aztec codes for boarding passes, event tickets, and transport passes.',
      },
      {
        icon: Users,
        title: 'Libraries',
        description:
          'Create Telepen, Codabar barcodes for book tracking, member cards, and inventory management.',
      },
      {
        icon: Globe,
        title: 'Postal Services',
        description:
          'Generate Royal Mail, USPS, PostNet barcodes for mail sorting and delivery tracking.',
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
      'Instant generation as you type',
      '100% private — nothing leaves your device',
      'PNG and SVG downloads',
      'Works anywhere — phone, tablet, desktop',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'bwip-js runs inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the barcode generator.',
    },
    items: [
      {
        q: 'Is the barcode generator free?',
        a: `Yes. No API key, no credit card. Generate unlimited barcodes in ${TOTAL_BARCODE_TYPES}+ types. Free forever.`,
      },
      {
        q: 'What barcode types are supported?',
        a: `Code128, Code39, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, GS1 DataBar, HIBC, postal codes, and ${TOTAL_BARCODE_TYPES}+ more. All generated in your browser.`,
      },
      {
        q: 'Can I download barcodes as SVG?',
        a: 'Yes. Download as PNG (raster) or SVG (vector, scalable for print). Both formats are free.',
      },
      {
        q: 'Does it work offline?',
        a: 'The barcode generator runs 100% in your browser. If you install QREndless as a PWA, it works offline after first load.',
      },
      {
        q: 'Is my data safe?',
        a: 'Yes. All barcode generation happens in your browser. No data is sent to any server. Your information stays private.',
      },
      {
        q: 'Can I use these barcodes commercially?',
        a: 'Yes. No attribution required. Use them on products, packaging, labels, tickets, or any commercial application. Free for any use.',
      },
    ],
  },
};
