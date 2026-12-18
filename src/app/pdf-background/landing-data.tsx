'use client';

/**
 * PDF Background — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfBackgroundClient.tsx:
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
  Droplets,
  Images,
  FileText,
  Shield,
  AlertCircle,
  MousePointerClick,
  Settings2,
  FileDown,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfBackgroundLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Background — Color & Image Backgrounds for PDFs',
  heroDescription:
    'Add a color tint or a full-page image background to any PDF — all pages or just one. Opacity, fit mode, and instant download. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Backgrounds in Three Steps',
      description:
        'Pick a PDF, choose a color tint or image background, apply and download instantly.',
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
        title: 'Pick Color or Image',
        description:
          'Choose a color and opacity, or upload a background image with a fit mode and opacity.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Apply and Save',
        description:
          'Click "Apply Background". The styled PDF downloads instantly with a size report.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Background Tool',
      description:
        'Color tints and full-page image backgrounds with opacity and fit control — all inside your browser.',
    },
    items: [
      {
        icon: Droplets,
        title: 'Color Tint',
        description:
          'Pick any color and set its strength with the opacity slider. A light tint keeps text readable while giving every page a clean tone.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Images,
        title: 'Image Background',
        description:
          'Use a photo, logo sheet, or texture as the page background. Cover, contain, or stretch fitting with full control over opacity.',
        color: 'from-primary to-primary',
      },
      {
        icon: FileText,
        title: 'All Pages or One',
        description:
          'Apply the background to every page, or just one page with the page picker. Great for cover pages and dividers.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Everything runs inside your browser with pdf-lib. Your PDF and images are never uploaded, stored, or tracked.',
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
      title: 'Who Needs a PDF Background?',
      description:
        'Brand tints, cover photos, certificate tones, and soft watermarks — styled locally.',
    },
    items: [
      {
        icon: Droplets,
        title: 'Branded Documents',
        description:
          'Give proposals and reports a subtle brand-color tint on every page.',
      },
      {
        icon: Images,
        title: 'Cover Pages',
        description:
          'Put a photo or artwork behind page one as a cover, keep inner pages clean.',
      },
      {
        icon: FileText,
        title: 'Certificates',
        description:
          'Add a decorative border image or pale parchment tone behind certificate text.',
      },
      {
        icon: Images,
        title: 'Watermark-Light',
        description:
          'A very low-opacity image across all pages works like a soft watermark.',
      },
      {
        icon: AlertCircle,
        title: 'Readability First',
        description:
          'Keep opacity low so black text stays readable on any background.',
      },
      {
        icon: Shield,
        title: 'Confidential Files',
        description:
          'Internal reports never leave your device while you style them.',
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
      'Color Tint',
      'Image Background',
      'All Pages or One',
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
      description: 'Everything you need to know about PDF backgrounds.',
    },
    items: [
      {
        q: 'Is the PDF background tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Style one PDF or a hundred — same free price forever.',
      },
      {
        q: 'Does the background go behind the text?',
        a: 'It is drawn as a full-page layer over your pages, so with a low opacity it reads like a tint behind the text. Keep the opacity slider low (20-40%) so black text stays perfectly readable.',
      },
      {
        q: 'Which image formats work as a background?',
        a: 'PNG, JPG, WebP, GIF, BMP, and SVG. The image is normalized in your browser and placed full-page in cover, contain, or stretch mode.',
      },
      {
        q: 'Can I style only the first page?',
        a: 'Yes. Switch "Apply to" to "This page only" and pick the page number. Perfect for cover pages.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Everything runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Style Your Pages?',
    description:
      'Free, no signup, no watermark. Color tints and image backgrounds. 100% browser-based.',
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
