'use client';

/**
 * Blank PDF Maker — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BlankPdfClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS (+ JSON-LD FAQ) → faq, final CTA → finalCta. The types section
 * maps the real PAGE_SIZES options; security points come from engine facts
 * (pdf-lib in-browser, blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists in /public/demo-images/ for this tool.
 * - formats: the engine has exactly ONE output format (a .pdf download),
 *   which is already covered in steps/features/final CTA — a one-card grid
 *   would add nothing.
 * - compare: the tool has no before/after concept.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Layers,
  FileText,
  Hash,
  Shield,
  Printer,
  Stamp,
  FileDown,
  MousePointerClick,
  Settings2,
  CheckCircle2,
  Rows3,
  RectangleHorizontal,
  Type,
  BookOpen,
  Maximize2,
  Ruler,
  WifiOff,
} from '@/components/shared/sprite-icons';

export const blankPdfLanding: ToolLandingData = {
  // ─── SEO hero (rendered as <h2> — the single page <h1> stays in PdfToolHero) ──
  heroTitle: 'Blank PDF Maker — Create Empty PDF Pages',
  heroDescription:
    'Create a PDF with 1 to 10,000 empty pages. Choose A4, Letter, Legal, A5, A3, or a custom size in points, portrait or landscape, with optional bottom-center page numbers. 100% browser-based — no upload, no signup.',

  // ─── How it works (4 steps) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Blank Pages in Four Steps',
      description:
        'From an empty browser tab to a downloaded PDF in seconds — no account, no upload.',
    },
    items: [
      {
        num: '01',
        title: 'Choose How Many Pages',
        description:
          'Type a number from 1 to 10,000. The live preview shows your blank pages as you type.',
        icon: MousePointerClick,
        details: [
          'Any whole number from 1 to 10,000',
          'Live preview updates as you type',
          'First 8 pages shown, plus a +N tile',
        ],
      },
      {
        num: '02',
        title: 'Pick Size and Orientation',
        description:
          'Choose A4, Letter, Legal, A5, A3, or a custom size in points, then portrait or landscape.',
        icon: Settings2,
        details: [
          'Standard sizes at exact dimensions',
          'Custom sizes from 3 to 14400 points',
          'Portrait or landscape with one tap',
        ],
      },
      {
        num: '03',
        title: 'Add Page Numbers (Optional)',
        description:
          'Tick one box to print a small gray page number at the bottom center of every page — 1, 2, 3, all the way up.',
        icon: Hash,
        details: [
          'Centered near the bottom edge',
          'Small gray text, easy to ignore',
          'Leave it off for perfectly blank pages',
        ],
      },
      {
        num: '04',
        title: 'Create and Download',
        description:
          'Click "Create Blank PDF" and the file is built in your browser in seconds. Click Download to save it.',
        icon: FileDown,
        details: [
          'Built with pdf-lib in your browser',
          'Empty pages are tiny — 100 A4 pages are a few kilobytes',
          'Download saves blank-N-pages.pdf',
        ],
      },
    ],
  },

  // ─── Feature spotlights ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Blank PDF Maker',
      description:
        'Exact sizes, exact counts, zero clutter — blank pages that behave exactly as you asked.',
    },
    items: [
      {
        icon: Layers,
        title: '1 to 10,000 Pages',
        description:
          'Type any whole number from 1 to 10,000 and get exactly that many blank pages in one PDF. The live preview updates as you type.',
        details: [
          'Exactly the page count you type',
          'Live preview updates as you type',
          'One PDF with all the pages',
          'Built in seconds, even for thousands of pages',
        ],
        badges: ['Any count', 'One file'],
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: FileText,
        title: 'Exact Page Sizes',
        description:
          'A4, Letter, Legal, A5, A3, or your own custom size in points — 595.28 × 841.89 points for A4, and so on. What you pick is what you get.',
        details: [
          'A4 — 210 × 297 mm (595.28 × 841.89 pt)',
          'Letter — 8.5 × 11 in (612 × 792 pt)',
          'Legal — 8.5 × 14 in (612 × 1008 pt)',
          'A5 and A3, or any custom size from 3 to 14400 pt',
        ],
        badges: ['5 standards', 'Custom points'],
        color: 'from-primary to-primary',
      },
      {
        icon: Hash,
        title: 'Optional Page Numbers',
        description:
          'Tick one box to print a small gray page number at the bottom center of every page — 1, 2, 3, all the way up.',
        details: [
          'Bottom center of every page',
          'Small gray text, easy to overlook',
          'Numbering runs 1, 2, 3… to the last page',
          'Off by default — truly blank if you prefer',
        ],
        badges: ['One checkbox', 'Bottom center'],
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'The PDF is built inside your browser with pdf-lib. No upload, no signup, no watermark, no tracking. Free forever.',
        details: [
          'Built with pdf-lib inside your browser',
          'No upload, no storage, no tracking',
          'No signup, no watermark',
          'Free forever, no daily limit',
        ],
        badges: ['Browser-based', 'pdf-lib'],
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Type / mode cards — the real PAGE_SIZES options of this engine ───
  types: {
    header: {
      badge: 'Page Sizes',
      title: 'Pick the Right Page Size',
      description:
        'Five standard paper sizes at exact dimensions, plus a fully custom option in points.',
    },
    items: [
      {
        icon: Rows3,
        title: 'A4',
        description: '210 × 297 mm — the world\'s default office paper, at exact 595.28 × 841.89 points.',
        when: 'Everyday printing, essays, forms, and European office documents.',
      },
      {
        icon: RectangleHorizontal,
        title: 'Letter',
        description: '8.5 × 11 in — the US standard, at exact 612 × 792 points.',
        when: 'US office printing, school handouts, and domestic forms.',
      },
      {
        icon: Type,
        title: 'Legal',
        description: '8.5 × 14 in — three inches taller than Letter, at exact 612 × 1008 points.',
        when: 'Contracts and legal documents that need extra room for clauses.',
      },
      {
        icon: BookOpen,
        title: 'A5',
        description: '148 × 210 mm — half the area of A4, at exact 419.53 × 595.28 points.',
        when: 'Journals, pocket notebooks, and small booklets.',
      },
      {
        icon: Maximize2,
        title: 'A3',
        description: '297 × 420 mm — twice the area of A4, at exact 841.89 × 1190.55 points.',
        when: 'Posters, large sketches, and big-format drafts.',
      },
      {
        icon: Ruler,
        title: 'Custom',
        description: 'Any width and height from 3 to 14400 points on each side, in portrait or landscape.',
        when: 'Non-standard canvases, special print stock, or app-specific page sizes.',
      },
    ],
  },

  // ─── Live controls ───
  controls: {
    header: {
      badge: 'Tool Controls',
      title: 'Simple Controls, Exact Output',
      description:
        'A number, a size, an orientation, and one checkbox — that is the whole tool.',
    },
    items: [
      {
        icon: MousePointerClick,
        title: 'Page Count Input',
        description:
          'Type 1 to 10,000 — the create button stays disabled until the number is valid.',
      },
      {
        icon: Rows3,
        title: 'Size & Orientation Pills',
        description:
          'One-tap pills for A4, Letter, Legal, A5, A3, or Custom, plus portrait and landscape.',
      },
      {
        icon: CheckCircle2,
        title: 'Page Numbers Checkbox',
        description:
          'One checkbox adds small gray bottom-center numbering to every page.',
      },
      {
        icon: Layers,
        title: 'Live Preview',
        description:
          'See the first eight blank pages with exact point dimensions before you create anything.',
      },
    ],
  },

  // ─── Security ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Built in Your Browser, Not on a Server',
      description:
        'pdf-lib creates the PDF locally — nothing is uploaded, stored, or tracked.',
    },
    items: [
      {
        icon: Shield,
        title: 'Nothing Is Uploaded',
        description:
          'The PDF is built inside your browser with pdf-lib. Nothing is uploaded, nothing is stored, nothing is tracked.',
      },
      {
        icon: WifiOff,
        title: 'No Upload Step at All',
        description:
          'There is no file to send in the first place — the pages are created from nothing inside this tab.',
      },
      {
        icon: FileDown,
        title: 'Local Download Only',
        description:
          'Your PDF is handed over as a local browser download — it is not kept anywhere and vanishes when you close the tab.',
      },
      {
        icon: CheckCircle2,
        title: 'No Signup, No Watermark',
        description:
          'No account, no email, no watermark stamped on your pages. Create and download immediately.',
      },
    ],
  },

  // ─── Use cases (gradient) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Needs Blank PDF Pages?',
      description:
        'Printer tests, notebooks, canvases, and pad-to-count booklets all start right here.',
    },
    items: [
      {
        icon: Printer,
        title: 'Printer Tests',
        description:
          'Check alignment, margins, and duplex printing with a quick blank run before wasting paper on a real job.',
        tags: ['Alignment', 'Margins', 'Duplex'],
      },
      {
        icon: BookOpen,
        title: 'Notebooks and Journals',
        description:
          'Start a printable notebook or journal with exactly the number of pages you want, at the size you want.',
        tags: ['Printable', 'Any size'],
      },
      {
        icon: Layers,
        title: 'Sketching Canvases',
        description:
          'Import blank pages into drawing or note-taking apps as ready-made canvases in A4, A5, A3, or Letter.',
        tags: ['A4', 'A5', 'A3', 'Letter'],
      },
      {
        icon: Stamp,
        title: 'Signatures and Stamps',
        description:
          'Add spare pages at the end of a contract or booklet for signatures, initials, stamps, or seals.',
        tags: ['Contracts', 'Booklets'],
      },
      {
        icon: Hash,
        title: 'Fixed Page Counts',
        description:
          'Pad a booklet to the next multiple of 4 pages so it folds and binds correctly at the print shop.',
        tags: ['Booklets', 'Fold & bind'],
      },
      {
        icon: FileDown,
        title: 'Template Bases',
        description:
          'Build templates, forms, and workbooks on top of clean, exact-size empty pages.',
        tags: ['Forms', 'Workbooks'],
      },
    ],
  },

  // ─── Problems solved ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Blank-Page Headaches, Solved',
      description:
        'What this maker fixes compared to PDF editors, word processors, and shady online generators.',
    },
    items: [
      {
        problem:
          'You need exactly N spare pages in an existing document, but PDF editors make you add them one at a time.',
        solution:
          'Type the exact count — 1 to 10,000 — and get one clean PDF you can merge into any document.',
      },
      {
        problem:
          'Word processors export "blank" pages with hidden margins, headers, or default styling baked in.',
        solution:
          'Pages come out truly empty at exact PDF point dimensions — 595.28 × 841.89 pt for A4 — with nothing else on them.',
      },
      {
        problem:
          'A booklet must hit a multiple of 4 pages to fold and bind correctly, and you are two pages short.',
        solution:
          'Pad the file with precisely the number of blank pages you need before it goes to the print shop.',
      },
      {
        problem:
          'Online generators want your email, stamp watermarks, or push your file through a server upload.',
        solution:
          'This maker is browser-based with pdf-lib — no signup, no watermark, no upload, free forever.',
      },
    ],
  },

  // ─── Free forever ───
  freeForever: {
    badge: '100% Free',
    title: 'Blank Pages, Free Forever',
    description:
      'Every option is free: all five paper sizes, custom sizes, landscape, page numbers, and up to 10,000 pages per file.',
    items: [
      'No signup, no account',
      'No watermark',
      'No limit on how many files you make',
      'All page sizes unlocked, including custom',
      'Up to 10,000 pages per PDF',
      'No upload — built in your browser',
    ],
    guaranteeTitle: 'Make one blank PDF or a thousand — same free price forever.',
    guaranteeText:
      'pdf-lib builds each file inside your browser, so there are no server costs to pass on to you. No trial, no paywall, no premium tier.',
    guaranteeBadges: ['No signup', 'No watermark', 'No file limit'],
  },

  // ─── FAQ (existing page + JSON-LD questions first, engine-derived after) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Quick answers about creating empty PDF pages.',
    },
    items: [
      {
        q: 'Is the blank PDF maker free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no limit on how many files you make.',
      },
      {
        q: 'What can I use blank PDF pages for?',
        a: 'Printer tests, notebooks and journals, sketching canvases you import into drawing apps, spare pages for signatures or stamps, or padding a document to a fixed page count.',
      },
      {
        q: 'How many pages can I create at once?',
        a: 'Up to 10,000 blank pages in a single PDF. The file is built in seconds because empty pages are tiny — 100 A4 pages are only a few kilobytes.',
      },
      {
        q: 'Is anything uploaded to a server?',
        a: 'No. The PDF is built inside your browser with pdf-lib. Nothing is uploaded, nothing is stored, nothing is tracked.',
      },
      {
        q: 'What page sizes can I choose?',
        a: 'A4, Letter, Legal, A5, and A3 at exact standard dimensions, plus a Custom option that accepts any width and height from 3 to 14400 points per side — in portrait or landscape.',
      },
      {
        q: 'Can I add page numbers to the blank pages?',
        a: 'Yes. Tick "Number the pages" and every page gets a small gray number, centered near the bottom edge — 1, 2, 3, all the way to the last page. Leave the box unticked for perfectly blank pages.',
      },
      {
        q: 'What is the downloaded file called?',
        a: 'blank-N-pages.pdf, where N is the page count you typed — for example blank-200-pages.pdf. It is a standard PDF that opens in any PDF reader.',
      },
      {
        q: 'Why is the file so small?',
        a: 'Empty pages contain almost no data. Even 100 blank A4 pages are only a few kilobytes, which is also why a 10,000-page file is built in seconds.',
      },
    ],
  },

  // ─── Final CTA (gradient) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Make Blank Pages?',
    description:
      'Free, no signup, no watermark. Up to 10,000 pages, exact sizes, optional page numbers. 100% browser-based.',
    badges: [
      { icon: Layers, text: '1 to 10,000 pages' },
      { icon: FileText, text: 'A4 · Letter · Legal · A5 · A3 · Custom' },
      { icon: Hash, text: 'Optional page numbers' },
      { icon: CheckCircle2, text: 'Live preview' },
      { icon: Shield, text: 'Nothing uploaded' },
    ],
    tagline:
      'Built with pdf-lib in your browser — your blank pages never leave your device.',
  },
};
