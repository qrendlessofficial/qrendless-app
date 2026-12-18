'use client';

/**
 * PDF OCR — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfOcrClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: tesseract.js OCR +
 * pdf-lib text layer written in-browser, local download, no upload —
 * the OCR engine/language file loads from a CDN on first use, then caches).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Layers,
  FileDown,
  FileSearch,
  Globe,
  BookOpen,
  MousePointerClick,
  FileText,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfOcrLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF OCR — Make Scanned PDFs Searchable',
  heroDescription:
    'Run text recognition on scanned pages right in your browser, then download a searchable PDF, a plain text file, or both. Pages that already have text are left untouched. 100% private — no upload.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to Searchable',
      description:
        'Upload, pick language and pages, and download a searchable PDF, text file, or both.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop it in, or paste from your clipboard. The page count appears instantly. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Language and Pages',
        description:
          'Choose the printed language, all pages or a range, and whether to skip pages that already have text. Then pick your output format.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Recognize and Download',
        description:
          'Click "Recognize Text". Each scanned page is read at high resolution and gets an invisible text layer. Download the searchable PDF, the text file, or both.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF OCR Tool',
      description:
        'Tesseract OCR and a pdf-lib text layer run inside your browser — your scans stay on your device.',
    },
    items: [
      {
        icon: Zap,
        title: 'Search Inside Scans',
        description:
          'Scanned pages become searchable: select, copy, and find any word with Ctrl+F. An invisible text layer is added — the page image itself stays untouched.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'The OCR engine runs entirely in your browser. Your PDF is never uploaded. The only download is a small language file on first use — after that it is cached.',
        color: 'from-primary to-primary',
      },
      {
        icon: Layers,
        title: 'Whole File or a Range',
        description:
          'Run OCR on every page, or type pages like "1-5, 8". Pages that already have a text layer are detected automatically and copied unchanged.',
        color: 'from-teal-600 to-teal-500',
      },
      {
        icon: FileDown,
        title: 'PDF, Text, or Both',
        description:
          'Save a searchable PDF with hidden text, a plain .txt file with all recognized text, or both packed into one ZIP — your choice.',
        color: 'from-amber-600 to-amber-500',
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

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tags) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Runs OCR on PDFs?',
      description:
        'Archives, invoices, study notes, copy-paste rescue, search indexing, and confidential documents.',
    },
    items: [
      {
        icon: FileSearch,
        title: 'Make Archives Searchable',
        description:
          'Old contracts, deeds, and manuals stored as scans finally get a text layer — search decades of documents in seconds.',
      },
      {
        icon: Globe,
        title: 'Reports and Invoices',
        description:
          'Paper invoices and printed reports become copy-paste friendly, so numbers and names no longer need retyping.',
      },
      {
        icon: BookOpen,
        title: 'Study Notes',
        description:
          'Turn lecture handouts and book chapters into searchable, quotable text you can highlight and cite.',
      },
      {
        icon: MousePointerClick,
        title: 'Copy Text from Scans',
        description:
          'Grab a quote, an address, or a serial number straight from a scanned page without an expensive desktop OCR suite.',
      },
      {
        icon: FileText,
        title: 'Feed Search and Indexing',
        description:
          'Searchable PDFs work with desktop search, document management systems, and cloud drive indexing.',
      },
      {
        icon: Shield,
        title: 'Stay Private',
        description:
          'Confidential documents never leave your device. OCR runs locally — no upload, no server, no copy of your file anywhere.',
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

  // ─── Free forever (old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Search Inside Scans',
      'Whole File or a Range',
      'PDF, Text, or Both',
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

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about running OCR on scanned PDFs.',
    },
    items: [
      {
        q: 'What is OCR?',
        a: 'OCR stands for Optical Character Recognition. It reads the letters in a picture of a page and turns them into real, selectable text. Scanned PDFs are pictures — OCR adds the text layer they are missing.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. The OCR engine and its language data are downloaded to your browser on first use, and your page images are read locally. There is no upload, no server, and no copy of your file saved anywhere.',
      },
      {
        q: 'Which languages are supported?',
        a: 'English, Spanish, French, German, Portuguese, and Italian. Pick the language that matches the printed text in your PDF for the best accuracy.',
      },
      {
        q: 'What happens to pages that already have text?',
        a: 'They are skipped and copied into the result unchanged. Digital PDFs already carry a text layer, so OCR would only waste time. With "Skip pages that already have text" on, only real scanned pages are processed.',
      },
      {
        q: 'How can I improve the accuracy?',
        a: 'Start with clean, straight scans at around 300 DPI. Straighten tilted pages, avoid shadows and blur, and pick the correct language. The results panel shows an average confidence score so you can spot weak pages.',
      },
      {
        q: 'Why is internet needed the first time?',
        a: 'The OCR engine and the language file (about 10-15 MB) load from a public CDN on first use. After that your browser caches them, so later runs are faster and can work offline.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Make Your PDF Searchable?',
    description:
      'Free, no signup, no watermark. Six languages, page ranges, text or PDF output. 100% browser-based.',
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
