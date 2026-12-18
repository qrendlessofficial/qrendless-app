'use client';

/**
 * Bulk Barcode — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BulkBarcodeClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate adapted to this tool's real engine
 * facts (bwip-js WASM rendering + client-side CSV parsing, JSZip and PDF
 * generation — nothing uploaded).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client.
 * - formats / types / controls / compare: the type catalog lives in the tool's
 *   dropdown (engine JSX); no static landing equivalent existed.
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
  Zap,
  Archive,
  Grid3x3,
  FileSpreadsheet,
  Settings2,
  Download,
  ShoppingCart,
  Package,
  Building2,
  Smartphone,
  Users,
  Boxes,
} from '@/components/shared/sprite-icons';

export const bulkBarcodeLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero section) ───
  heroTitle: 'Bulk Barcode Generator',
  heroDescription:
    'Generate 100+ Barcodes at Once — Paste a list (one barcode per line) or upload a CSV. Pick a type, set the scale, hit Generate.',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Generate 100 Barcodes in 3 Steps',
      description:
        'Paste your list or CSV, pick the barcode type and scale, then download a ZIP of PNGs or a grid PDF.',
    },
    items: [
      {
        num: '01',
        title: 'Paste or Upload Data',
        description:
          'Type or paste one barcode value per line into the textarea, or upload a CSV with one value per line / first column. We strip empty lines and trim whitespace.',
        icon: FileSpreadsheet,
      },
      {
        num: '02',
        title: 'Pick Type & Scale',
        description: `Select from ${TOTAL_BARCODE_TYPES}+ barcode types — Code128, EAN-13, UPC-A, Data Matrix, PDF417, GS1-128, ISBN, and more. Adjust scale (1-10) for the output resolution.`,
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Generate & Download',
        description:
          'Click Generate. Watch progress bar move ("Processing 5 of 50…"). Preview the first 10 thumbnails. Then download all barcodes as a ZIP of PNGs or a grid PDF.',
        icon: Download,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Bulk Barcode Generator',
      description:
        'More types than most paid bulk generators. CSV upload, ZIP download, grid PDF — all free.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Bulk Generation',
        description:
          'Paste a list or upload a CSV — get hundreds of barcodes rendered in seconds, entirely in your browser via bwip-js WebAssembly.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Archive,
        title: 'ZIP of PNGs',
        description:
          'Download every barcode as an individual high-resolution PNG, zipped into a single archive — perfect for import into your WMS or PIM.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Grid3x3,
        title: 'Print-Ready Grid PDF',
        description:
          'Alternatively, export all barcodes laid out in a grid on a single PDF — print-ready, no further formatting needed.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your data never leaves your browser. CSV uploads are parsed client-side. Bulk generation runs entirely in your browser.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — adapted to the bulk engine:
  //     bwip-js WASM + client-side CSV/ZIP/PDF) ───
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
          'Every barcode is rendered 100% in your browser via bwip-js (WebAssembly). The CSV is parsed client-side, and the ZIP and PDF are generated client-side too. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your CSV uploads, list data, and barcode text never leave your device. Nothing is stored, logged, or shared.',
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
          'Rendering, zipping, and PDF generation run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Bulk Barcodes for Every Industry',
      description:
        'From retail catalogs to event tickets — generate the right barcodes in bulk for any workflow.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Products',
        description:
          'Bulk-generate EAN-13 / UPC-A barcodes for an entire SKU catalog from a CSV exported by your POS or PIM system.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Create Code128 / GS1-128 tracking barcodes in bulk for shipping labels, carton IDs, and warehouse pick lists.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Batch-generate Data Matrix codes for parts tracking, production line identification, and quality-control workflows.',
      },
      {
        icon: Smartphone,
        title: 'Event Tickets',
        description:
          'Generate unique Aztec / PDF417 codes for thousands of event tickets, boarding passes, or one-time coupons.',
      },
      {
        icon: Users,
        title: 'Libraries & Schools',
        description:
          'Print Codabar / Telepen labels for book collections and student ID cards — one batch per shelf or class.',
      },
      {
        icon: Boxes,
        title: 'Warehouse Inventory',
        description:
          'Bulk-create ITF-14 / GS1-128 carton labels for inbound shipments — print the grid PDF straight to a label printer.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate, adapted to the ZIP/PDF
  //     output of this tool) ───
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
          'Export high-resolution PNGs in a ZIP or a print-ready grid PDF — no watermarks, no resolution caps.',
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
      'Instant bulk generation',
      'ZIP of high-resolution PNGs',
      'Print-ready grid PDF',
      '100% private — nothing leaves your device',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'bwip-js, JSZip, and the PDF generation all run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about the bulk barcode generator.',
    },
    items: [
      {
        q: 'Is the bulk barcode generator free?',
        a: 'Yes. No signup, no API key, no watermark. Generate as many barcodes as you want in one batch — 100, 500, 1,000 — all for free, all in your browser.',
      },
      {
        q: 'How many barcodes can I generate at once?',
        a: 'The tool processes as many lines as your browser can render. For best performance, keep batches under ~500 barcodes. The ZIP will include one PNG per barcode and the grid PDF will lay them all out automatically.',
      },
      {
        q: 'What barcode types can I generate in bulk?',
        a: `Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, GS1 Data Matrix, ISBN, and ${TOTAL_BARCODE_TYPES}+ more — all from the same dropdown, all rendered in your browser via bwip-js.`,
      },
      {
        q: 'How does the CSV upload work?',
        a: 'Click "Upload CSV" and select a file. The tool parses it client-side: if a row has multiple columns, the first column is used. Empty lines and whitespace are stripped. No data is sent to a server.',
      },
      {
        q: 'What download formats are supported?',
        a: 'Two formats: (1) a ZIP archive with one PNG per barcode — perfect for importing into inventory systems or printing individually; (2) a single grid PDF with all barcodes laid out in rows and columns — print-ready.',
      },
      {
        q: 'Is my data safe?',
        a: 'Yes. Every barcode is rendered 100% in your browser via bwip-js (WebAssembly). No CSV upload, no list data, no barcode text ever leaves your device. The ZIP and PDF are generated client-side too.',
      },
    ],
  },
};
