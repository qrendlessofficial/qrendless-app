'use client';

/**
 * PDF Page Reorder — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfPageReorderClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib + pdf.js
 * in-browser, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a reordered .pdf download),
 *   already covered in steps/features/final CTA — a one-card grid adds nothing.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  MoveVertical,
  FlipHorizontal,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  FileType,
  MousePointerClick,
  Settings2,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfPageReorderLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Reorder pages',
  heroDescription:
    'Rearrange PDF pages in your browser. Drag thumbnails into a new order. Download a new PDF. 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Reorder Pages in 3 Steps',
      description:
        'Upload a PDF, drag the thumbnails into a new order, and download the rearranged file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails for the first 30 pages (longer PDFs still reorder fine). Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Drag Pages to a New Order',
        description:
          'Drag a thumbnail up or down to move it — mouse or touch both work. Click Reverse to flip the whole list.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Reorder and Download',
        description:
          'Click "Reorder Pages". The tool creates a new PDF with the pages in your chosen order. Then click "Download" to save the new PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Page Reorder',
      description:
        'Drag and drop, one-click reverse. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Reorder',
        description:
          'Drag a page to a new spot, hit Reorder, download the new PDF in seconds. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: MoveVertical,
        title: 'Drag to Move',
        description:
          'Drag any thumbnail up or down to a new spot — mouse on desktop, touch on phones and tablets. Click Reverse to flip the whole list.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: FlipHorizontal,
        title: 'One-Click Reverse',
        description:
          'Want the pages in reverse order? Click Reverse and the list flips end-to-end. Great for slideshows or comic-style reads.',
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
      title: 'Reorder PDFs for Every Job',
      description:
        'From messy scans to reversed slide decks — put every page back where it belongs.',
    },
    items: [
      {
        icon: FileText,
        title: 'Fix Report Order',
        description:
          'You got a report with the summary page at the back. Move the summary to the front so readers see it first.',
      },
      {
        icon: FlipHorizontal,
        title: 'Reverse Slides',
        description:
          'A slide deck was exported in reverse. Use the Reverse button to flip the order and read the slides top to bottom.',
      },
      {
        icon: Smartphone,
        title: 'Phone Scans',
        description:
          'Pages from a phone scan landed in a messy order. Drag them into the right sequence before you share the PDF.',
      },
      {
        icon: Eye,
        title: 'Move the Cover',
        description:
          'The cover page ended up in the middle of the PDF. Drag it back to position one with one mouse move.',
      },
      {
        icon: Boxes,
        title: 'Fix Form Pages',
        description:
          'A multi-page form has the signature page in the wrong spot. Move it to the end where it belongs.',
      },
      {
        icon: FileType,
        title: 'Reorder Worksheets',
        description:
          'A workbook has the answer key on page one. Move the answer key to the last page so users can read questions first.',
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
      'Fast Reorder',
      '100% Private',
      'Drag to Move',
      'One-Click Reverse',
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
      description: 'Everything you need to know about reordering pages in a PDF.',
    },
    items: [
      {
        q: 'Is the PDF page reorder tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Reorder one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF page reorder tool work?',
        a: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. It shows a thumbnail for each of the first 30 pages. You drag the thumbnails into a new order. When you click Reorder Pages, the tool creates a new PDF with pdf-lib, then calls newPdf.copyPages(src, [idx]) for each page in your chosen order and adds them one by one. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All reordering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I drag and drop the pages on mobile?',
        a: 'Yes. The thumbnails are touch-enabled — press a page with your finger and drag it to a new spot, the same way you would with a mouse on a desktop.',
      },
      {
        q: 'Can I move the same page more than once?',
        a: 'You can rearrange pages freely, but each page from the source PDF can only appear once in the new order. The new PDF has the same number of pages as the original. To duplicate a page, you would need a different tool.',
      },
      {
        q: 'Is the new page order permanent?',
        a: 'Yes. The new page order is saved inside the new PDF file. When you download and open the new PDF in any viewer, the pages appear in the order you chose. Your original PDF is never changed — only the new one you download.',
      },
      {
        q: 'What happens if I leave the order as-is and click Reorder?',
        a: 'The tool still creates a new PDF with the same page order as the original. This is useful as a clean re-save. If you want a reversed order, click the Reverse button first, then click Reorder Pages.',
      },
      {
        q: 'Can I reorder pages from a password-protected PDF?',
        a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then reorder pages from that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Rearrange Your Pages?',
    description:
      'Free, no signup, no watermark. Drag thumbnails into a new order, then download. 100% browser-based.',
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
