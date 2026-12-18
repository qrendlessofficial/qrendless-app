'use client';

/**
 * PDF to Text — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfToTextClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js text-layer
 * extraction in browser, .txt Blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists for this tool and the old page rendered none.
 * - formats / types / controls / compare: the old page had no equivalent
 *   content for these sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Type,
  Braces,
  Copy,
  Shield,
  FileText,
  Hash,
  ScanLine,
  AlertCircle,
  MousePointerClick,
  Settings2,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfToTextLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF to Text — Extract Plain Text Online',
  heroDescription:
    'Pull clean plain text out of any PDF, page by page or as one block. Add page markers, pick a separator, preview everything, then copy or download a .txt file. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Text Extraction in Three Steps',
      description:
        'Select a PDF, pick your text settings, then extract, preview, and save the plain text.',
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
        title: 'Choose Text Settings',
        description:
          'Pick a page separator and whether to add page markers. Defaults work for most files.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Extract and Save',
        description:
          'Click "Extract Text". Preview the result, copy it, or download it as a .txt file.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF to Text Converter',
      description:
        'Clean text, flexible separators, one-click copy — extracted privately in your browser.',
    },
    items: [
      {
        icon: Type,
        title: 'Clean Plain Text',
        description:
          'Every page becomes readable text with sensible line breaks. Page markers keep long documents easy to navigate.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Braces,
        title: 'Three Separators',
        description:
          'Choose how pages join: a blank line, a dashed line, or nothing at all. One click to change and re-extract.',
        color: 'from-primary to-primary',
      },
      {
        icon: Copy,
        title: 'Preview and Copy',
        description:
          'See the full text in a scrollable preview before you download. Copy everything to your clipboard with one click.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Extraction runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked. Free forever.',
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
      title: 'Who Needs PDF to Text?',
      description:
        'Writers, data pipelines, archives, and anyone who needs the words out of a PDF fast.',
    },
    items: [
      {
        icon: FileText,
        title: 'Writers and Editors',
        description:
          'Pull article or book text out of a PDF for editing in any plain-text editor.',
      },
      {
        icon: Hash,
        title: 'Data Processing',
        description:
          'Feed extracted text into scripts, spreadsheets, or translation tools that only accept TXT.',
      },
      {
        icon: ScanLine,
        title: 'Searchable Archives',
        description:
          'Keep a lightweight text copy of contracts, papers, and manuals for fast searching.',
      },
      {
        icon: Copy,
        title: 'Quoting and Citations',
        description:
          'Copy exact passages from reports and papers without retyping a word.',
      },
      {
        icon: AlertCircle,
        title: 'Scanned Files',
        description:
          'Image-only PDFs return no text — the tool tells you right away and points you to OCR.',
      },
      {
        icon: Shield,
        title: 'Confidential Files',
        description:
          'NDAs, medical records, legal drafts — files that must never leave your device are safe here.',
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
      'Clean Plain Text',
      'Three Separators',
      'Preview and Copy',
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
      description: 'Everything you need to know about the PDF to Text tool.',
    },
    items: [
      {
        q: 'Is the PDF to Text tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How is the text extracted?',
        a: "The tool reads each page's text layer with pdf.js inside your browser and joins the pieces into clean plain text. Nothing is sent to a server.",
      },
      {
        q: 'Why does my PDF show no text?',
        a: 'Scanned PDFs are pictures of text rather than real text, so there is nothing to extract. Run the PDF through the OCR tool first to add a text layer, then extract.',
      },
      {
        q: 'Are page markers required?',
        a: 'No. Turn them off for a single continuous block of text. Turn them on to keep track of where each page starts — useful for citations and proofreading.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Extraction runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Extract Your Text?',
    description:
      'Free, no signup, no watermark. Page markers, separators, copy and download. 100% browser-based.',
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
