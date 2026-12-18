'use client';

/**
 * PDF Rotator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfRotatorClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib in-browser,
 * local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a rotated .pdf download),
 *   already covered in steps/features/final CTA — a one-card grid adds nothing.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  RotateCw,
  Eye,
  FileText,
  Smartphone,
  FileDown,
  Boxes,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfRotatorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Rotator',
  heroDescription:
    'Rotate all pages or only the ones you pick by 90°, 180°, or 270°. See thumbnails first. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Rotate a PDF in 3 Steps',
      description:
        'Upload a PDF, rotate all pages or just some, and download the fixed file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails of every page. Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Rotate Pages',
        description:
          'Turn every page at once with the Rotate all buttons, or click the rotate button on individual thumbnails to turn just those pages.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Rotate and Download',
        description:
          'Click "Rotate PDF". The rotation is saved permanently in the file. Then click "Download" to save the fixed PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Rotator',
      description:
        'Three angles, per-page control, live thumbnails. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Rotation',
        description:
          'Pick an angle and click Rotate. The change is saved inside the PDF in seconds. No waiting, no page reload. Permanent fix.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: RotateCw,
        title: 'Three Angles',
        description:
          'Rotate 90° clockwise, 90° counterclockwise, or 180°. The tool adds the rotation to any existing rotation, so 90° + 90° = 180°.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Eye,
        title: 'See Thumbnails First',
        description:
          'Page thumbnails show up after upload so you know exactly which page is upside down. Rotate pages one by one, or all at once.',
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
      title: 'Rotate PDFs for Every Job',
      description:
        'From scanned pages to phone photos to slide decks — fix wrong rotations fast.',
    },
    items: [
      {
        icon: RotateCw,
        title: 'Fix Scanned Pages',
        description:
          'Some pages from a scanner come out sideways or upside down. Rotate just those pages and keep the rest untouched.',
      },
      {
        icon: FileText,
        title: 'Phone Photos',
        description:
          'Photos of documents taken in portrait often land sideways in a PDF. Rotate them so the text reads the right way.',
      },
      {
        icon: Smartphone,
        title: 'Fix Email Attachments',
        description:
          'A PDF you got by email has a page turned the wrong way. Rotate that one page and re-send it. Easy fix.',
      },
      {
        icon: Eye,
        title: 'Landscape Pages',
        description:
          'A report has a wide table on a landscape page that displays sideways in your viewer. Rotate it so it reads top to bottom.',
      },
      {
        icon: FileDown,
        title: 'Slide Decks',
        description:
          'Exported slides sometimes come out rotated wrong. Fix every slide in one click with the Rotate all buttons.',
      },
      {
        icon: Boxes,
        title: 'Form Pages',
        description:
          'A multi-page form was scanned with one page flipped. Rotate only that page. Keep every other page in place.',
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
      'Fast Rotation',
      '100% Private',
      'Three Angles',
      'See Thumbnails First',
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
      description: 'Everything you need to know about rotating PDF pages.',
    },
    items: [
      {
        q: 'Is the PDF rotator free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Rotate one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF rotator work?',
        a: 'The tool loads your PDF inside your browser using pdf-lib. You rotate pages with the buttons — all pages at once, or one thumbnail at a time. The tool adds your rotation to the current page rotation and saves the result. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All rotation happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'What rotations can I apply?',
        a: 'You can rotate by 90° clockwise (right), 90° counterclockwise (left), or 180° (upside down then back, which is the same as flipping). The tool adds your rotation to any existing rotation, so applying 90° twice gives you 180°.',
      },
      {
        q: 'Can I rotate only some pages?',
        a: 'Yes. Click the rotate button on any thumbnail to turn that page 90° clockwise — click again to turn it more. Only the pages you clicked get rotated; the rest stay as they were. Click "Rotate PDF" to save the result.',
      },
      {
        q: 'Is the rotation permanent?',
        a: 'Yes. The rotation is saved inside the PDF file itself. When you download the new PDF and open it in any PDF viewer, the pages will be rotated. The change is permanent — you do not need to re-rotate every time you open the file.',
      },
      {
        q: 'What if I rotate a page the wrong way?',
        a: 'Just upload the original PDF again and pick the correct rotation. You can also apply the opposite rotation (e.g. apply 270° to undo a 90° rotation) to fix a mistake. The tool always works on the original file you upload, so you can start over any time.',
      },
      {
        q: 'Will the rotation reduce the PDF quality?',
        a: 'No. Rotation in a PDF is a metadata change, not a re-render. The tool simply tells the PDF viewer which way to display each page. The text and images inside the PDF stay exactly as they were, with no quality loss.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Rotate Your PDF?',
    description:
      'Free, no signup, no watermark. Rotate all pages or only the ones you pick by 90°, 180°, or 270°. 100% browser-based.',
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
