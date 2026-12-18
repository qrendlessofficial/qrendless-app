'use client';

/**
 * ZPL Generator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in ZPLGeneratorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, SECTION 1 hero title/tagline → hero. Security/problems/
 * free-forever come from the barcode family boilerplate (engine facts — this
 * tool builds ZPL II text and renders the barcode preview with bwip-js, and
 * outputs .zpl text files rather than barcode images, so boilerplate items #1
 * and #3 are adapted to those real engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the real illustration is a 1344×768 landscape webp rendered by
 *   the existing <section> in the client, passed through as the demoImage node.
 * - formats / types / controls / compare: the 10 ZPL barcode types are already
 *   visible in the tool's live type picker and covered in steps and FAQ; the
 *   engine catalog has no per-card landing copy beyond terse format hints.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Open the Generator" anchor and real link rows
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Code2,
  Eye,
  Download,
  Shield,
  Settings,
  Barcode,
  Package,
  Building2,
  Truck,
  ShoppingCart,
  Hospital,
  Boxes,
  WifiOff,
  Lock,
  Cpu,
} from '@/components/shared/sprite-icons';

export const zplGeneratorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old SECTION 1 <h1> + tagline) ───
  heroTitle: 'ZPL Generator — Zebra + Honeywell + TSC Labels',
  heroDescription:
    'Generate Zebra Programming Language (ZPL II) labels for Zebra, Honeywell, and TSC industrial label printers. Configure label size, barcode type, position, and caption. Copy the ZPL text or download the .zpl file.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Print-Ready ZPL Label',
      description:
        'Configure the label, pick the barcode type, and copy the ZPL II text — everything renders live in your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Configure Your Label',
        description:
          'Pick the label dimensions (print width + label length in dots), DPI (203/300/600), and barcode position (X, Y in dots).',
        icon: Settings,
      },
      {
        num: '02',
        title: 'Pick Barcode Type + Data',
        description:
          'Choose from 10 ZPL barcode types (Code 128, EAN-13, UPC-A, ITF, Code 39, PDF417, Data Matrix, QR Code, GS1 DataBar, EAN-8). Enter the data the barcode will encode. Set bar height, narrow bar width, ratio.',
        icon: Barcode,
      },
      {
        num: '03',
        title: 'Copy or Download .zpl',
        description:
          'The ZPL II text appears live. Copy it to paste into your print spooler, or download the .zpl file. Optionally open the Labelary ZPL simulator in a new tab to verify the label renders correctly before printing.',
        icon: Download,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best ZPL Generator',
      description:
        'Real ZPL II text for Zebra, Honeywell, and TSC industrial label printers. No account needed.',
    },
    items: [
      {
        icon: Code2,
        title: 'Real ZPL II Output',
        description:
          'Every command (^XA, ^LH, ^FO, ^BY, ^BC, ^FD, ^FS, ^XZ) follows the Zebra Programming Language II spec. The output runs on any Zebra ZT411, Honeywell PC42t, TSC TDP-225, or compatible label printer.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Eye,
        title: 'Live ZPL + PNG Preview',
        description:
          'The ZPL text updates as you type, plus a rendered PNG preview shows what the printed label will look like — using bwip-js to render the barcode portion of the label.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Download,
        title: 'Copy + Download .zpl',
        description:
          'Copy the ZPL text to paste into your label-printing software, or download as a .zpl file that you can send directly to the printer via Zebra Setup Utilities, Zebra Print Station, or your own network print spooler.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'All ZPL generation runs in your browser. Your data, label dimensions, and barcode text never leave your device — no server, no logging, no tracking.',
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
          'All ZPL II generation and the bwip-js label preview happen in your browser. No data is sent to any server.',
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
          'ZPL text building, validation, and export run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'ZPL Labels for Every Industry',
      description:
        'From warehouse pallets to hospital UDI codes — ZPL II is the de-facto label language for industrial printers.',
    },
    items: [
      {
        icon: Package,
        title: 'Warehouse Labels',
        description:
          'Generate SSCC-18 / Code 128 / Code 39 ZPL labels for Zebra ZT411 printers on every pallet and carton in your warehouse.',
      },
      {
        icon: Building2,
        title: 'Manufacturing Traceability',
        description:
          'Print Data Matrix codes for parts tracking on Honeywell PC42t industrial printers. Encode serial numbers, lot codes, and production dates.',
      },
      {
        icon: Truck,
        title: 'Shipping & Logistics',
        description:
          'Generate ITF-14 / GS1-128 ZPL labels for shipping containers, with human-readable captions below the barcode.',
      },
      {
        icon: ShoppingCart,
        title: 'Retail Shelf Labels',
        description:
          'Print EAN-13 / UPC-A shelf-edge labels for retail. Pair the barcode with a product name caption.',
      },
      {
        icon: Hospital,
        title: 'Healthcare UDI',
        description:
          'Generate GS1 DataMatrix ZPL labels for Unique Device Identification (UDI) compliance. Encode GTIN + serial + lot + expiry.',
      },
      {
        icon: Boxes,
        title: 'Asset Tagging',
        description:
          'Print QR Code ZPL labels for asset tracking. Each tag links to a record in your asset-management system.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; #3 adapted to this tool's
  //     real copy/download .zpl feature — it outputs label text, not images) ───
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
          'This tool builds ZPL labels locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label design software needs installation, licenses, and updates for one batch of labels.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Hand-writing ^XA/^FO/^BC commands is error-prone, and label design suites are expensive.',
        solution:
          'The tool builds the full ZPL II text for you — copy it or download a .zpl file, no watermarks, no caps.',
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
      'Real ZPL II Output',
      'Live ZPL + PNG Preview',
      'Copy + Download .zpl',
      '100% Private',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The ZPL II text building and bwip-js preview run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about ZPL II label generation.',
    },
    items: [
      {
        q: 'Is the ZPL generator free?',
        a: 'Yes. No signup, no API key, no credit card. Generate unlimited ZPL labels free forever.',
      },
      {
        q: 'What is ZPL?',
        a: 'ZPL (Zebra Programming Language) is a page-description language used by Zebra, Honeywell, and TSC industrial label printers. ZPL II is the current version — a text-based format where each command starts with `^` (caret) followed by a 2-letter code and parameters.',
      },
      {
        q: 'What printers support ZPL II?',
        a: 'Zebra (ZT411, ZT421, ZD420, ZD621, GX420, GX421, etc.), Honeywell (PC42t, PC42d, PC43, PD43), TSC (TDP-225, TTP-2443, TTP-2610), and many others. ZPL II is the de-facto standard for industrial thermal label printers.',
      },
      {
        q: "What's a 'dot'?",
        a: 'A dot is the smallest printable unit — equivalent to 1/DPI inches. At 203 DPI, 1 dot = 0.0049 inches (~0.125 mm). At 300 DPI, 1 dot = 0.0033 inches (~0.085 mm). At 600 DPI, 1 dot = 0.0017 inches (~0.042 mm).',
      },
      {
        q: 'How do I send the .zpl file to my printer?',
        a: 'Three ways: (1) Zebra Setup Utilities — connect your printer via USB and "Send File". (2) Zebra Print Station mobile app — open the .zpl file from your phone. (3) Network spooler — `COPY yourlabel.zpl \\\\printer-ip\\sharename` from a Windows command prompt, or `lp -d printername yourlabel.zpl` from Linux/macOS.',
      },
      {
        q: 'What is Labelary?',
        a: "Labelary (labelary.com) is a free online ZPL viewer and simulator. We link to it so you can verify your generated ZPL renders correctly before printing — but you don't need to use it; the bwip-js preview in our tool shows the barcode portion of the label already.",
      },
      {
        q: 'Is my data private?',
        a: 'Yes. All ZPL generation runs in your browser. Your data, label dimensions, and barcode text never leave your device — no server, no logging, no tracking.',
      },
      {
        q: 'What barcode types are supported?',
        a: '10 ZPL barcode types: Code 128 (^BC), EAN-13 (^BE), EAN-8 (^B8), UPC-A (^B9), ITF/Interleaved 2 of 5 (^B2), Code 39 (^B3), PDF417 (^B7), Data Matrix (^BX), QR Code (^BQ), GS1 DataBar (^BR).',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Open the Generator" anchor + real link rows
  //     that cannot be expressed in LandingFinalCta data).
};
