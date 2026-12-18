'use client';

/**
 * PDF Page Numbers — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfPageNumbersClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib in-browser,
 * local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a numbered .pdf download),
 *   already covered in steps/features/final CTA — a one-card grid adds nothing.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Settings2,
  Type,
  FileDown,
  MousePointerClick,
  Layers,
  Briefcase,
  Smartphone,
  Globe,
  Hash,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfPageNumbersLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Page Numbers',
  heroDescription:
    'Add page numbers to any PDF in your browser. Pick where the number goes, the font size, and the format (1, Page 1, 1 of N, 1/N). 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Add Page Numbers in 3 Steps',
      description:
        'Upload a PDF, pick the position and format, and download the numbered file — all inside your browser.',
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
        title: 'Pick Number, Font, Size, Position',
        description:
          'Type the page to start numbering from, pick from 17 fonts, set the size 8–144 pt, then choose a position from the 3×3 grid, drag the number anywhere in the preview, or turn on Mosaic to repeat it all over the page.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Add Numbers and Download',
        description:
          'Click "Add Page Numbers". The tool draws the number on every page in seconds. Then click Download to save the numbered PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Page Numberer',
      description:
        'Six positions, four formats, any font size. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Numbering',
        description:
          'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: '9 Positions + Drag + Mosaic',
        description:
          'Tap a zone in the 3×3 grid, drag the number anywhere in the live preview, or turn on Mosaic to repeat it all over the page. A margin preset keeps it clear of the edge.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Type,
        title: 'Pick Font, Size & Format',
        description:
          '17 fonts with size 8–144 pt. Eight formats: plain number, "Page 1", "1 of N", "1/N", roman numerals (i, ii, iii), and letters (a, b, c). Number every page, skip the cover, or number only chosen pages.',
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
      title: 'Number Pages for Every Job',
      description: 'From school essays to slide decks — number any PDF fast.',
    },
    items: [
      {
        icon: Layers,
        title: 'Reports & Essays',
        description:
          'Add page numbers to a school essay or work report so a teacher or boss can cite page 3, page 7, page 12 with no guesswork.',
      },
      {
        icon: Briefcase,
        title: 'Contracts',
        description:
          'Number every page of a contract before you sign and send. Both sides can refer to the same page when something needs to be checked.',
      },
      {
        icon: Smartphone,
        title: 'Phone Scans',
        description:
          'Scans made on a phone often have no page numbers. Add them so a print-out is easy to follow and re-order if pages get mixed up.',
      },
      {
        icon: Layers,
        title: 'Long Books',
        description:
          'A 100-page book draft needs page numbers so beta readers can leave notes like "page 47, fix typo". Easy to add and re-add after edits.',
      },
      {
        icon: Globe,
        title: 'Web Print-outs',
        description:
          'A web page saved as a PDF has no page numbers. Add them before you print so the pages stay in order if dropped on the floor.',
      },
      {
        icon: Hash,
        title: 'Slide Decks',
        description:
          'A PDF slide deck for a class or talk needs page numbers so the audience can jump to a slide by number during the Q&A.',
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
      'Fast Numbering',
      '100% Private',
      '9 Positions + Drag + Mosaic',
      'Pick Font, Size & Format',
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
      description: 'Everything you need to know about adding page numbers to a PDF.',
    },
    items: [
      {
        q: 'Is the PDF page numberer free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF page numberer work?',
        a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws a small text string (the page number) at the position you pick. The font, size, and format are applied on every page. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All page numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'What positions can I pick for page numbers?',
        a: 'Yes — nine zones: tap a cell in the 3×3 position grid (Top Left to Bottom Right), or drag the number right in the live preview to place it anywhere, clicking the page to jump it there. Want all-over coverage? Turn on Mosaic and the page number repeats across the whole page in a grid. Bottom-center is the most common choice; the margin setting keeps the number away from the page edge so it never gets cut off in print.',
      },
      {
        q: 'What number formats can I use?',
        a: 'Eight formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the number of numbered pages), "1/N", lowercase roman numerals (i, ii, iii), uppercase roman numerals (I, II, III), lowercase letters (a, b, c), and uppercase letters (A, B, C). All formats use the page number that matches the page position in the numbered run.',
      },
      {
        q: 'Can I number only some pages?',
        a: 'Yes. Type the pages to number in the "Pages to number" field, like "3-8, 10". Only those pages get numbers, counted 1, 2, 3… (or i, ii, iii… for roman formats) in page order. Leave the field empty to number every page from the start page. This is handy for numbering an appendix or a section that starts mid-document.',
      },
      {
        q: 'Can I pick the font size?',
        a: 'Yes. The font size slider runs from 8 to 144 points. The default is 12 points. A bigger size is good for big pages or posters. A smaller size is good for dense documents with little white space at the edges.',
      },
      {
        q: 'Which fonts can I use for the page numbers?',
        a: '17 fonts in five groups — Sans (Helvetica, Roboto, Inter, Poppins, Montserrat), Serif (Times, Playfair Display, Merriweather), Signature (Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy), Display (Lobster, Bebas Neue, Anton, Oswald) and Mono (Courier). Every button is drawn in its own typeface so you see exactly what you get. Premium fonts are embedded into the PDF right in your browser.',
      },
      {
        q: 'Can I skip the first page (cover or title)?',
        a: 'Yes. Set the start page to 2 (or any number) to begin numbering from that page. Page 1 (the cover) stays clean with no number. Numbering always starts from 1, so the second physical page shows "1".',
      },
      {
        q: 'Will the page numbers reduce PDF quality?',
        a: 'No. Adding page numbers is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. Only a few new text objects (the numbers) are added on top. No re-render, no recompression, no quality loss.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Add Page Numbers?',
    description:
      'Free, no signup, no watermark. Six positions, four formats, any font size. 100% browser-based.',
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
