'use client';

/**
 * Bates Numbering — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfBatesNumberingClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the old page rendered no demo image.
 * - formats / types / controls / compare: the old page had no equivalent
 *   sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Hash,
  Type,
  Layers,
  Shield,
  FileText,
  AlertCircle,
  MousePointerClick,
  Settings2,
  FileDown,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfBatesNumberingLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Bates Numbering — Sequential Stamps for Legal PDFs',
  heroDescription:
    'Stamp every page with a unique sequential number like ABC-000001-XYZ. Choose prefix, padding, suffix, position, size, and opacity. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Bates Stamping in Three Steps',
      description:
        'Pick a PDF, build your stamp format, and download the numbered file instantly.',
    },
    items: [
      {
        num: '01',
        title: 'Select Your PDF',
        description:
          'Click the upload area or drag a PDF in. The page count appears right away.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Build Your Format',
        description:
          'Set prefix, start number, padding, suffix, position, size, and opacity. The preview chip shows the stamp.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Stamp and Save',
        description:
          'Click "Add Bates Numbers". The numbered PDF downloads instantly with a size report.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Bates Numbering Tool',
      description:
        'Sequential numbers, your own format, nine positions — stamped locally with pdf-lib.',
    },
    items: [
      {
        icon: Hash,
        title: 'Sequential Numbers',
        description:
          'Every page gets the next number in the sequence: prefix + padded number + suffix, like ABC-000001-XYZ. Courts and archives accept this format.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Type,
        title: 'Your Format',
        description:
          'Set prefix, suffix, start number, and digit padding from 1 to 10. The live preview shows the exact stamp before you apply it.',
        color: 'from-primary to-primary',
      },
      {
        icon: Layers,
        title: 'Nine Positions',
        description:
          'Place the stamp anywhere: corners, edges, or the center. Font size, opacity, and margin are fully adjustable per run.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Stamping runs inside your browser with pdf-lib. Your PDF is never uploaded, stored, or tracked. Free forever.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (PDF family boilerplate) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Your PDF Files Never Leave Your Device',
      description:
        'No server uploads. No cloud processing. No data collection. Everything runs locally in your browser.',
    },
    items: [
      {
        icon: Shield,
        title: '100% Browser-Based',
        description:
          'All PDF processing happens in your browser with pdf-lib and pdf.js. No files are uploaded to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your PDF files and results never leave your device. No server processing, no API calls, no storage.',
      },
      {
        icon: WifiOff,
        title: 'Works Offline',
        description:
          'Once the page has loaded, the tool keeps working even without an internet connection.',
      },
      {
        icon: FileDown,
        title: 'Local Download Only',
        description:
          'Your result is handed over as a local browser download — it is not kept anywhere and vanishes when you close the tab.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Needs Bates Numbering?',
      description:
        'Discovery productions, court filings, contracts, and invoice batches — uniquely numbered.',
    },
    items: [
      {
        icon: FileText,
        title: 'Legal Discovery',
        description:
          'Stamp production documents with standard Bates numbers so every page has a unique reference.',
      },
      {
        icon: Layers,
        title: 'Court Filings',
        description:
          'Number exhibits and filings sequentially with your firm prefix before submission.',
      },
      {
        icon: Hash,
        title: 'Contracts and Deals',
        description:
          'Give every page of a long contract a controlled number so pages cannot be swapped unnoticed.',
      },
      {
        icon: Type,
        title: 'Accounts Payable',
        description:
          'Prefix invoice batches (e.g. INV2026-0001) so finance teams can reference any page instantly.',
      },
      {
        icon: AlertCircle,
        title: 'Print Shops',
        description:
          'Prepare numbered handbooks, tickets, and forms for printing — all offline in the browser.',
      },
      {
        icon: Shield,
        title: 'Confidential Files',
        description:
          'Sensitive case files never leave your device while being numbered.',
      },
    ],
  },

  // ─── Problems solved (PDF family boilerplate) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Every PDF-Tool Headache — Fixed',
      description:
        'Real problems people have with online PDF tools, and exactly how this tool solves each one.',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    },
    items: [
      {
        problem:
          'Most online PDF tools upload your documents to their servers, where they can be stored, read, or retained.',
        solution:
          'This tool processes your PDF entirely inside your browser — your files never leave your device.',
      },
      {
        problem:
          'Desktop PDF software needs installation, licenses, and constant updates for one quick task.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Free PDF tools stamp watermarks on results, cap daily usage, or hide basic options behind a paywall.',
        solution:
          'No watermarks, no sign-up, no daily caps — every option is free, unlimited, forever.',
      },
      {
        problem:
          'Server-based converters are slow, queue your job, and fail when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (boilerplate: old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Sequential Numbers',
      'Your Format',
      'Nine Positions',
      '100% Private',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. pdf-lib and pdf.js run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about Bates numbering.',
    },
    items: [
      {
        q: 'Is the Bates numbering tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.',
      },
      {
        q: 'What is Bates numbering?',
        a: 'A sequential page-numbering system used in legal, medical, and business fields. Each page gets a unique number like ABC-000001, so any page in a production can be referenced unambiguously.',
      },
      {
        q: 'Does numbering continue across pages of any size?',
        a: 'Yes. Pages are stamped in order with the next number, no matter their size or orientation. Rotated pages are handled so the stamp stays upright and readable.',
      },
      {
        q: 'Can I stamp only some pages?',
        a: 'Bates numbering is sequential by design, so all pages are stamped in order. To number only specific pages with a fixed label, use the PDF Header & Footer or Add Text tools instead.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Stamping runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Number Your Pages?',
    description:
      'Free, no signup, no watermark. Prefix, padding, suffix, nine positions. 100% browser-based.',
    badges: [
      { icon: Shield, text: '100% Browser-Based' },
      { icon: Zap, text: 'No Sign-Up Needed' },
      { icon: WifiOff, text: 'Works Offline' },
      { icon: FileDown, text: 'Local Download Only' },
      { icon: CheckCircle2, text: 'Free Forever' },
    ],
    tagline:
      'QREndless · 100% Browser-Based · No Server Processing · Your Files Never Leave Your Device',
  },
};
