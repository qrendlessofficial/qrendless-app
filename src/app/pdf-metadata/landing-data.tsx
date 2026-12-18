'use client';

/**
 * PDF Metadata Editor — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfMetadataClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf-lib metadata read/write
 * in-browser, local blob download, no upload). The long-form "Complete A-to-Z
 * Guide" article and the ToolDemoImage illustration stay in the client and are
 * passed through the guide / demoImage props.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Pencil,
  Shield,
  Info,
  Globe,
  Tag,
  User,
  Calendar,
  Briefcase,
  MousePointerClick,
  Settings2,
  FileDown,
  Lock,
  WifiOff,
  Zap,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfMetadataLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Free PDF Metadata Editor',
  heroDescription:
    'Edit the title, author, subject, keywords, creator, producer, and creation date of any PDF. See page count, file size, PDF version, and encrypted status. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Edit PDF Metadata in 3 Steps',
      description:
        'Upload, edit the fields you want, and download the updated PDF — nothing is sent to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Edit the Fields',
        description:
          'The tool shows the current metadata in editable text fields. Change what you want — title, author, subject, keywords, creator, producer, or creation date.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Update and Download',
        description:
          'Click "Update Metadata". pdf-lib writes the new info inside the PDF. Then click "Download" to save the updated PDF to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Metadata Editor',
      description:
        'Seven editable fields, read-only PDF info, instant update. No signup, no watermark. 100% browser-based.',
    },
    items: [
      {
        icon: Pencil,
        title: 'Edit 7 Fields',
        description:
          'Change title, author, subject, keywords, creator, producer, and creation date. All fields editable. Empty a field to clear it from the PDF.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib reads and writes the metadata inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Info,
        title: 'See PDF Info',
        description:
          'Page count, file size, PDF version, and encrypted status are shown read-only so you know exactly what file you are working with.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Edit PDF metadata on the go.',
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
      title: 'Edit PDF Metadata for Every Job',
      description:
        'From fixing titles to clearing private info — edit PDF properties fast.',
    },
    items: [
      {
        icon: Tag,
        title: 'Fix Document Titles',
        description:
          'The title bar in your PDF viewer shows the wrong name. Edit the Title field so the right name shows up in browser tabs and reader windows.',
      },
      {
        icon: User,
        title: 'Set the Author',
        description:
          'Add or fix the author name on a report, an invoice, or a paper so the right person is credited in PDF info panels and search results.',
      },
      {
        icon: Tag,
        title: 'Add Keywords',
        description:
          'Add search keywords to a PDF so other people can find it later in their own PDF library, their cloud drive, or their search tool.',
      },
      {
        icon: Calendar,
        title: 'Fix Creation Date',
        description:
          'A scanned or exported PDF sometimes has a wrong creation date. Set the right date so it sorts the right way in your file browser.',
      },
      {
        icon: Briefcase,
        title: 'Work Documents',
        description:
          'Add subject and creator info to contracts, invoices, and slide decks so your team can see the right context in file properties.',
      },
      {
        icon: Shield,
        title: 'Clear Private Info',
        description:
          'Some PDFs leak the original author or app name. Empty those fields to make the file more private before sharing it online.',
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
      'Edit 7 Fields',
      'See PDF Info',
      'Works Anywhere',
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
      description: 'Everything you need to know about viewing and editing PDF metadata.',
    },
    items: [
      {
        q: 'Is the PDF metadata editor free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF metadata editor work?',
        a: 'The tool loads your PDF inside your browser using pdf-lib. It reads the current metadata (title, author, subject, keywords, creator, producer, creation date) and shows it in editable fields. You change the fields you want, click Update Metadata, and pdf-lib writes the new info back into the PDF. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All metadata reading and writing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'What metadata fields can I edit?',
        a: 'You can edit the title, author, subject, keywords (comma-separated), creator, producer, and creation date. The tool also shows read-only info: page count, file size, PDF version, and whether the PDF is encrypted.',
      },
      {
        q: 'What is the difference between Creator and Producer?',
        a: 'Creator is the original app that made the PDF (like "Microsoft Word" or "Adobe InDesign"). Producer is the library or engine that wrote the PDF file (like "pdf-lib" or "Adobe PDF Library"). Both are text fields that you can change to anything you like.',
      },
      {
        q: 'How do I format the keywords?',
        a: 'Type keywords as a comma-separated list, like "invoice, 2025, q1, finance". The tool splits on commas and saves each item as one keyword. Extra spaces around each item are trimmed automatically.',
      },
      {
        q: 'Can I clear metadata to make a PDF more private?',
        a: 'Yes. Delete the text in any field you want to clear, then click Update Metadata. Empty fields are saved as empty strings. To also strip Producer and Creator, our PDF Compressor tool has an Extreme mode that removes these automatically.',
      },
      {
        q: 'Can I edit metadata on a password-protected PDF?',
        a: 'No. The tool cannot open or write to password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then edit the metadata on that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Edit Your PDF Metadata?',
    description:
      'Free, no signup, no watermark. Edit title, author, subject, keywords, creator, producer, and creation date. 100% browser-based.',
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
