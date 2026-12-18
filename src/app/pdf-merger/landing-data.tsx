'use client';

/**
 * PDF Merger — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfMergerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf-lib copyPages in-browser,
 * local blob download, no upload). The long-form "Complete A-to-Z Guide"
 * article and the ToolDemoImage illustration stay in the client and are passed
 * through the guide / demoImage props.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Settings2,
  Globe,
  MousePointerClick,
  FileDown,
  Mail,
  Briefcase,
  BookOpen,
  ScrollText,
  FileStack,
  Layers,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfMergerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Merge PDF',
  heroDescription:
    'Combine PDFs in the order you want with just a few clicks. 100% browser-based — your files never leave your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Merge PDFs in 3 Steps',
      description:
        'Add your files in order, set page ranges if you need them, and download one combined PDF.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDFs',
        description:
          'Click to pick files, drag and drop many at once, or paste from your clipboard. Add as many PDFs as you need.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Set the Order and Pages',
        description:
          'Drag cards to reorder — each card is numbered. Optionally type pages under a card, like "1-3, 5", to include only those pages of that file.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the Merged PDF',
        description:
          'Click Merge PDFs. The combined PDF is built in your browser. Click Download and the file saves to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Merger',
      description:
        'Add your files, see page counts, instant merge. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Merging',
        description:
          'Combine 2 or 20 PDFs in seconds. No waiting, no queue. The merged PDF is ready as soon as you click.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDFs never leave your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Drag to Reorder + Page Ranges',
        description:
          'Drag any file card to a new position — the numbered badges update as you drag. Type pages like "1-3, 5" under a card to include only those pages. Add more files anytime.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Merge PDFs on the go.',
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
      title: 'Merge PDFs for Every Job',
      description:
        'From email attachments to contracts — combine PDFs the easy way.',
    },
    items: [
      {
        icon: Mail,
        title: 'Email Attachments',
        description:
          'Send one merged PDF instead of many files. Easier for the reader and less likely to be blocked by email limits.',
      },
      {
        icon: Briefcase,
        title: 'Work Reports',
        description:
          'Combine a cover page, a summary, and supporting documents into one tidy report before you send it to a client or boss.',
      },
      {
        icon: BookOpen,
        title: 'School Notes',
        description:
          'Merge class slides, reading lists, and your own notes into one big study PDF. Easy to scroll, search, and print.',
      },
      {
        icon: ScrollText,
        title: 'Contracts & Forms',
        description:
          'Join a contract, terms, and signature pages into one file so nothing gets lost or read out of order.',
      },
      {
        icon: FileStack,
        title: 'Project Bundles',
        description:
          'Combine many small PDFs from a project into one master file. Easier to share, archive, and find later.',
      },
      {
        icon: Layers,
        title: 'Magazines & Books',
        description:
          'Assemble chapters or articles into a single book PDF. Add a cover, a table of contents, and the body in order.',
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
      'Fast Merging',
      'Drag to Reorder + Page Ranges',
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
      description: 'Everything you need to know about merging PDF files.',
    },
    items: [
      {
        q: 'Is the PDF merger free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Merge two PDFs or twenty — same free price forever.',
      },
      {
        q: 'How does the PDF merger work?',
        a: 'The tool loads each PDF you add using the pdf-lib JavaScript library. It creates a new empty PDF, copies all pages from each file in the order you added them, and saves the result as one combined PDF. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDFs never leave your device. All merging happens inside your browser using pdf-lib. There is no upload, no server, no copy of your files saved anywhere. 100% private.',
      },
      {
        q: 'What order do the PDFs merge in?',
        a: 'The order shown by the numbered cards. Drag any card to a new position — the numbers update as you drag, and files merge in that exact order. You can also sort all files A-Z by filename from the settings panel.',
      },
      {
        q: 'Can I merge only some pages of a file?',
        a: 'Yes. Type the pages to include under that file card, like "1-3, 5". Leave the field empty to include every page of that file. Pages are copied in document order, and out-of-range pages are skipped. This works per file — each card has its own field.',
      },
      {
        q: 'How many PDFs can I merge at once?',
        a: 'There is no fixed limit. The limit is your device memory. Most phones and laptops can merge 20 to 50 PDFs at once. Very large or many large PDFs may take longer or use a lot of memory.',
      },
      {
        q: 'Does merging reduce PDF quality?',
        a: 'No. Merging copies the pages as-is. The text, fonts, and images in each PDF stay exactly the same in the merged file. There is no recompression or quality loss.',
      },
      {
        q: 'Can I merge password-protected PDFs?',
        a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then merge that copy here.',
      },
      {
        q: 'What is the maximum PDF size I can merge?',
        a: 'There is no hard limit set by the tool. The limit is your device memory. Most modern phones and laptops can handle PDFs up to about 100 MB each. Very large files may take longer to process.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Combine Your PDFs?',
    description:
      'Free, no signup, no watermark. Add your files, merge in seconds. 100% browser-based.',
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
