'use client';

/**
 * PDF Header & Footer — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfHeaderFooterClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS (+ JSON-LD FAQ) → faq, final CTA → finalCta. Security points come
 * from the engine facts (pdf-lib in-browser, Blob downloads, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists in /public/demo-images/ for this tool.
 * - compare: the tool has no before/after concept.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  MousePointerClick,
  Type,
  Settings2,
  FileDown,
  Zap,
  Stamp,
  Shield,
  Hash,
  Layers,
  Globe,
  Smartphone,
  Briefcase,
  CheckCircle2,
  Lock,
  FileText,
  FileArchive,
  AlignLeft,
  Palette,
  Ruler,
  Eye,
} from '@/components/shared/sprite-icons';

export const pdfHeaderFooterLanding: ToolLandingData = {
  // ─── SEO hero (rendered as <h2> — the single page <h1> stays in PdfToolHero) ──
  heroTitle: 'PDF Header & Footer — Stamp Text on Every Page',
  heroDescription:
    'Add header and footer text to every PDF page — six slots (header and footer, left / center / right) with live tokens {n}, {total}, {date}. Bates numbering for many PDFs included. 100% browser-based with pdf-lib — no signup, no watermark.',

  // ─── How it works (4 steps) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Stamped in Four Steps',
      description:
        'From upload to a stamped PDF in seconds — every step happens inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.',
        icon: MousePointerClick,
        details: [
          'Click, drag and drop, or paste with Ctrl+V',
          'Any PDF works — scanned or text-based',
          'Your file never leaves your device',
        ],
      },
      {
        num: '02',
        title: 'Type the Header & Footer Text',
        description:
          'Fill any of the six slots — header left / center / right, footer left / center / right. Use tokens {n}, {total}, {date} for live page numbers and dates.',
        icon: Type,
        details: [
          'Six slots: header and footer, left / center / right',
          'Tokens: {n} page number, {total} page count, {date} today',
          'Pick the date format and where {n} starts counting',
        ],
      },
      {
        num: '03',
        title: 'Style the Stamp',
        description:
          'Pick the font, size, and color, choose a margin preset or set custom per-side margins, and check the live page-1 preview.',
        icon: Settings2,
        details: [
          '17 fonts in five groups — Sans, Serif, Signature, Display, Mono',
          'Size 6-48 pt, custom color, optional underline',
          'Margin presets or custom per-side margins in points',
          'Apply to all pages, odd, even, or a page range',
        ],
      },
      {
        num: '04',
        title: 'Stamp and Download',
        description:
          'Click "Add Header & Footer". Every page gets the text in your chosen slots. Then click Download to save the PDF.',
        icon: FileDown,
        details: [
          'Text is written into the PDF itself — it prints and forwards',
          'One click stamps every page in your scope',
          'Download the stamped PDF instantly',
        ],
      },
    ],
  },

  // ─── Feature spotlights ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Header & Footer Tool',
      description:
        'Six text slots with live tokens, legal-style Bates numbering, and private-by-design stamping — built for reports, filings and handouts.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Stamping',
        description:
          'Click "Add Header & Footer" and the tool writes the text on every page in seconds. No waiting, no reload, no queue. The text is saved inside the PDF.',
        details: [
          'One click stamps every page in your scope',
          'No waiting, no reload, no queue',
          'The text is saved inside the PDF itself',
          'Original pages stay exactly as they were',
        ],
        badges: ['One click', 'Every page'],
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Type,
        title: '6 Text Slots + Tokens',
        description:
          'Type your own text in any of the six slots (header and footer, left / center / right) and drop in tokens like {n}, {total}, and {date}. PDFCraft-style header and footer, in your browser.',
        details: [
          'Header and footer, each with left / center / right',
          'Tokens {n}, {total}, {date} expand per page',
          'Choose the {date} format and start number',
          'Optional underline on the stamped text',
        ],
        badges: ['6 slots', 'Live tokens'],
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Stamp,
        title: 'Bates Numbering Too',
        description:
          'Load many PDFs and stamp a continuous Bates number across all of them — prefix, suffix, start number, and zero-padded width, exactly like legal stamping tools.',
        details: [
          'Continuous sequence across many PDFs, in order',
          'Prefix, suffix, start number, zero-padded width',
          'Place the number anywhere with a 9-zone grid',
          'One stamped PDF per input, downloaded as a ZIP',
        ],
        badges: ['Legal style', 'Many PDFs'],
        color: 'from-teal-600 to-teal-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.',
        details: [
          'Stamping runs in your browser with pdf-lib',
          'No uploads, no tracking, no server copies',
          'Even confidential files stay on your device',
          'Free forever — no account needed',
        ],
        badges: ['Browser-based', 'pdf-lib'],
        color: 'from-primary to-primary',
      },
    ],
  },

  // ─── Download formats (real exports of this engine) ───
  formats: {
    header: {
      badge: 'Output & Download',
      title: 'What You Get Out',
      description:
        'A stamped PDF for single files, or a ZIP archive when the Bates sequence runs across many PDFs.',
    },
    items: [
      {
        icon: FileText,
        name: 'Stamped PDF',
        label: 'Single file',
        description:
          'Your original PDF with the header and footer text written on every page — downloaded straight from the tab.',
      },
      {
        icon: FileArchive,
        name: 'ZIP archive',
        label: 'Bates mode',
        description:
          'Stamping Bates numbers across many PDFs? You get one stamped PDF per input, downloaded together as a single ZIP.',
      },
    ],
  },

  // ─── Type / mode cards (real mode tabs of this engine) ───
  types: {
    header: {
      badge: 'Two Modes',
      title: 'Header & Footer or Bates Numbering',
      description:
        'One tool, two stamping modes — switch tabs depending on what the document needs.',
    },
    items: [
      {
        icon: Type,
        title: 'Header & Footer',
        description:
          'Stamp any text in six slots on one PDF: company name, page numbers with {n} and {total}, dates, or a confidentiality note.',
        when: 'Use for reports, handouts, invoices and drafts that need branded or dated headers and footers.',
      },
      {
        icon: Stamp,
        title: 'Bates Numbering',
        description:
          'Stamp a unique, zero-padded number on every page with prefix, suffix, start number and width — running continuously across many loaded PDFs.',
        when: 'Use for legal bundles, medical records and government filings where every page must be citable.',
      },
    ],
  },

  // ─── Live controls ───
  controls: {
    header: {
      badge: 'Tool Controls',
      title: 'Place the Text Exactly Where You Want It',
      description:
        'Six slots, live tokens, full typography control and a preview — all before you stamp.',
    },
    items: [
      {
        icon: AlignLeft,
        title: 'Six Text Slots',
        description:
          'Header left / center / right and footer left / center / right — fill any combination, or all six at once.',
      },
      {
        icon: Hash,
        title: 'Live Tokens',
        description:
          '{n} becomes the page number, {total} the page count, {date} today\'s date — with a format picker and start number.',
      },
      {
        icon: Palette,
        title: 'Typography',
        description:
          '17 fonts across Sans, Serif, Signature, Display and Mono, sizes 6-48 pt, custom color and an underline toggle.',
      },
      {
        icon: Ruler,
        title: 'Margins & Shrink',
        description:
          'Margin presets (Small / Medium / Large) or custom per-side point values — plus a shrink option that scales content clear of the text.',
      },
      {
        icon: Layers,
        title: 'Apply-to Scope',
        description:
          'Stamp all pages, odd pages, even pages, or a custom range like 1-5 — the choice is yours.',
      },
      {
        icon: Eye,
        title: 'Live Preview',
        description:
          'A live page-1 preview shows the font, size, color and placement before you commit anything.',
      },
    ],
  },

  // ─── Security ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your PDF Never Leaves Your Device',
      description:
        'Stamping is 100% browser-based with pdf-lib and JSZip — no upload, no storage, no tracking.',
    },
    items: [
      {
        icon: Shield,
        title: 'Never Uploaded',
        description:
          'Your PDF never leaves your device. All stamping happens inside your browser using pdf-lib.',
      },
      {
        icon: Lock,
        title: 'No Server, No Copies',
        description:
          'There is no upload, no server, and no copy of your file saved anywhere. Close the tab and nothing remains.',
      },
      {
        icon: FileDown,
        title: 'Local Downloads',
        description:
          'Stamped PDFs and ZIP archives are generated as local Blob files in your browser — no round-trip.',
      },
      {
        icon: CheckCircle2,
        title: 'Nothing to Sign Up For',
        description:
          'No account, no watermark, no daily limit. Open the page and stamp — free forever.',
      },
    ],
  },

  // ─── Use cases (gradient) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Who Stamps Headers, Footers & Bates Numbers?',
      description:
        'From court bundles to conference handouts — here is where per-page text stamping earns its keep.',
    },
    items: [
      {
        icon: Briefcase,
        title: 'Legal & Court Filings',
        description:
          'Bates stamp every page of a case bundle with a prefix like "CASE-000123" so lawyers and clerks can cite any page exactly.',
        tags: ['Bates', 'Case bundles', 'Citations'],
      },
      {
        icon: Layers,
        title: 'Business Reports',
        description:
          'Put the company name in the header and "Page {n} of {total}" in the footer so every printed page stays branded and easy to reference.',
        tags: ['Branding', 'Page numbers'],
      },
      {
        icon: Smartphone,
        title: 'Scanned Documents',
        description:
          'Phone scans have no headers or footers. Add the date and a page number so a printed copy stays organized after it leaves the scanner.',
        tags: ['Scans', 'Dates'],
      },
      {
        icon: Globe,
        title: 'Handouts & Slides',
        description:
          'Stamp the event name in the header and the date in the footer so a lost handout always finds its way back to the right talk.',
        tags: ['Events', 'Handouts'],
      },
      {
        icon: Hash,
        title: 'Invoices & Receipts',
        description:
          'Add the invoice number and total page count to every page so customers cannot miss the details that matter.',
        tags: ['Invoices', 'Receipts'],
      },
      {
        icon: FileDown,
        title: 'Confidential Drafts',
        description:
          'Stamp "CONFIDENTIAL — {date}" across the footer of every page before the draft goes out for review.',
        tags: ['Confidential', 'Drafts'],
      },
    ],
  },

  // ─── Problems solved ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Stamping Headaches, Solved',
      description:
        'The issues that come up again and again when adding headers, footers and Bates numbers — and how this tool handles each one.',
    },
    items: [
      {
        problem:
          'Scans and exported slides have no page numbers, so printed piles become unsortable in seconds.',
        solution:
          'Stamp "{n} / {total}" and the date on every page in one click — every printed copy stays ordered and traceable.',
      },
      {
        problem:
          'Documents that already have a footer end up with overlapping, unreadable text at the page edge.',
        solution:
          'Pick a free slot or a bigger margin (Small 8 pt, Medium 28 pt, Large 56 pt, or custom per-side values), and optionally shrink the page content into the free band.',
      },
      {
        problem:
          'Law firms and archives must cite pages exactly — "page 3" is useless when page numbering restarts per exhibit.',
        solution:
          'Bates numbering stamps a unique, zero-padded number (ABC-000001, ABC-000002…) with your prefix, suffix and start value.',
      },
      {
        problem:
          'A case bundle spans a dozen PDFs, and every Bates tool you find handles only one file at a time.',
        solution:
          'Load many PDFs in the Bates tab — the sequence runs continuously across all files in order, and you download the results as one ZIP.',
      },
      {
        problem:
          'Online stampers upload your PDF to a server — a non-starter for court filings and medical records.',
        solution:
          'Everything runs in your browser with pdf-lib. The PDF never leaves your device, and the result downloads straight from the tab.',
      },
      {
        problem:
          'Desktop editors make you type the header on page one and manually propagate it — or pay for a template feature.',
        solution:
          'Type the six slots once, check the live page-1 preview, and stamp the whole document — free, with no signup.',
      },
    ],
  },

  // ─── Free forever ───
  freeForever: {
    badge: '100% Free',
    title: 'Free Stamping, Forever',
    description:
      'Every feature is free: all six slots, live tokens, 17 fonts, Bates numbering, ZIP output. Nothing is held back.',
    items: [
      'No signup, no account',
      'No watermark',
      'No daily limit',
      'Unlimited PDFs, unlimited pages',
      'Bates numbering and ZIP output included',
      'No upload — stamping is browser-based',
    ],
    guaranteeTitle: 'Stamp one PDF or a hundred — same free price forever.',
    guaranteeText:
      'Stamping runs in your browser with pdf-lib and JSZip, so there are no server costs to pass on to you. No trial, no paywall, no premium tier.',
    guaranteeBadges: ['No signup', 'No watermark', 'No daily limit'],
  },

  // ─── FAQ (existing page + JSON-LD questions first, engine-derived after) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Quick answers about stamping headers, footers and Bates numbers.',
    },
    items: [
      {
        q: 'Is the PDF header & footer tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the header & footer tool work?',
        a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws your text at the slots you filled — header left, center, right and footer left, center, right. Nothing is sent to a server.',
      },
      {
        q: 'What tokens can I use in the text?',
        a: 'Three tokens: {n} becomes the current page number, {total} becomes the total page count, and {date} becomes today\'s date (like 12 Nov 2026). For example "Page {n} of {total}" prints "Page 3 of 24" on page 3.',
      },
      {
        q: 'What is Bates numbering?',
        a: 'Bates numbering stamps a unique, zero-padded number on every page — like ABC-000001, ABC-000002 — used by law firms, hospitals, and government offices to cite pages exactly. Open the "Bates Numbering" tab, set the prefix, suffix, start number, and width, and load as many PDFs as you want: the number runs continuously across all files in order.',
      },
      {
        q: 'Can I stamp several PDFs at once?',
        a: 'Yes. The Bates Numbering tab accepts many PDFs. The sequence continues across files in the order shown, and you get one stamped PDF per input, downloaded together as a single ZIP archive.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All stamping happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Which fonts can I use?',
        a: '17 fonts in five groups — Sans, Serif, Signature, Display, and Mono — the same font picker as Page Numbers and Add Text. Premium fonts are embedded into the PDF right in your browser.',
      },
      {
        q: 'Will the header and footer cover my content?',
        a: 'The margin setting keeps the text clear of the page edge (Small = 8 pt, Medium = 28 pt, Large = 56 pt). If your PDF already has a footer, pick a different slot or a bigger margin so the two do not overlap. Check the live preview before you stamp.',
      },
      {
        q: 'Does stamping reduce PDF quality?',
        a: 'No. Adding a header or footer is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. No re-render, no recompression, no quality loss.',
      },
    ],
  },

  // ─── Final CTA (gradient) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Stamp Your PDF?',
    description:
      'Free, no signup, no watermark. Six slots, live tokens, Bates numbering. 100% browser-based.',
    badges: [
      { icon: Type, text: '6 text slots' },
      { icon: Hash, text: 'Live {n} {total} {date} tokens' },
      { icon: Stamp, text: 'Bates numbering included' },
      { icon: FileArchive, text: 'ZIP for many PDFs' },
      { icon: Palette, text: '17 fonts, custom color' },
      { icon: Shield, text: 'Never uploaded' },
    ],
    tagline:
      'Stamping runs in your browser with pdf-lib — your PDF never leaves your device.',
  },
};
