'use client';

/**
 * PDF Splitter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfSplitterClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib + JSZip
 * in-browser, local ZIP download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a ZIP of split .pdf
 *   files), already covered in steps/features/final CTA.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Settings2,
  Globe,
  Mail,
  BookOpen,
  Briefcase,
  FileStack,
  SplitSquareHorizontal,
  Archive,
  MousePointerClick,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfSplitterLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Split PDF',
  heroDescription:
    'Split a PDF by page ranges, by size, or extract every page into separate files. Download all as a ZIP. 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Split a PDF in 3 Steps',
      description:
        'Upload a PDF, pick a split mode, and download the ZIP of smaller PDFs — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick a Split Mode',
        description:
          'Choose page ranges (like 1-3, 5-7, 10), one PDF per page, or split every N pages. Type your numbers in the box.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the ZIP',
        description:
          'Click Split PDF. The splits are built in your browser, zipped with JSZip, and offered as one download.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Splitter',
      description:
        'Four split modes, live preview, ZIP download. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Splitting',
        description:
          'Break a PDF into many smaller PDFs in seconds. No waiting, no queue. The splits are ready as soon as you click.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib and JSZip do all the work inside your browser. No uploads. No tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Four Split Modes',
        description:
          'Pick page ranges like 1-3, 5-7. Split into one PDF per page. Or split every N pages into chunks. Or split by target size in KB. Whatever you need.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Split PDFs on the go.',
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
      title: 'Split PDFs for Every Job',
      description:
        'From email attachments to form pages — split PDFs the easy way.',
    },
    items: [
      {
        icon: Mail,
        title: 'Send One Page',
        description:
          'Need to send only page 3 of a 50-page PDF? Split it out and email just that one page. Faster for you and the reader.',
      },
      {
        icon: BookOpen,
        title: 'Split a Book',
        description:
          'Break a long PDF book into chapters. Each chapter becomes its own PDF you can read or share separately.',
      },
      {
        icon: Briefcase,
        title: 'Work Documents',
        description:
          'Pull out the signature page, the cover page, or the appendix from a contract. Share the right pages only.',
      },
      {
        icon: FileStack,
        title: 'Form Pages',
        description:
          'Split a 10-page form into 10 one-page files. Each form is filled out and saved on its own.',
      },
      {
        icon: SplitSquareHorizontal,
        title: 'Magazine Articles',
        description:
          'An article in a magazine PDF starts on page 5 and ends on page 8. Use 5-8 to pull the whole article.',
      },
      {
        icon: Archive,
        title: 'Batch Archive',
        description:
          'Split a big report into smaller chunks so each one opens fast and is easy to store and search.',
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
      'Fast Splitting',
      '100% Private',
      'Four Split Modes',
      'Works Anywhere',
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

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about splitting PDF files.',
    },
    items: [
      {
        q: 'Is the PDF splitter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Split one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF splitter work?',
        a: 'The tool loads your PDF using the pdf-lib JavaScript library. It reads the page count, then splits the PDF into smaller PDFs based on your settings — page ranges, one page per file, or chunks of N pages. Each split is zipped with JSZip so you download one ZIP archive.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All splitting happens inside your browser using pdf-lib and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'What are page ranges?',
        a: 'A page range tells the tool which pages to put in each split. For example, 1-3 means pages 1 through 3. 5-7 means pages 5 through 7. A single number like 10 means just page 10. You can mix them: 1-3, 5-7, 10 creates three splits.',
      },
      {
        q: 'Can I split every page into its own PDF?',
        a: 'Yes. Pick the "Split into individual pages" option. The tool will create one small PDF for each page of your PDF. For a 10-page PDF you get 10 small PDFs, all in one ZIP.',
      },
      {
        q: 'Can I split every N pages?',
        a: 'Yes. Pick the "Split every N pages" option and type a number N. The tool will create a new split every N pages. For a 10-page PDF with N=3 you get 4 splits: pages 1-3, 4-6, 7-9, and 10.',
      },
      {
        q: 'Does splitting reduce PDF quality?',
        a: 'No. Splitting copies pages as-is into new PDFs. The text, fonts, and images stay exactly the same as the original. There is no recompression or quality loss.',
      },
      {
        q: 'Can I split a password-protected PDF?',
        a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then split that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Split Your PDF?',
    description:
      'Free, no signup, no watermark. Four split modes. ZIP download. 100% browser-based.',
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
