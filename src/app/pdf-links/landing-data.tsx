'use client';

/**
 * PDF Link Editor — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfLinksClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf.js preview + pdf-lib
 * link annotations in-browser, local blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  MousePointerClick,
  Shield,
  Eraser,
  Layers,
  Link2,
  FileDown,
  Globe,
  FileText,
  Search,
  Lock,
  WifiOff,
  Zap,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfLinksLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Link Editor',
  heroDescription:
    'Drag a box on any page to add a clickable link — to a web address or to another page — or scan the whole file and strip every existing link out. Live preview, exact PDF-point control. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to Clickable Pages',
      description:
        'Upload, add or remove links on a live preview, and save — nothing was ever uploaded to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears in a live preview you can flip through.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Add or Remove Links',
        description:
          'Drag a box on the page to add a link (to a web address or a page), or switch to "Remove links" and pick which pages to clean.',
        icon: Link2,
      },
      {
        num: '03',
        title: 'Save and Download',
        description:
          'Click "Save PDF" — removals are applied first, then your new links are written in. Download the finished file. Nothing was ever uploaded.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Link Editor',
      description:
        'Standard link annotations written by pdf-lib on a live pdf.js preview — right inside your browser.',
    },
    items: [
      {
        icon: MousePointerClick,
        title: 'Draw Links Anywhere',
        description:
          'Drag a rectangle right on the page preview and that box becomes a clickable link. No forms, no guesswork — you see exactly where the link lands.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the annotations inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Eraser,
        title: 'Strip Old Links Fast',
        description:
          'The scanner walks every page, counts the link annotations it finds, and lets you remove all of them at once — or only the ones on the pages you pick.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Layers,
        title: 'Two Kinds of Links',
        description:
          'Link to a website so the reader opens your URL, or link to another page so the reader jumps inside the document. Both are standard annotations every reader understands.',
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
      title: 'Who Edits Links in PDFs?',
      description:
        'Source links, menus, clickable covers, clean exports, print copies, and jump links for manuals.',
    },
    items: [
      {
        icon: Globe,
        title: 'Add a Source Link',
        description:
          'Drop a clickable citation or product page onto a report so readers can open the source without hunting for it.',
      },
      {
        icon: FileDown,
        title: 'Build a Simple Menu',
        description:
          'Turn a price list into a mini site map: each row links to the order form, the terms, or the contact page.',
      },
      {
        icon: MousePointerClick,
        title: 'Make a Cover Clickable',
        description:
          'Put a big link box over the cover artwork so the whole page works like a button in emailed PDFs.',
      },
      {
        icon: Eraser,
        title: 'Clean Up Exports',
        description:
          'Design tools often bake in dozens of dead or tracking links. Scan and strip them all in one pass before sharing.',
      },
      {
        icon: Search,
        title: 'Prepare Print Copies',
        description:
          'Links mean nothing on paper. Remove every link before sending a PDF to the print shop so nothing hints at the screen version.',
      },
      {
        icon: FileText,
        title: 'Jump Links for Manuals',
        description:
          'Add "See page 12" boxes that actually jump to page 12 — handy for manuals, specs, and board packs.',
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
      'Draw Links Anywhere',
      'Strip Old Links Fast',
      'Two Kinds of Links',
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
      description: 'Everything you need to know about adding and removing links in a PDF.',
    },
    items: [
      {
        q: 'Is the PDF link editor free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit links in one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How do I add a link to a PDF?',
        a: 'Upload your PDF, pick "Add a link", choose what the link does (open a web address or jump to a page), then drag a rectangle on the page preview where the link should sit. Click "Add link", add more if you like, then click "Save PDF" and download.',
      },
      {
        q: 'Can I remove all links from a PDF at once?',
        a: 'Yes. Switch to "Remove links" — the tool scans every page and counts the link annotations it finds. Click "Remove ALL links" to strip every one, or use the per-page buttons to remove links only on the pages you pick.',
      },
      {
        q: 'What are PDF points for the position fields?',
        a: 'PDF points are the units a PDF uses internally — 72 points equal one inch, and the origin is the bottom-left corner of the page. The drag box on the preview fills these fields for you, so you only need them when you want pixel-perfect placement.',
      },
      {
        q: 'Will the links work in every PDF reader?',
        a: 'Yes. The tool writes standard link annotations — the same kind Acrobat, Preview, browsers, and phone readers all understand. Web links open your browser; page links jump inside the document.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All scanning and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Edit Your PDF Links?',
    description:
      'Add clickable boxes or strip old links. Free, no signup, no watermark. 100% browser-based.',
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
