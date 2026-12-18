'use client';

/**
 * PDF Sanitizer — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfSanitizeClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib in-browser,
 * local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the old page renders no demo image and /public/demo-images/ has
 *   none for this tool.
 * - formats: the engine has exactly ONE output format (a sanitized .pdf
 *   download), already covered in steps/features/final CTA.
 * - types / controls / compare: the old page had no equivalent content.
 * - guide: the old page had no long-form A-to-Z guide section.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Search,
  Eraser,
  EyeOff,
  Shield,
  FileText,
  Lock,
  Braces,
  MousePointerClick,
  Settings2,
  FileDown,
  WifiOff,
  CheckCircle2,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfSanitizeLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Sanitizer — Remove Hidden Information',
  heroDescription:
    'See exactly what hidden data your PDF carries — metadata, comments, attachments, scripts, actions, thumbnails — then remove the kinds you approve. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Sanitizing in Three Steps',
      description:
        'Upload a PDF, approve what to strip, and download the cleaned file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Select Your PDF',
        description:
          'Click the upload area or drag a PDF in. The inspection summary appears right away.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Approve Removals',
        description:
          'Review the findings and untick anything you want to keep. Checked items are removed.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Sanitize and Save',
        description:
          'Click "Sanitize PDF". The cleaned file downloads instantly with a removal report.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Sanitizer',
      description:
        'Inspect first, remove only what you approve, and keep the visible document untouched.',
    },
    items: [
      {
        icon: Search,
        title: 'Inspect First',
        description:
          'The tool scans your PDF and reports exactly what hidden data it finds — metadata, annotations, attachments, scripts, actions, and thumbnails — before anything is removed.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Eraser,
        title: 'You Approve Each Kind',
        description:
          'Every finding has its own checkbox. Keep what you need, remove what you do not. Nothing is deleted without your choice.',
        color: 'from-primary to-primary',
      },
      {
        icon: EyeOff,
        title: 'Metadata Blanked',
        description:
          'Author, title, subject, keywords, producer, and creator fields are cleared so the file no longer reveals who made it.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Inspection and cleaning run inside your browser with pdf-lib. Your PDF is never uploaded, stored, or tracked.',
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
      title: 'Who Needs PDF Sanitizing?',
      description:
        'From client emails to public records — strip hidden data before a file leaves your hands.',
    },
    items: [
      {
        icon: FileText,
        title: 'Share Safely',
        description:
          'Strip author names, comments, and hidden scripts before emailing a document to a client.',
      },
      {
        icon: Lock,
        title: 'Publish Clean Copies',
        description:
          'Post clean public versions of internal reports with no revision history or hidden data.',
      },
      {
        icon: Braces,
        title: 'Remove Scripts',
        description:
          'Delete embedded JavaScript and automatic actions from PDFs you received from outside.',
      },
      {
        icon: EyeOff,
        title: 'Privacy Compliance',
        description:
          'Reduce metadata leakage for GDPR-conscious workflows and public records requests.',
      },
      {
        icon: Eraser,
        title: 'Drop Attachments',
        description:
          'Remove embedded files that travel inside a PDF without your knowledge.',
      },
      {
        icon: Shield,
        title: 'Legal Deliveries',
        description:
          'Send sanitized filings and evidence copies with confidence.',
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
      'Inspect First',
      'You Approve Each Kind',
      'Metadata Blanked',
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
      description: 'Everything you need to know about removing hidden information from a PDF.',
    },
    items: [
      {
        q: 'Is the PDF sanitizer free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Clean one PDF or a hundred — same free price forever.',
      },
      {
        q: 'What hidden information does it find?',
        a: 'Document metadata (author, title, subject, keywords, producer, creator), annotations such as comments and highlights, embedded files, document-level JavaScript, automatic document and page actions, and page thumbnails.',
      },
      {
        q: 'Is redaction the same as sanitizing?',
        a: 'No. Sanitizing removes hidden data. To permanently hide visible text or images, use the PDF Redact tool — it covers and removes content pixel-deep.',
      },
      {
        q: 'Will sanitizing break my PDF?',
        a: 'No. Every removal is done with safe, targeted pdf-lib operations and wrapped in protective error handling. The rest of the document — text, images, pages, and fonts — is untouched.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Inspection and cleaning run in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Clean Your PDF?',
    description:
      'Free, no signup, no watermark. Inspect first, approve what to remove. 100% browser-based.',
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
