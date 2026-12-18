'use client';

/**
 * PDF to Word — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfToWordClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js + docx library
 * in browser, .docx Blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists for this tool and the old page rendered none.
 * - formats / types / controls / compare: the old page had no equivalent
 *   content for these sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  FileText,
  Type,
  Rows3,
  Shield,
  AlertCircle,
  MousePointerClick,
  Settings2,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfToWordLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF to Word — Convert PDF to Editable DOCX',
  heroDescription:
    'Turn any text PDF into a real Word document: paragraphs, headings, and page breaks, fully editable in Word, Google Docs, or LibreOffice. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Conversion in Three Steps',
      description:
        'Select a PDF, pick your extras, and download an editable .docx built in your browser.',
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
        title: 'Pick Extras',
        description:
          'Choose whether headings are detected automatically. Defaults work for most files.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Convert and Save',
        description:
          'Click "Convert to Word". The .docx downloads instantly, ready to open and edit.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF to Word Converter',
      description:
        'A genuine editable .docx with structure kept — paragraphs, headings, and page breaks.',
    },
    items: [
      {
        icon: FileText,
        title: 'Real .docx File',
        description:
          'The output is a genuine Word document you can open in Word, Google Docs, LibreOffice, or Pages — and edit right away.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Type,
        title: 'Smart Paragraphs',
        description:
          'Positioned text is grouped back into lines and paragraphs. Bigger lines become headings, so your document keeps a readable structure.',
        color: 'from-primary to-primary',
      },
      {
        icon: Rows3,
        title: 'Page Breaks Kept',
        description:
          'Each PDF page becomes a Word page, so short documents keep their shape and long ones stay easy to navigate.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Conversion runs inside your browser with pdf.js and docx. Your PDF is never uploaded, stored, or tracked. Free forever.',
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
      title: 'Who Needs PDF to Word?',
      description:
        'Anyone who received a PDF but needs to edit the words inside it.',
    },
    items: [
      {
        icon: FileText,
        title: 'Reuse Old Documents',
        description:
          'Someone sent a PDF but you need to edit it. Convert it back to Word and keep writing.',
      },
      {
        icon: Type,
        title: 'Fix Typos',
        description:
          'Retyping a ten-page PDF is painful. Convert, fix the mistakes, done.',
      },
      {
        icon: Type,
        title: 'Reports and Papers',
        description:
          'Turn published reports into editable Word files for your own summaries and citations.',
      },
      {
        icon: Rows3,
        title: 'Contracts and Forms',
        description:
          'Get agreement text into Word for redlines and tracked changes.',
      },
      {
        icon: AlertCircle,
        title: 'Scanned Files',
        description:
          'Image-only PDFs have no text layer — run the OCR tool first, then convert.',
      },
      {
        icon: Shield,
        title: 'Confidential Files',
        description:
          'Legal drafts and medical records never leave your device during conversion.',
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
      'Real .docx File',
      'Smart Paragraphs',
      'Page Breaks Kept',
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
      description: 'Everything you need to know about the PDF to Word converter.',
    },
    items: [
      {
        q: 'Is the PDF to Word tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How close is the Word file to the original layout?',
        a: 'The text, paragraph structure, headings, and page breaks are preserved, and the file is fully editable. Complex multi-column layouts are flattened to one column, and images are not embedded. For pixel-perfect copies, keep the PDF; for editing, this is the fastest path.',
      },
      {
        q: 'Can I convert a scanned PDF?',
        a: 'Scanned pages are pictures of text, so there is nothing to convert. Run the PDF through the OCR tool first to add a text layer, then convert to Word.',
      },
      {
        q: 'Will the .docx open in Google Docs?',
        a: 'Yes. The file is a standard .docx that opens in Microsoft Word, Google Docs, LibreOffice, and Apple Pages.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Conversion runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Get an Editable Word File?',
    description:
      'Free, no signup, no watermark. Real .docx output with paragraphs and headings. 100% browser-based.',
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
