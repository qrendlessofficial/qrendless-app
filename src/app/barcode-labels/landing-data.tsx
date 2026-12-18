'use client';

/**
 * Barcode Labels — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeLabelsClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate adapted to this tool's real engine
 * facts (bwip-js WASM rendering + client-side jsPDF, nothing uploaded).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client.
 * - formats / controls / compare: no equivalent old content.
 * - types: the five Avery templates live in the tool's layout dropdown
 *   (engine JSX, LABEL_LAYOUTS); no static landing equivalent existed.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an anchor button and real cross-tool link rows that
 *   LandingFinalCta data cannot express.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import { TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';
import {
  Shield,
  Lock,
  Cpu,
  WifiOff,
  Grid3x3,
  Printer,
  Settings2,
  Barcode,
  Download,
  ShoppingCart,
  Package,
  Building2,
  Smartphone,
  Users,
  Boxes,
} from '@/components/shared/sprite-icons';

export const barcodeLabelsLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero-title section) ───
  heroTitle: 'Barcode Labels — Design & Print Custom Labels',
  heroDescription:
    'Create print-ready barcode labels on A4 sheets. Choose label size, spacing, and barcode type. Download as PDF and print.',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Print Barcode Labels in 3 Steps',
      description:
        'Pick an Avery template, enter your barcode values, and generate a print-ready PDF in seconds.',
    },
    items: [
      {
        num: '01',
        title: 'Pick a Label Template',
        description:
          'Choose your Avery label size — 5160/8160 (30/sheet), 5163/8163 (10/sheet), 5164/8164 (3/sheet), 5167/8167 (80/sheet), or 22806 round (10/sheet).',
        icon: Settings2,
      },
      {
        num: '02',
        title: 'Enter Data + Type',
        description: `Pick a barcode type (Code128, EAN-13, UPC-A, Data Matrix, PDF417, or ${TOTAL_BARCODE_TYPES}+ more). Enter one value per line — or a single value to fill every label.`,
        icon: Barcode,
      },
      {
        num: '03',
        title: 'Generate & Print',
        description:
          'Click "Generate Labels PDF" — get a print-ready Letter-size PDF. Load an Avery sheet, print at 100% scale, and your barcodes land exactly on the die-cut labels.',
        icon: Download,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Barcode Label Generator',
      description: 'Five Avery templates, position-perfect grids, print-ready PDF.',
    },
    items: [
      {
        icon: Grid3x3,
        title: 'Avery-Perfect Grids',
        description:
          'Position-aware label generator for Avery 5160/8160, 5163/8163, 5164/8164, 5167/8167, and 22806 round labels — barcodes land on the die-cut cells.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Printer,
        title: 'Print-Ready PDF',
        description:
          'Generates a Letter-size (8.5" × 11") PDF in inches — exactly the format Avery expects. Print at 100% scale (no fit-to-page) for perfect alignment.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Settings2,
        title: 'Custom Scale 1-5',
        description:
          'Control barcode density with the scale slider — small labels (5167) get sharper, denser barcodes; large labels (5164) get larger, more readable barcodes.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Everything renders in your browser via bwip-js (WASM). No data, no barcode values, no PDF content ever leaves your device.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — adapted to the labels engine:
  //     bwip-js WASM rendering + client-side jsPDF) ───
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
          'Every barcode label is rendered 100% in your browser via bwip-js (WebAssembly), and the PDF is generated client-side with jsPDF. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your data, barcode values, and PDF content never leave your device. Nothing is stored, logged, or shared.',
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
          'Rendering and PDF generation run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Barcode Labels for Every Use',
      description:
        'From shelf labels to event tickets — pick the Avery template that matches your workflow.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Shelf Labels',
        description:
          'Print Code128 or EAN-13 product barcodes on Avery 5160 address labels for retail shelf-edge pricing and SKU identification.',
      },
      {
        icon: Package,
        title: 'Shipping & Carton Labels',
        description:
          'Generate GS1-128 / Code128 barcodes on Avery 5163 (2"×4") shipping labels with carton ID, PO number, and SSCC codes.',
      },
      {
        icon: Building2,
        title: 'Asset & Property Tags',
        description:
          'Print sequential Code128 asset tags on Avery 5167 (80/sheet) for fixed-asset tracking — laptops, monitors, office equipment.',
      },
      {
        icon: Smartphone,
        title: 'Event & Raffle Tickets',
        description:
          'Use Avery 5164 (3/sheet) for large barcode labels on event tickets, raffle entries, or coat-check tags — high-visibility PDF417 or QR.',
      },
      {
        icon: Users,
        title: 'Visitor & Member Badges',
        description:
          'Generate round barcode labels on Avery 22806 (2" Ø) for visitor badges, member cards, or wristband barcodes — PDF417 for high-density data.',
      },
      {
        icon: Boxes,
        title: 'Warehouse Bin Labels',
        description:
          'Print Code128 bin-location labels on Avery 5160/5163 sheets — paste on racks, shelves, and totes for accurate picking.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate, adapted to the PDF
  //     label-sheet output of this tool) ───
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
          'This tool renders everything locally in your browser — your data never leaves your device, and every feature is free.',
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
          'Export position-perfect, print-ready PDF label sheets at 100% scale — no watermarks, no resolution caps.',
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
      'Avery-perfect grids — 5 templates',
      'Print-ready Letter-size PDF',
      'Custom barcode scale 1-5',
      '100% private — nothing leaves your device',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'bwip-js and jsPDF run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the barcode label generator.',
    },
    items: [
      {
        q: 'Is the barcode label generator free?',
        a: 'Yes. No API key, no ads on the PDF. Generate as many label sheets as you want — completely free, forever.',
      },
      {
        q: 'Which Avery label templates are supported?',
        a: 'Avery 5160 / 8160 (3×10 = 30 labels, 1"×2.625"), Avery 5163 / 8163 (2×5 = 10 labels, 4"×2"), Avery 5164 / 8164 (1×3 = 3 labels, 4"×3.33"), Avery 5167 / 8167 (4×20 = 80 labels, 1.75"×0.5"), and Avery 22806 (2×5 = 10 round labels, 2" diameter).',
      },
      {
        q: 'Can I repeat the same barcode on every label?',
        a: 'Yes. Type one barcode value into the textarea and the tool fills every label on the sheet with that same value. Or type one value per line and each label gets a different barcode — the tool cycles through your list across all label positions.',
      },
      {
        q: 'What barcode types can I put on a label?',
        a: `Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, ISBN, and ${TOTAL_BARCODE_TYPES}+ more — all rendered in your browser via bwip-js.`,
      },
      {
        q: 'How do I print the labels?',
        a: 'Click "Generate Labels PDF" — the tool produces a Letter-size (8.5"×11") PDF with barcodes positioned in the exact label grid. Load an Avery label sheet into your printer, print at 100% scale (turn OFF "fit to page"), and your barcodes land exactly on the die-cut labels.',
      },
      {
        q: 'Is my data safe?',
        a: 'Yes. Every barcode label is rendered 100% in your browser via bwip-js (WebAssembly). No data, no barcode values, no PDF content ever leaves your device. The PDF is generated client-side with jsPDF.',
      },
    ],
  },
};
