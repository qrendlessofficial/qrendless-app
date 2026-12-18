'use client';

/**
 * PDF Grayscale Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfGrayscaleClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf.js render + pdf-lib
 * rebuild in-browser, local blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Contrast,
  Layers,
  MousePointerClick,
  Settings2,
  FileDown,
  Globe,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfGrayscaleLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Grayscale Converter',
  heroDescription:
    'Turn any PDF black-and-white — every page re-rendered in true gray at print-ready quality. Convert all pages or just some, and shrink big color scans. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to Black & White',
      description:
        'Upload, pick quality and page scope, and download a true-gray PDF — nothing is sent to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Quality & Pages',
        description:
          'Standard, High, or Max quality — and optionally limit conversion to specific pages like "1-5, 8". Skipped pages stay exactly as they were.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Convert and Download',
        description:
          'Click "Convert to Grayscale". Each converted page is re-rendered in true gray at your chosen quality. Then click Download.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Grayscale Converter',
      description:
        'True-gray re-rendering with pdf.js and pdf-lib inside your browser — page by page, at the quality you pick.',
    },
    items: [
      {
        icon: Zap,
        title: 'One Click to Gray',
        description:
          'Click "Convert to Grayscale" and every page is re-rendered in true gray — no colored headers, no tinted scans, no half-gray photos.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf.js and pdf-lib libraries do all the work inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Contrast,
        title: 'Smaller Files',
        description:
          'Grayscale JPEGs are far smaller than color ones — a 20 MB color scan often shrinks to a few MB. Pick Standard, High, or Max quality to balance size and sharpness.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Layers,
        title: 'Convert Only Some Pages',
        description:
          'Type pages like "1-5, 8" to gray out just part of the document. Pages you skip keep their original vector content — untouched, text still selectable.',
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

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tags) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Converts PDFs to Grayscale?',
      description:
        'Cheaper printing, cleaner scans, e-reader reading, archives, B&W forms, and monochrome-style documents.',
    },
    items: [
      {
        icon: FileDown,
        title: 'Cheaper Printing',
        description:
          'Most print shops charge less for grayscale. Convert a color PDF before sending it so the bill stays small.',
      },
      {
        icon: Layers,
        title: 'Clean Scans',
        description:
          'Phone-scanned pages often have a gray or yellow tint. Convert to true gray so every page looks evenly scanned.',
      },
      {
        icon: Globe,
        title: 'E-Reader Reading',
        description:
          'E-ink devices show gray anyway. Convert first so photos and backgrounds stay readable on a Kindle or Kobo.',
      },
      {
        icon: Shield,
        title: 'Archival Copies',
        description:
          'Gray versions of color documents age well in archives — smaller files, no color drift, easy to batch.',
      },
      {
        icon: Contrast,
        title: 'B&W Forms',
        description:
          'Forms meant for black-and-white printers look better after a gray pass — no muddy color fills or faint color text.',
      },
      {
        icon: MousePointerClick,
        title: 'Newspaper-Style Docs',
        description:
          'Give reports or posters a classic monochrome look for print or a vintage-style release.',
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
      'One Click to Gray',
      'Smaller Files',
      'Convert Only Some Pages',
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
      description: 'Everything you need to know about converting PDFs to grayscale.',
    },
    items: [
      {
        q: 'Is the PDF grayscale converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the grayscale converter work?',
        a: 'The tool loads your PDF in your browser with pdf.js, renders each chosen page at your chosen resolution, turns every pixel gray using standard luminance weights, and rebuilds the page with pdf-lib. Nothing is sent to a server.',
      },
      {
        q: 'Will my text still be selectable after converting?',
        a: 'Pages you convert become high-quality images, so their text is not selectable any more — the same trade-off professional desktop converters make. Pages you skip (leave out of the "Pages" field) keep their original text and vector content untouched.',
      },
      {
        q: 'Which quality should I pick?',
        a: 'Standard (about 120 DPI) is fine for text documents and gives the smallest files. High (about 150 DPI) suits scans with photos. Max (about 200 DPI) is for print — bigger file, sharpest result.',
      },
      {
        q: 'Why is the file smaller?',
        a: 'Grayscale images carry one channel instead of three, and JPEG compresses gray smoothly. Color scans typically shrink by 50-80% after conversion.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All conversion happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I convert only some pages?',
        a: 'Yes. Type the pages in the "Pages" field, like "1-5, 8". Converted pages become gray images; every other page is copied over unchanged with full quality.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Go Black & White?',
    description:
      'Free, no signup, no watermark. True gray, per-page scope, smaller files. 100% browser-based.',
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
