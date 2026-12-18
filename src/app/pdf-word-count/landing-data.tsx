'use client';

/**
 * PDF Word Count — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfWordCountClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS (+ JSON-LD FAQ) → faq, final CTA → finalCta. Security points come
 * from the engine facts (pdf.js in-browser, Blob downloads, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists in /public/demo-images/ for this tool.
 * - types: the tool has no document/mode "types" to describe.
 * - compare: the tool has no before/after concept.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Hash,
  Table2,
  ScanLine,
  Shield,
  FileText,
  Copy,
  MousePointerClick,
  Settings2,
  FileDown,
  CheckCircle2,
  RotateCw,
  Lock,
  FileSpreadsheet,
  Search,
  Type,
  Rows3,
  BookOpen,
} from '@/components/shared/sprite-icons';

export const pdfWordCountLanding: ToolLandingData = {
  // ─── SEO hero (rendered as <h2> — the single page <h1> stays in PdfToolHero) ──
  heroTitle: 'PDF Word Count — Words & Characters per Page',
  heroDescription:
    'Count words and characters in any PDF, page by page and in total. Count only some pages, flag image-only pages, then copy the totals or download a TXT or CSV report. 100% browser-based — the PDF is never uploaded.',

  // ─── How it works (4 steps) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Word Counts in Four Steps',
      description:
        'From upload to TXT or CSV report in under a minute — every step happens inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Select Your PDF',
        description:
          'Click the upload area or drag a PDF in. The page count appears right away.',
        icon: MousePointerClick,
        details: [
          'Drag and drop or browse to select',
          'Paste from clipboard with Ctrl+V (Cmd+V on Mac)',
          'Page count appears right away',
        ],
      },
      {
        num: '02',
        title: 'Pick Pages (Optional)',
        description:
          'Leave "All pages" or type a range like 1-3, 5. Pages with no text are flagged.',
        icon: Settings2,
        details: [
          'All pages by default',
          'Mix ranges and single pages freely',
          'Image-only or empty pages are flagged',
        ],
      },
      {
        num: '03',
        title: 'Count and Report',
        description:
          'Click "Count Words" and pdf.js reads every page\'s text inside your browser.',
        icon: Hash,
        details: [
          'Words per page and in total',
          'Characters with and without spaces',
          'Live progress while counting',
        ],
      },
      {
        num: '04',
        title: 'Copy or Download',
        description:
          'See the totals and the per-page table, then copy them or download a TXT or CSV report.',
        icon: FileDown,
        details: [
          'One-click copy of the totals',
          'TXT report with the per-page table',
          'CSV report for spreadsheets',
        ],
      },
    ],
  },

  // ─── Feature spotlights ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Word Counter',
      description:
        'Per-page precision, custom ranges and private-by-design counting — built for writers, translators and editors.',
    },
    items: [
      {
        icon: Hash,
        title: 'Words and Characters',
        description:
          'Every page is counted separately: words, characters without spaces, and characters with spaces. A totals row rolls the whole document up.',
        details: [
          'Words per page and for the whole document',
          'Characters without spaces',
          'Characters with spaces',
          'A totals row rolls the whole document up',
        ],
        badges: ['Per page', 'Totals'],
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Table2,
        title: 'Per-Page Table',
        description:
          'A clean table shows every page with its counts. Scroll through long documents and spot thin or empty pages at a glance.',
        details: [
          'Every page listed with its counts',
          'Scrollable table for long documents',
          'Spot thin or empty pages at a glance',
          'Image-only or empty pages are flagged',
        ],
        badges: ['Table view', 'Scrollable'],
        color: 'from-primary to-primary',
      },
      {
        icon: ScanLine,
        title: 'Count Only Some Pages',
        description:
          'Type a range like 1-3, 5 to count only those pages. Great for chapters, contracts, or a single section of a big report.',
        details: [
          'Ranges and single pages can be mixed',
          'Perfect for chapters or single sections',
          'Valid pages are checked before counting',
          'Totals cover exactly the pages you picked',
        ],
        badges: ['Custom range', '1-3, 5'],
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Counting runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked. Free forever.',
        details: [
          'The PDF never leaves your device',
          'No upload, no storage, no tracking',
          'Reports are generated locally in the browser',
          'No signup, no watermark, no daily limit',
        ],
        badges: ['Browser-based', 'pdf.js'],
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Download formats (real exports of this engine) ───
  formats: {
    header: {
      badge: 'Reports & Export',
      title: 'Download Your Word Count Report',
      description:
        'Take the numbers with you — copy the totals or save the full per-page table.',
    },
    items: [
      {
        icon: FileText,
        name: 'TXT report',
        label: 'Plain text',
        description:
          'Totals plus the full per-page table in a simple text file — pdf-word-count.txt.',
      },
      {
        icon: FileSpreadsheet,
        name: 'CSV report',
        label: 'Spreadsheet',
        description:
          'Page, words and both character counts as comma-separated rows — drop it straight into Excel or Sheets.',
      },
      {
        icon: Copy,
        name: 'Copy totals',
        label: 'One click',
        description:
          'Copy the formatted totals — pages counted, words, characters — ready to paste anywhere.',
      },
    ],
  },

  // ─── Live controls ───
  controls: {
    header: {
      badge: 'Tool Controls',
      title: 'Count Exactly What You Need',
      description:
        'Pick the pages, check the numbers, and grab the report — all in one screen.',
    },
    items: [
      {
        icon: Rows3,
        title: 'Pages to Count',
        description:
          'Count the whole document or switch to a custom range — the toggle is one tap.',
      },
      {
        icon: Type,
        title: 'Page Range Input',
        description:
          'Type ranges like 1-3, 5. Valid pages are checked against the document before counting starts.',
      },
      {
        icon: Copy,
        title: 'Copy Totals',
        description:
          'One click copies pages counted, total words and both character counts to your clipboard.',
      },
      {
        icon: RotateCw,
        title: 'Count Another PDF',
        description:
          'Reset everything and count the next document — no reload needed.',
      },
    ],
  },

  // ─── Security ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your PDF Never Leaves Your Device',
      description:
        'Counting is 100% browser-based with pdf.js — no upload, no storage, no tracking.',
    },
    items: [
      {
        icon: Shield,
        title: 'Never Uploaded',
        description:
          'Counting runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked.',
      },
      {
        icon: Lock,
        title: 'Stays in This Tab',
        description:
          'Your PDF stays on your device while counting happens inside this browser tab — even confidential files are safe.',
      },
      {
        icon: FileDown,
        title: 'Local Reports',
        description:
          'TXT and CSV reports are generated as local files in your browser — no server round-trip.',
      },
      {
        icon: CheckCircle2,
        title: 'Nothing to Sign Up For',
        description:
          'No account, no watermark, no daily limit. Open the page and count — free forever.',
      },
    ],
  },

  // ─── Use cases (gradient) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Needs a PDF Word Count?',
      description:
        'From essay deadlines to translation quotes — here is where exact PDF word counts matter.',
    },
    items: [
      {
        icon: BookOpen,
        title: 'Writers and Students',
        description:
          'Check that an essay, thesis, or article hits its word target before you submit it.',
        tags: ['Essays', 'Thesis', 'Articles'],
      },
      {
        icon: Hash,
        title: 'Translation Quotes',
        description:
          'Translators price work per word. Get an exact count per page and for the whole document in seconds.',
        tags: ['Per-word pricing', 'Quotes'],
      },
      {
        icon: Search,
        title: 'Editors and Reviewers',
        description:
          'See which chapters or sections are long or short, and flag image-only pages that need an OCR pass.',
        tags: ['Chapters', 'Sections', 'OCR'],
      },
      {
        icon: ScanLine,
        title: 'Scanned Documents',
        description:
          'Pages that say "Image-only or empty" are scans without a text layer — a hint that you need OCR first.',
        tags: ['Scans', 'Text layer'],
      },
      {
        icon: FileSpreadsheet,
        title: 'Content Reports',
        description:
          'Download a TXT or CSV report for your records, a client, or a content audit spreadsheet.',
        tags: ['TXT', 'CSV', 'Audits'],
      },
      {
        icon: Lock,
        title: 'Confidential Files',
        description:
          'NDAs, contracts, medical records — files that must never leave your device are safe here.',
        tags: ['NDAs', 'Contracts', 'Medical'],
      },
    ],
  },

  // ─── Problems solved ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Counting Headaches, Solved',
      description:
        'The issues that come up again and again when counting words in PDFs — and how this tool handles each one.',
    },
    items: [
      {
        problem:
          'Scanned pages are pictures of text, so word counters report zero or skip them silently.',
        solution:
          'Image-only or empty pages are flagged in the per-page table, so you know exactly which pages need an OCR text layer before counting.',
      },
      {
        problem:
          'Big reports hide their length — you only find out a section is too long after submission.',
        solution:
          'The per-page table shows every page\'s counts, so thin or oversized chapters stand out at a glance.',
      },
      {
        problem:
          'Translators and editors need per-page numbers, not one vague total for a 200-page file.',
        solution:
          'Count a custom range like 1-3, 5 for just the chapters you are quoting, with exact per-page words and characters.',
      },
      {
        problem:
          'Online counters upload your PDF to a server — a non-starter for NDAs, contracts or medical records.',
        solution:
          'Everything runs in your browser with pdf.js. The PDF never leaves your device, and reports download straight from the tab.',
      },
    ],
  },

  // ─── Free forever ───
  freeForever: {
    badge: '100% Free',
    title: 'Free Word Counting, Forever',
    description:
      'Every feature is free: per-page counts, custom ranges, flags for empty pages, TXT and CSV reports. Nothing is held back.',
    items: [
      'No signup, no account',
      'No watermark',
      'No daily limit',
      'Unlimited PDFs, unlimited pages',
      'TXT and CSV reports included',
      'No upload — counting is browser-based',
    ],
    guaranteeTitle: 'Count one PDF or a hundred — same free price forever.',
    guaranteeText:
      'Counting runs in your browser with pdf.js, so there are no server costs to pass on to you. No trial, no paywall, no premium tier.',
    guaranteeBadges: ['No signup', 'No watermark', 'No daily limit'],
  },

  // ─── FAQ (existing page + JSON-LD questions first, engine-derived after) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Quick answers about counting words and characters in PDFs.',
    },
    items: [
      {
        q: 'Is the PDF word counter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Count one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the word counter count words?',
        a: "It reads each page's text with pdf.js inside your browser, splits the text on spaces and line breaks, and counts the pieces. It also counts characters with and without spaces. Nothing is sent to a server.",
      },
      {
        q: 'Why does a page say "Image-only or empty"?',
        a: 'That page has no extractable text. Scanned pages are pictures of text rather than real text, so there is nothing to count unless the PDF has an OCR text layer.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Counting runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
      {
        q: 'What page ranges can I type?',
        a: 'Single pages and ranges, mixed freely: 1-3, 5, 8-10. Pages outside the document are skipped, and if nothing valid remains the tool asks you to fix the range before counting.',
      },
      {
        q: 'How are characters counted?',
        a: "Characters with spaces counts everything except line breaks; characters without spaces strips all whitespace. Both come straight from the text pdf.js extracts, so they match what is actually in the PDF.",
      },
      {
        q: 'Can I count a password-protected PDF?',
        a: "No. Encrypted or damaged PDFs cannot be opened by the counter — you'll see a message asking for a different copy. Remove the password first, then count.",
      },
      {
        q: 'What counts as a word?',
        a: 'Each page\'s text is collapsed to single spaces and split — every non-empty piece is one word. Hyphenated compounds count as one word, and numbers count too.',
      },
    ],
  },

  // ─── Final CTA (gradient) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Count Your Words?',
    description:
      'Free, no signup, no watermark. Per-page table, totals, TXT and CSV reports. 100% browser-based.',
    badges: [
      { icon: Hash, text: 'Words & characters per page' },
      { icon: Table2, text: 'Per-page table + totals' },
      { icon: FileDown, text: 'TXT & CSV reports' },
      { icon: Copy, text: 'One-click copy' },
      { icon: Shield, text: 'Never uploaded' },
    ],
    tagline:
      'Counting runs in your browser with pdf.js — your PDF never leaves your device.',
  },
};
