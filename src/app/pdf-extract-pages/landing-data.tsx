'use client';

/**
 * PDF Extract Pages — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfExtractPagesClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf-lib copyPages in-browser,
 * local blob download, no upload). The long-form "Complete A-to-Z Guide"
 * article and the ToolDemoImage illustration stay in the client and are passed
 * through the guide / demoImage props.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine outputs a .pdf (or a ZIP of one-page PDFs) — covered
 *   in steps/features/final CTA; no format grid existed on the old page.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Settings2,
  Scissors,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  Globe,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfExtractPagesLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Extract pages',
  heroDescription:
    'Pick the pages you want from any PDF and get a new PDF with just those pages, in your chosen order. 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Extract Pages from a PDF in 3 Steps',
      description:
        'From upload to download in three steps — your file stays on your device the whole time.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows page thumbnails so you can see every page. Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Click Pages or Type Them',
        description:
          'Click page thumbnails to pick pages visually, or type page numbers in the box. Example: "1, 3, 5-7" gives you pages 1, 3, 5, 6, and 7. Out-of-range pages are skipped.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the New PDF',
        description:
          'Click "Extract Pages". The tool builds a new PDF with only the pages you picked. Click Download and the new PDF saves to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Pick Our PDF Page Extractor',
      description:
        'Fast, private, flexible syntax. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Extraction',
        description:
          'Type your page list, click Extract Pages, get a new PDF with only those pages in seconds. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no server copy.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Flexible Syntax',
        description:
          'Type "1, 3, 5-7" for pages 1, 3, 5, 6, 7. Commas for single pages, dashes for ranges. Whitespace is ignored.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Scissors,
        title: 'One New PDF',
        description:
          'The output is one PDF with only the pages you picked, in document order. Different from a splitter that creates many PDFs.',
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
      title: 'Pull Just the Pages You Need',
      description:
        'From sharing a section to printing a single page — extract any page from any PDF.',
    },
    items: [
      {
        icon: FileText,
        title: 'Save Only What You Need',
        description:
          'Have a 50-page PDF but only need 3 pages? Pull those 3 pages out into a small, easy-to-share PDF.',
      },
      {
        icon: Eye,
        title: 'Share a Section',
        description:
          'Send just the relevant pages of a long report or contract. Skip the parts that do not matter to the reader.',
      },
      {
        icon: Smartphone,
        title: 'Mobile Friendly',
        description:
          'Small PDFs are easier to open on phones and tablets. Extract only the pages you want to read on the go.',
      },
      {
        icon: Boxes,
        title: 'Print Selection',
        description:
          'Pick the exact pages you want to print, save them as a new PDF, and print only those. Save paper, save ink.',
      },
      {
        icon: FileDown,
        title: 'Email a Page',
        description:
          'Most email services block big attachments. Pull out a few pages and send the small new PDF instead.',
      },
      {
        icon: Globe,
        title: 'Web Upload',
        description:
          'Many websites ask for a small PDF. Extract the right pages so the upload goes through the first time.',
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
      'Fast Extraction',
      'Flexible Syntax',
      'One New PDF',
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
      description: 'Everything you need to know about extracting pages from a PDF.',
    },
    items: [
      {
        q: 'Is the PDF page extractor free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF page extractor work?',
        a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. Click page thumbnails to pick pages visually, or type a page list (like "1, 3, 5-7"). It turns your selection into page indices, copies only those pages from the source PDF into a new PDF using copyPages(), and saves the result. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All page extraction happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'How is this different from the PDF splitter?',
        a: 'The splitter takes one PDF and breaks it into many separate PDF files. This extractor takes one PDF and pulls out only the pages you pick into ONE new PDF. Use the splitter to break a big PDF into smaller files. Use the extractor to keep only the pages you need in a single file.',
      },
      {
        q: 'What page range syntax can I type?',
        a: 'Use commas to separate single pages and dashes for ranges. Example: "1, 3, 5-7" means page 1, page 3, and pages 5, 6, 7. Page numbers start at 1. Whitespace is ignored. Out-of-range pages (like page 99 in a 10-page PDF) are skipped silently.',
      },
      {
        q: 'Do the extracted pages keep their original layout?',
        a: 'Yes. The tool uses pdf-lib copyPages() which copies page objects as-is. Text, fonts, images, links, and layout all carry over to the new PDF exactly as they were in the source. No re-rendering, no quality loss.',
      },
      {
        q: 'Can I extract pages in a different order?',
        a: 'Yes. The new PDF has the pages in the order you type them. For example, "3, 1, 5" produces a PDF with page 3 first, then page 1, then page 5. This is a fast way to reorder pages too. For full reordering with drag-and-drop, use our PDF Page Reorder tool.',
      },
      {
        q: 'Can I get each extracted page as a separate PDF file?',
        a: 'Yes. In the settings panel, switch Output to "Separate files". Each selected page becomes its own one-page PDF, and all files are zipped together for one easy download. Choose "One PDF" (default) to keep all selected pages combined in a single PDF instead.',
      },
      {
        q: 'Can I extract pages from a password-protected PDF?',
        a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then extract pages from that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Extract Pages from Your PDF?',
    description:
      'Free, no signup, no watermark. Pick the pages you want, get one new PDF with only those pages. 100% browser-based.',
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
