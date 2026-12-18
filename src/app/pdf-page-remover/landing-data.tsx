'use client';

/**
 * PDF Page Remover — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfPageRemoverClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib + pdf.js
 * in-browser, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a trimmed .pdf download),
 *   already covered in steps/features/final CTA — a one-card grid adds nothing.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Eye,
  Trash2,
  FileDown,
  Smartphone,
  Boxes,
  FileType,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfPageRemoverLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Delete pages',
  heroDescription:
    "Remove pages from a PDF in your browser. See every page as a thumbnail, click the ones you don't want, download the trimmed PDF. 100% browser-based.",

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Remove Pages in 3 Steps',
      description:
        'Upload a PDF, click the thumbnails to delete, and download the trimmed file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails for the first 30 pages (longer PDFs still work fully). Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Click Pages to Remove',
        description:
          'Tap each thumbnail you want to delete. A red badge shows how many pages you marked. Keep at least one page.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Remove and Download',
        description:
          'Click "Remove Pages". The tool saves a new PDF without the pages you picked. Then click "Download" to save the trimmed PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Page Remover',
      description:
        'Live thumbnails, one-click remove, instant download. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Removal',
        description:
          'Click the pages you want gone, hit Remove, download the trimmed PDF in seconds. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Eye,
        title: 'See Thumbnails First',
        description:
          'Each of the first 30 pages shows up as a small preview after upload (longer PDFs still delete fine). You know exactly which page is which before you delete anything.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Trash2,
        title: 'Delete Any Page',
        description:
          'Remove the cover page, the last page, the blank pages, or a middle page. One click each. The tool keeps the rest in order.',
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
      title: 'Trim PDFs for Every Job',
      description:
        'From blank pages to cover pages to mobile uploads — delete pages the easy way.',
    },
    items: [
      {
        icon: FileDown,
        title: 'Remove Blank Pages',
        description:
          'Some PDFs from scanners or printers have blank pages between sections. Delete the blanks so the file reads clean.',
      },
      {
        icon: Trash2,
        title: 'Drop the Cover Page',
        description:
          'A report has a heavy cover page you do not need. Remove just that page and keep the rest of the document.',
      },
      {
        icon: FileDown,
        title: 'Trim the Last Page',
        description:
          'The last page is a signature page or a thank-you note you do not need. Delete it in one click.',
      },
      {
        icon: Smartphone,
        title: 'Cut Mobile Uploads',
        description:
          'A PDF you got on your phone has extra pages of ads or notices. Remove those pages before you forward it.',
      },
      {
        icon: Boxes,
        title: 'Clean Up Slide Decks',
        description:
          'Exported slides often have a title slide and an end slide you do not want. Delete both with two clicks.',
      },
      {
        icon: FileType,
        title: 'Share a Subset',
        description:
          'A long PDF has the pages you want plus pages you do not. Remove the extras and share a clean, focused PDF.',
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
      'Fast Removal',
      '100% Private',
      'See Thumbnails First',
      'Delete Any Page',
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
      description: 'Everything you need to know about removing pages from a PDF.',
    },
    items: [
      {
        q: 'Is the PDF page remover free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Delete pages from one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF page remover work?',
        a: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. You see thumbnails of the first 30 pages. You click the pages you want to delete. When you click Remove Pages, the tool calls pdfDoc.removePage(index) for each page you picked, then saves the new PDF. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All page removal happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I delete more than one page at a time?',
        a: 'Yes. You can click as many pages as you want. The tool will remove every page you marked, all in one pass. The remaining pages keep their original order.',
      },
      {
        q: 'What happens if I mark every page for removal?',
        a: 'A PDF must have at least one page. If you mark every page, the tool will warn you and stop. Pick at least one page to keep, then click Remove Pages again.',
      },
      {
        q: 'Are the deleted pages really gone?',
        a: 'Yes. The new PDF you download is a fresh file that does not contain the pages you removed. Your original file is never changed — if you want a page back, just upload the original PDF again.',
      },
      {
        q: 'Will deleting pages reduce the file size?',
        a: 'Usually yes. Pages you remove also remove their text, images, and resources. A PDF with fewer pages is almost always smaller than the same PDF with more pages.',
      },
      {
        q: 'Can I delete pages from a password-protected PDF?',
        a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then delete pages from that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Delete Some Pages?',
    description:
      'Free, no signup, no watermark. Click the pages you want gone. Download the trimmed PDF. 100% browser-based.',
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
