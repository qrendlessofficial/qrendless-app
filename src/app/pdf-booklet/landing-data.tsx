'use client';

/**
 * PDF Booklet Maker — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfBookletClient.tsx:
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
  Zap,
  Shield,
  BookOpen,
  Grid3x3,
  Printer,
  Layers,
  FileDown,
  MousePointerClick,
  Globe,
  Settings2,
  CheckCircle2,
  Lock,
  WifiOff,
} from '@/components/shared/sprite-icons';

export const pdfBookletLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Booklet Maker',
  heroDescription:
    'Turn any PDF into a fold-ready booklet with the classic saddle-stitch page order — or save paper with 2-up and 4-up sheets. Print double-sided, fold in half, done. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Fold-Ready PDF',
      description:
        'Upload, pick booklet or N-up mode, and download the imposed file ready for printing.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Booklet or N-Up',
        description:
          'Booklet mode arranges pages for folding. N-up mode places 2 or 4 pages per sheet in reading order. Pick the sheet size and margin.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Build and Download',
        description:
          'Click the action button. The imposed PDF is built page by page in your browser, then Download saves it ready for printing.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Booklet Maker',
      description:
        'Saddle-stitch imposition, N-up paper saving, and automatic blank padding — all in your browser.',
    },
    items: [
      {
        icon: Zap,
        title: 'Print-Ready Booklets',
        description:
          'Click "Create Booklet" and the tool re-orders every page into the classic saddle-stitch sequence — last page next to the first — and lays them two-up on landscape sheets.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: BookOpen,
        title: 'Saddle-Stitch Order',
        description:
          'Fold the printed stack in half and the pages read 1, 2, 3… in order — exactly like a magazine. Blank pages are added automatically so every sheet has a front and back.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Grid3x3,
        title: 'N-Up Too',
        description:
          'Not folding? Switch to N-up mode to place 2 or 4 pages per sheet in reading order — the easiest way to save paper on big printouts.',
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
      title: 'Who Makes Booklets from PDFs?',
      description:
        'Zines, programs, manuals, and bulletins — printed, folded, and read like real booklets.',
    },
    items: [
      {
        icon: BookOpen,
        title: 'Zines & Newsletters',
        description:
          'Turn an 8-page PDF into a foldable zine: print, fold, staple — pages land in the right place automatically.',
      },
      {
        icon: Printer,
        title: 'Event Programs',
        description:
          'Print ceremony or wedding programs as booklets so guests flip through them naturally.',
      },
      {
        icon: Layers,
        title: 'Training Manuals',
        description:
          'Workshop handouts read like real booklets instead of a stapled corner of loose pages.',
      },
      {
        icon: FileDown,
        title: 'Paper-Saving Handouts',
        description:
          '4-up mode puts four slides on one sheet — a 40-page deck becomes 10 sheets.',
      },
      {
        icon: MousePointerClick,
        title: 'Comic & Photo Books',
        description:
          'Lay out a small photo book or comic digest with proper spread order before sending it to a print shop.',
      },
      {
        icon: Globe,
        title: 'Church & Community Bulletins',
        description:
          'Weekly bulletins fold into a tidy half-letter booklet with zero manual page sorting.',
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
      'Print-Ready Booklets',
      '100% Private',
      'Saddle-Stitch Order',
      'N-Up Too',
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
      description: 'Everything you need to know about making PDF booklets.',
    },
    items: [
      {
        q: 'Is the PDF booklet maker free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Make one booklet or a hundred — same free price forever.',
      },
      {
        q: 'How does booklet mode arrange the pages?',
        a: 'It uses the classic saddle-stitch order: for a 12-page PDF (padded to 12) the sheets carry [12 | 1], [2 | 11], [10 | 3], [4 | 9], [8 | 5], [6 | 7]. Print double-sided (flip on short edge), fold in the middle, and the pages read 1, 2, 3… in order.',
      },
      {
        q: 'Why did the page count grow?',
        a: 'Booklets need a page count divisible by 4 so every sheet has a front and a back. The tool adds blank pages at the end automatically — that is normal and matches what print shops do.',
      },
      {
        q: 'How do I print the booklet correctly?',
        a: 'In your printer dialog choose double-sided printing with "Flip on short edge", then fold the stack in half. The landscape sheets come out of this tool already paired, so no extra settings are needed in the tool itself.',
      },
      {
        q: 'What does N-up mode do?',
        a: 'N-up places several pages on one sheet in plain reading order — 2 side by side, or 4 in a 2×2 grid. It does not reorder anything; it just shrinks pages to fit. Great for saving paper on draft printouts.',
      },
      {
        q: 'Does the imposed PDF keep my text and images sharp?',
        a: 'Yes. The tool embeds the original pages as vector content and scales them to fit each sheet — no screenshots, no re-render. Text stays crisp at any print size.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All imposition happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Fold That PDF?',
    description:
      'Free, no signup, no watermark. Saddle-stitch order, N-up saving, vector quality. 100% browser-based.',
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
