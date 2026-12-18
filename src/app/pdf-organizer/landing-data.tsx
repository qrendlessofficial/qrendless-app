'use client';

/**
 * PDF Organizer — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfOrganizerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdfjs-dist thumbnails +
 * pdf-lib rebuild in-browser, local blob download, no upload). The long-form
 * "Complete A-to-Z Guide" article and the ToolDemoImage illustration stay in
 * the client and are passed through the guide / demoImage props.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Wand2,
  Shield,
  Eye,
  Globe,
  Layers,
  RotateCw,
  Trash2,
  Boxes,
  FileDown,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  Zap,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfOrganizerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Organizer',
  heroDescription:
    "Reorder pages by drag and drop, rotate individual pages 90°, delete pages you don't need, duplicate pages, and insert A4 blank pages. Visual thumbnails. 100% browser-based — your PDF never leaves your device.",

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Organize a PDF in 3 Steps',
      description:
        'Upload, arrange pages on the thumbnail grid, and download the rebuilt PDF — nothing is sent to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Page thumbnails appear in a grid. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Reorder, Rotate, Delete, Duplicate',
        description:
          'Drag any thumbnail to a new spot. Click rotate to turn a page 90°, X to delete, Copy to duplicate, or + to insert an A4 blank page. Page numbers update as you go.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Organize and Download',
        description:
          'Click "Organize and Download". pdf-lib rebuilds the PDF in the new order with rotations and deletions applied. The new PDF saves to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Organizer',
      description:
        'Three actions in one tool. Visual thumbnails. No signup, no watermark. 100% browser-based.',
    },
    items: [
      {
        icon: Wand2,
        title: 'All-in-One Organizer',
        description:
          'Reorder pages, rotate individual pages 90°, and delete pages you do not need. One simple visual grid. One click to download the new PDF.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdfjs-dist renders the thumbnails, pdf-lib rebuilds the new PDF. All inside your browser. No uploads.',
        color: 'from-primary to-primary',
      },
      {
        icon: Eye,
        title: 'Visual Thumbnails',
        description:
          'See every page as a thumbnail before you decide. Drag to move, click to rotate, click X to delete. What you see is what you download.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Organize PDFs on the go.',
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
      title: 'Organize PDFs for Every Job',
      description:
        'From fixing page order to dropping blank pages — organize PDFs fast.',
    },
    items: [
      {
        icon: Layers,
        title: 'Fix Page Order',
        description:
          'Some pages landed in the wrong spot — a cover page came last, a summary is in the middle. Drag to reorder in seconds.',
      },
      {
        icon: RotateCw,
        title: 'Fix Sideways Pages',
        description:
          'A scanned page came out sideways. Click rotate on just that page. No need to rotate the whole document.',
      },
      {
        icon: Trash2,
        title: 'Remove Blank Pages',
        description:
          'Scanners often add blank back-sides. Click X on each blank page to drop it from the final PDF. Smaller, cleaner file.',
      },
      {
        icon: Boxes,
        title: 'Build a Chapter',
        description:
          'Pick the pages you want for a quick chapter PDF. Delete the rest. Reorder what stays. Save the result as one new PDF.',
      },
      {
        icon: FileDown,
        title: 'Drop Cover and Back',
        description:
          'Send only the content pages. Drop the cover, the table of contents, or the appendix. Keep the parts that matter to your reader.',
      },
      {
        icon: Globe,
        title: 'Mobile Cleanup',
        description:
          'Got a PDF on your phone with extra pages? Open this tool in the browser, trim the file, save the smaller PDF. No app install.',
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
      'All-in-One Organizer',
      'Visual Thumbnails',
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
      description: 'Everything you need to know about organizing the pages of a PDF.',
    },
    items: [
      {
        q: 'Is the PDF organizer free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Organize one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF organizer work?',
        a: 'The tool loads your PDF in your browser using pdfjs-dist to render page thumbnails. You drag thumbnails to reorder, click rotate to turn a page 90° clockwise, click X to delete a page, click Copy to duplicate a page, or click + to insert an A4 blank page. When you click Organize and Download, pdf-lib rebuilds the PDF in the new order with the rotations applied, duplicates copied, blanks inserted, and deleted pages removed. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All thumbnail rendering and PDF rebuilding happens inside your browser using pdfjs-dist and pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'Can I reorder pages?',
        a: 'Yes. Each page thumbnail is a draggable card. Drag a thumbnail left or right to a new position. The page numbers update automatically. You can reorder a few pages or sort the whole document. The new order is saved in the downloaded PDF.',
      },
      {
        q: 'Can I duplicate a page or insert a blank page?',
        a: 'Yes. Hover a thumbnail and click the Copy button to duplicate that page — the copy appears right after the original and can be rotated, moved, or deleted like any other page. Click the + button to insert a fresh A4 blank page right after that card. Duplicates copy the real page content; blanks are new empty A4 pages, handy for adding notes or a separator.',
      },
      {
        q: 'Can I rotate only some pages?',
        a: 'Yes. Each thumbnail has a rotate button. Click it to turn that page 90° clockwise. Click again to turn 180°. Click three times to turn 270° (which is 90° counterclockwise). You can rotate one page or many — each page keeps its own rotation.',
      },
      {
        q: 'Can I delete pages I do not need?',
        a: 'Yes. Each thumbnail has an X button. Click it to remove that page from the new PDF. The original file on your device is not changed — you can re-upload the original any time. The download only contains the pages you kept.',
      },
      {
        q: 'What is the maximum number of pages?',
        a: 'There is no page cap — every page of your PDF is always included, in the editor and in the output. Thumbnails render lazily in batches of 50 to keep large PDFs fast; click the “Render next” button to load more previews. The practical limit is your device memory when building the final file.',
      },
      {
        q: 'Can I organize a password-protected PDF?',
        a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then organize that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Organize Your PDF?',
    description:
      'Free, no signup, no watermark. Drag to reorder, rotate, and delete pages with visual thumbnails. 100% browser-based.',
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
