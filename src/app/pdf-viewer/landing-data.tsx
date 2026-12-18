'use client';

/**
 * PDF Viewer — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfViewerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq. Security/problems/free-forever come from the PDF family
 * boilerplate (engine facts: pdf.js rendering + text search in browser,
 * untouched original download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists for this tool and the old page rendered none.
 * - formats / types / controls / compare: the old page had no equivalent
 *   content for these sections.
 * - finalCta: the old page had no final CTA section; boilerplate CTA added
 *   per the family pattern.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Search,
  BookOpen,
  Shield,
  FileText,
  List,
  Settings2,
  MousePointerClick,
  FileDown,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfViewerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Viewer',
  heroDescription:
    'Read any PDF in your browser with search-as-you-type across every page. Zoom, flip page by page, jump through matches. 100% browser-based — your file never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'How to view a PDF online',
      description:
        'Open a PDF, read and search it in the browser, then save an untouched copy any time.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop it in, or paste from your clipboard. The first page appears instantly. Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Read, Search, Zoom',
        description:
          'Flip pages with the arrows or thumbnails. Type in the search box to find words across every page — click a match to jump to it. Zoom in and out freely.',
        icon: Search,
      },
      {
        num: '03',
        title: 'Keep Reading Anywhere',
        description:
          'The viewer remembers nothing — close the tab and it is gone. Save a copy of the original with the Download button any time. 100% browser-based.',
        icon: BookOpen,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why use the QREndless PDF Viewer?',
      description:
        'Fast rendering, live search, and pixel-faithful pages — without uploading your file anywhere.',
    },
    items: [
      {
        icon: Zap,
        title: 'Opens Instantly',
        description:
          'Drop any PDF and start reading right away. Pages render fast in your browser — no waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Search,
        title: 'Search As You Type',
        description:
          'Type a word and matches appear across every page, live. Click any match to jump straight to that page. Matches on the page you view are highlighted.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: BookOpen,
        title: 'Faithful Reading',
        description:
          'Every page renders exactly as the author made it — fonts, images, and layout stay pixel-faithful. Zoom in and out, flip page by page, or tap a thumbnail.',
        color: 'from-teal-600 to-teal-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. All rendering and text search happens inside your browser using pdf.js. No upload, no server, no tracking.',
        color: 'from-primary to-primary',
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
      title: 'Who uses an online PDF viewer?',
      description:
        'Signing checks, study sessions, manuals, and proofreading — read any PDF without installing software.',
    },
    items: [
      {
        icon: FileText,
        title: 'Check Before You Sign',
        description:
          'Open a contract, search for "termination" or "fees", and jump through every match before you sign anything.',
      },
      {
        icon: List,
        title: 'Study & Research',
        description:
          'Read lecture notes or papers and find any topic in seconds. Search "mitosis" and land on every page that mentions it.',
      },
      {
        icon: Settings2,
        title: 'Reference Manuals',
        description:
          'Keep big manuals handy. Zoom into wiring diagrams or tables and search the part number you need.',
      },
      {
        icon: BookOpen,
        title: 'Review & Proof',
        description:
          'Flip page by page to proof a document, zoom to check details, and use search to catch repeated words.',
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
      'Opens Instantly',
      'Search As You Type',
      'Faithful Reading',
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
      title: 'PDF Viewer — Frequently Asked Questions',
      description: 'Everything you need to know about the online PDF viewer.',
    },
    items: [
      {
        q: 'Is the PDF viewer free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Read one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF viewer work?',
        a: 'The tool loads your PDF in your browser using the pdf.js engine — the same renderer Firefox uses. Each page is drawn onto a canvas at reading resolution. The search feature reads the text layer of every page and finds your word live as you type. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All rendering and text search happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'How does search work?',
        a: 'Type a word in the search box and the tool scans every page of your PDF, live. You see the match count grow as pages are scanned, a list of matches with short snippets, and highlights drawn on the page you are viewing. Click any match in the list to jump to that page, or press Enter to step through matches.',
      },
      {
        q: 'Why does search find nothing in my scanned PDF?',
        a: 'Scanned PDFs are photos of pages, not text. There is no text layer to search, so no matches can be found. The viewer still shows the pages fine — you just cannot search them. Run an OCR tool first to add a text layer, then search will work.',
      },
      {
        q: 'Can I edit my PDF in the viewer?',
        a: 'No — the viewer is made for reading, searching, and zooming. To edit, use the other QREndless PDF tools: merge, split, rotate, delete pages, add text, watermark, and more. The Download button here saves an exact copy of the original file, unchanged.',
      },
      {
        q: 'What does the zoom do?',
        a: 'Zoom changes how large the page renders on screen, from 50% to 300%. At 100% the page fits the viewer width. Zooming re-renders the page sharper at the new size, so text stays crisp when you zoom in.',
      },
      {
        q: 'What page sizes can I open?',
        a: 'Any size and any page count — the viewer reads the page dimensions from the PDF itself. Very large PDFs may take a moment per page on older phones. Thumbnails render in small batches to keep big files fast.',
      },
    ],
  },

  // ─── Final CTA (no old CTA existed — family boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to View Your PDF?',
    description: 'Free, no signup, no watermark. 100% in your browser.',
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
