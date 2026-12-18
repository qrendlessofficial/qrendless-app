'use client';

/**
 * PDF Bookmarks Editor — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfBookmarksClient.tsx:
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
  ListTree,
  Shield,
  Pencil,
  FileDown,
  FileText,
  Layers,
  Trash2,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfBookmarksLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Bookmarks Editor',
  heroDescription:
    'Read the bookmarks (outline) stored inside any PDF, then rename entries, fix page targets, reorder, nest sections or delete junk — and save a fresh table of contents that every reader shows in its sidebar. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Better Outline',
      description:
        'Upload, edit the bookmark list, and save a fresh table of contents into the file.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Existing bookmarks appear in an editable list with their target pages.',
        icon: ListTree,
      },
      {
        num: '02',
        title: 'Edit the List',
        description:
          'Rename with the pencil, fix page numbers, reorder, indent under a parent, add new bookmarks or delete entries.',
        icon: Pencil,
      },
      {
        num: '03',
        title: 'Save and Download',
        description:
          'Click "Save PDF" — a fresh standard outline is written into the file. Every reader shows it in the sidebar. Nothing was ever uploaded.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Bookmarks Editor',
      description:
        'A real outline editor — read, rename, retarget, nest, and rebuild the bookmark tree locally.',
    },
    items: [
      {
        icon: ListTree,
        title: 'See the Real Outline',
        description:
          'The editor reads the bookmark tree stored inside your PDF and shows every entry with the page it jumps to — up to two levels, exactly like the reader sidebar.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js reads the outline and pdf-lib writes the new one, all inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Pencil,
        title: 'Fix Titles and Pages',
        description:
          'Rename entries inline, correct a wrong page number, drag entries up and down, or nest sections under a chapter. Every change lands in the saved file.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: FileDown,
        title: 'Build One From Scratch',
        description:
          'PDF has no bookmarks? Add one entry per section, set page numbers, and save — your document gets a proper clickable table of contents.',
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
      title: 'Who Edits PDF Bookmarks?',
      description:
        'Scanned chapters, missing tables of contents, mis-targeted links, and junk entries — fixed by hand.',
    },
    items: [
      {
        icon: ListTree,
        title: 'Fix Scanned Chapters',
        description:
          'Scanners and converters often name bookmarks "Page 1, Page 2". Rename them to real chapter titles in minutes.',
      },
      {
        icon: FileText,
        title: 'Add a Missing TOC',
        description:
          'Turn a flat report into a navigable document: add one bookmark per section so readers can jump instead of scrolling.',
      },
      {
        icon: Pencil,
        title: 'Correct Page Targets',
        description:
          'Rebuilt a document and every bookmark now points two pages off? Fix each target by hand and save once.',
      },
      {
        icon: Layers,
        title: 'Nest Sections',
        description:
          'Indent subsections under their chapter so the sidebar shows a clean Chapters → Sections tree instead of a flat list.',
      },
      {
        icon: Trash2,
        title: 'Clean Up Junk Entries',
        description:
          'Exports sometimes carry dozens of empty or duplicated bookmarks. Delete them and keep only the useful ones.',
      },
      {
        icon: Shield,
        title: 'Board and Legal Packs',
        description:
          'A tidy outline makes long packs usable — directors and counsel jump straight to the clause they need.',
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
      'See the Real Outline',
      '100% Private',
      'Fix Titles and Pages',
      'Build One From Scratch',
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
      description: 'Everything you need to know about the PDF bookmarks editor.',
    },
    items: [
      {
        q: 'What are bookmarks in a PDF?',
        a: 'Bookmarks (also called the outline) are the clickable table of contents that PDF readers show in a sidebar. Each entry jumps straight to a page. They are stored inside the PDF file itself, so they travel with the document.',
      },
      {
        q: 'My PDF has no bookmarks — can I add them?',
        a: 'Yes. The editor starts with an empty list and an "Add bookmark" button. Add one entry per section, set its title and page number, and save — your PDF gets a proper clickable table of contents.',
      },
      {
        q: 'Can I nest bookmarks under other bookmarks?',
        a: 'Yes, one level deep. Switch an entry from "Top level" to "Indented" and it nests under the bookmark above it — the classic Chapters and Sections structure readers show as a tree.',
      },
      {
        q: 'A bookmark shows "?" as its page — what does that mean?',
        a: 'That bookmark pointed to a named destination or an external web link, which has no simple page number. Type the right page number yourself, or delete the entry. Entries left without a page jump to page 1 when saved.',
      },
      {
        q: 'Will the bookmarks show up in every PDF reader?',
        a: 'Yes. The tool writes a standard outline tree — the same structure Acrobat, Preview, Chrome, Firefox and phone readers all read. Some viewers hide the sidebar until you open it, but the bookmarks are there.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All reading and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Fix Your PDF Outline?',
    description:
      'Rename, reorder, nest or rebuild the bookmark tree. Free, no signup, no watermark. 100% browser-based.',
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
