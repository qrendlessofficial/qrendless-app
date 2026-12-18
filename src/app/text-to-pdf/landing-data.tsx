'use client';

/**
 * Text to PDF — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in TextToPdfClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib in browser,
 * real selectable text, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists for this tool and the old page rendered none.
 * - formats / types / controls / compare: the old page had no equivalent
 *   content for these sections.
 * - Note: the old features grid rendered without a heading; the features
 *   header title follows the sibling tools' "Why Use This ..." pattern.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Type,
  SlidersHorizontal,
  Shield,
  FileText,
  FileUp,
  ScrollText,
  Globe,
  MousePointerClick,
  Settings2,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const textToPdfLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Text to PDF',
  heroDescription:
    'Turn plain text into a clean, printable PDF. Paste text or load a .txt file, pick the page setup, and download real selectable text — 100% browser-based, your text never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps From Text to PDF',
      description:
        'Paste or load your text, set up the page, then create and download the PDF.',
    },
    items: [
      {
        num: '01',
        title: 'Paste Your Text',
        description:
          'Type, paste from your clipboard, or load a .txt file. A blank line stays a blank line in the PDF.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Set Up the Page',
        description:
          'Pick page size, orientation, font, size, margins, and line spacing. Add page numbers or a title if you like.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Create and Download',
        description:
          'Click "Create PDF". Check the page count and file size, then download — with any file name you want.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Text to PDF Converter',
      description:
        'Real selectable text, full page control, and instant downloads — straight from your notes.',
    },
    items: [
      {
        icon: Zap,
        title: 'Text to PDF in Seconds',
        description:
          'Paste your text, click "Create PDF", and download. Lines wrap to fit the page automatically — no formatting work needed.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Type,
        title: 'Real Selectable Text',
        description:
          'The PDF holds real text drawn with built-in fonts — select it, search it, copy it. Not a screenshot of your notes.',
        color: 'from-primary to-primary',
      },
      {
        icon: SlidersHorizontal,
        title: 'Every Page Option',
        description:
          'Page size, orientation, font, font size, margins, and line spacing. Add page numbers and a first-page title if you want them.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your text never leaves your device. The PDF is built inside your browser with pdf-lib. No uploads. No tracking. No copies.',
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
      title: 'Who Turns Text Into PDFs?',
      description:
        'Notes, logs, manuscripts, and drafts — hand any plain text over as a proper document.',
    },
    items: [
      {
        icon: FileText,
        title: 'Save Notes as PDF',
        description:
          'Paste meeting notes or class notes and get a tidy, printable PDF in one click — ready to share or archive.',
      },
      {
        icon: FileUp,
        title: 'Turn .txt Into PDF',
        description:
          'Load a plain .txt file — exports, logs, manuscripts — and hand it over as a proper document instead of a raw text file.',
      },
      {
        icon: ScrollText,
        title: 'Share Your Writing',
        description:
          'Send stories, scripts, or drafts as PDFs that look the same on every device, with no font surprises.',
      },
      {
        icon: Globe,
        title: 'Print From Anywhere',
        description:
          'No Word, no printer drivers. Open this page on any phone or laptop, paste, and print the PDF.',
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
        solution: 'Processing is instant and local. Once the page is loaded it even works offline.',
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
      'Text to PDF in Seconds',
      'Real Selectable Text',
      'Every Page Option',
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
      description: 'Everything you need to know about the text to PDF converter.',
    },
    items: [
      {
        q: 'Is the text to PDF converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one note or a hundred — same free price forever.',
      },
      {
        q: 'Which characters and languages work?',
        a: 'The built-in PDF fonts (Helvetica, Times Roman, Courier) cover English and most European languages (the WinAnsi set). Characters they cannot draw — emoji, Chinese, Arabic, and similar — are replaced with "?" so the PDF always builds cleanly.',
      },
      {
        q: 'Why does the layout look different from my text editor?',
        a: 'The PDF uses real fonts and real word wrap. Lines break where they fit on the page for your chosen font, size, margins, and line spacing — not where your editor broke them. That is what makes the text selectable and searchable in the PDF.',
      },
      {
        q: 'Is my text uploaded to a server?',
        a: 'No. Your text never leaves your device. The PDF is built inside your browser with pdf-lib. There is no upload, no server, and no copy saved anywhere. 100% private.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Turn Text Into a PDF?',
    description:
      'Free, no signup, no watermark. Real selectable text with full page control. 100% browser-based.',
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
