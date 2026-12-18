'use client';

/**
 * PDF Sign — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfSignClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib in-browser,
 * flattened local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the old page renders no demo image and /public/demo-images/ has
 *   none for this tool.
 * - formats: the engine has exactly ONE output format (a signed .pdf download),
 *   already covered in steps/features/final CTA.
 * - types / controls / compare: the old page had no equivalent content.
 * - guide: the old page had no long-form A-to-Z guide section.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  PenTool,
  Calendar,
  Shield,
  MousePointerClick,
  FileDown,
  FileText,
  Check,
  Globe,
  Image,
  Lock,
  WifiOff,
  CheckCircle2,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfSignLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Sign',
  heroDescription:
    'Type, draw, or upload a signature and place it on any page, with a date stamp and check or cross marks. Flattened into the PDF so it works in every reader. Nothing leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Signed PDF',
      description:
        'Upload a PDF, place your signature and marks, and download the signed file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Make Your Signature',
        description:
          'Type your name, draw on the pad, or upload an image. Pick the ink color, then click the page preview to place it. Add a date, checks, or crosses the same way.',
        icon: PenTool,
      },
      {
        num: '03',
        title: 'Apply and Download',
        description:
          'Click "Apply Signature & Download". The signature, date, and marks are drawn into the pages. Download the signed PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Sign Tool',
      description:
        'Three ways to sign, dates and marks, click-to-place — all free and inside your browser.',
    },
    items: [
      {
        icon: PenTool,
        title: 'Three Ways to Sign',
        description:
          'Type your name in italic script, draw it with a finger or mouse, or upload a photo of your signature. Place it anywhere on any page.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Calendar,
        title: 'Dates and Marks',
        description:
          'Stamp the date, drop check marks next to the right lines, and cross out what does not apply. Everything is flattened into the file on save.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and your signature never leave your device. pdf-lib draws them into the file inside your browser. No uploads, no server, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: MousePointerClick,
        title: 'Click to Place',
        description:
          'See a live page preview, click where the signature goes, and switch pages to sign more than one place. Remove any item before you apply.',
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
      title: 'Who Signs PDFs Here?',
      description:
        'From contracts to permission slips — sign, date, and mark any PDF without printing it.',
    },
    items: [
      {
        icon: FileText,
        title: 'Contracts & Agreements',
        description:
          'Sign contracts, NDAs, and offer letters without printing. Place your signature on the signature line and stamp the date next to it.',
      },
      {
        icon: FileDown,
        title: 'Forms & Permissions',
        description:
          'Fill the signature box on school forms, waivers, and permission slips, then email the signed copy back the same minute.',
      },
      {
        icon: Check,
        title: 'Approvals & Checklists',
        description:
          'Check the approved items, cross out the rest, and stamp the date so the record stays clear for everyone.',
      },
      {
        icon: Globe,
        title: 'Remote Signing',
        description:
          'Sign from a phone or laptop anywhere. The signed PDF opens the same in every reader your counterparty uses.',
      },
      {
        icon: Image,
        title: 'Reuse Your Signature',
        description:
          'Upload a photo of your handwritten signature once, then place it as many times as you need while the tab is open.',
      },
      {
        icon: Shield,
        title: 'Private Documents',
        description:
          'Sensitive papers never touch a server. Everything happens in your browser, so medical or legal files stay yours.',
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
      'Three Ways to Sign',
      'Dates and Marks',
      '100% Private',
      'Click to Place',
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
      description: 'Everything you need to know about signing a PDF in your browser.',
    },
    items: [
      {
        q: 'Is a typed or drawn signature legally binding?',
        a: 'This tool creates a visible signature — text, an image, or marks — drawn into the PDF. Whether that counts as a legal signature depends on your country and the agreement. For digital certificates and audit trails, use specialised e-signature software.',
      },
      {
        q: 'Is my document private?',
        a: 'Yes. Your PDF and your signature never leave your device. All signing happens inside your browser with pdf-lib. No upload, no server, no copies.',
      },
      {
        q: 'Can I sign several pages?',
        a: 'Yes. Flip pages with the arrows and click to place your signature, date, or marks anywhere. The list shows every placed item with its page, and you can remove any of them before applying.',
      },
      {
        q: 'Does it work on scanned documents?',
        a: 'Yes. Scanned pages render on the preview like any other page, and your signature is drawn on top. Sign in the blank areas of the scan.',
      },
      {
        q: 'Does it work on phones and tablets?',
        a: 'Yes. The draw pad accepts finger and stylus input, and everything else works by tapping. Open the Settings pill on small screens to pick your signature options.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Sign Your PDF?',
    description:
      'Free, no signup, no watermark. Type, draw, or upload — flattened so it works in every reader.',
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
