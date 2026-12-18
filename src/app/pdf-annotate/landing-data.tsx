'use client';

/**
 * PDF Annotate — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfAnnotateClient.tsx:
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
  Brush,
  Layers,
  Shield,
  MousePointerClick,
  PenTool,
  StickyNote,
  FileDown,
  FileText,
  Move,
  Globe,
  CheckCircle2,
  Upload,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfAnnotateLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Annotate',
  heroDescription:
    'Highlight areas, draw shapes and ink, and drop sticky notes on any PDF — flattened into the pages so every reader shows your marks. 100% browser-based; nothing is uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Marked-Up PDF',
      description:
        'Upload a PDF, mark up the pages, then download one clean annotated file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.',
        icon: Upload,
      },
      {
        num: '02',
        title: 'Mark Up the Pages',
        description:
          'Pick a tool and a color, then drag on the page to highlight, draw, or sketch. Click to drop a sticky note. Flip pages to keep going.',
        icon: Brush,
      },
      {
        num: '03',
        title: 'Apply and Download',
        description:
          'Click "Apply Marks & Download". pdf-lib draws every mark into the pages as real vector content. Then download the finished PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Annotate with This Tool',
      description:
        'Nine markup tools, flattened vector marks, and full undo — everything runs inside your browser.',
    },
    items: [
      {
        icon: Brush,
        title: 'Nine Markup Tools',
        description:
          'Highlight areas, draw rectangles and ellipses, add lines and arrows, sketch freehand ink, strike through text or squiggle-under it, and drop sticky notes — all on one page preview.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Layers,
        title: 'Flattened Marks',
        description:
          'Marks are drawn into the page content, not added as removable comments. Every PDF reader shows them exactly as you drew them — on screen and on paper.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the marks, all inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: MousePointerClick,
        title: 'Undo Until It Is Right',
        description:
          'Nothing changes until you click Apply. Remove the last mark or clear the whole page, redraw as often as you like, then download one clean file.',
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
      title: 'Who Marks Up PDFs?',
      description:
        'Reviews, study notes, sign-offs, and handoffs — marks that print with the page.',
    },
    items: [
      {
        icon: FileText,
        title: 'Review & Feedback',
        description:
          'Mark up drafts and contracts: highlight the clauses that matter, arrow the fixes, and note your questions for the author.',
      },
      {
        icon: StickyNote,
        title: 'Study Notes',
        description:
          'Highlight key passages and add short notes while you study. The marks print with the page, so paper copies keep your notes too.',
      },
      {
        icon: PenTool,
        title: 'Design Sign-Offs',
        description:
          'Circle the approved option, sketch corrections over mockups, and send one annotated file instead of ten screenshots.',
      },
      {
        icon: Move,
        title: 'Team Handoffs',
        description:
          'Point at the exact spot with an arrow and a note so teammates know what to change without a meeting.',
      },
      {
        icon: Globe,
        title: 'Client Approvals',
        description:
          'Send clients a marked-up PDF they can open anywhere. Flattened marks cannot be accidentally deleted from the file.',
      },
      {
        icon: CheckCircle2,
        title: 'Checklist Printing',
        description:
          'Highlight the items that still need work and note deadlines before you print — the marks come out of the printer with the page.',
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
      'Nine Markup Tools',
      'Flattened Marks',
      '100% Private',
      'Undo Until It Is Right',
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
      description: 'Everything you need to know about annotating PDFs.',
    },
    items: [
      {
        q: 'Is the PDF annotate tool free and private?',
        a: 'Yes, it is 100% free with no signup and no watermark. Your PDF never leaves your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.',
      },
      {
        q: 'Are the marks flattened into the PDF?',
        a: 'Yes. Marks are drawn straight into the page content as vector graphics and text, so they show in every PDF reader and print exactly as you drew them. They are not movable comment annotations.',
      },
      {
        q: 'Can I undo marks before download?',
        a: 'Yes. Nothing is written into the file until you click "Apply Marks & Download". "Undo" removes the last mark on the current page and "Clear page" removes all of them, so you can redraw as often as you like.',
      },
      {
        q: 'Does it work on scanned PDFs?',
        a: 'Yes. Scanned pages render as images and your marks are drawn on top of them. Highlights sit over the scan, so they work the same way as on text pages.',
      },
      {
        q: 'Does it work on mobile?',
        a: 'Yes. Draw with your finger or a stylus — the canvas ignores accidental scroll while you draw. Open the Settings pill to pick tools and colors, then apply and download as usual.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Mark Up Your PDF?',
    description:
      'Free, no signup, no watermark. Highlights, shapes, ink, and notes — flattened so they show everywhere.',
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
