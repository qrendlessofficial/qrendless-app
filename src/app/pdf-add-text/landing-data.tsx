'use client';

/**
 * Add Text to PDF — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfAddTextClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. The long-form "Complete A-to-Z Guide"
 * section stays as JSX in the client and is passed via the guide prop; the
 * ToolDemoImage node is passed via the demoImage prop. Security/problems/
 * free-forever come from the family boilerplate (engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - formats / types / controls / compare: the old page had no equivalent
 *   sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Settings2,
  MousePointerClick,
  Upload,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  Move,
  Globe,
  CheckCircle2,
  Lock,
  WifiOff,
} from '@/components/shared/sprite-icons';

export const pdfAddTextLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Add Text to PDF',
  heroDescription:
    'Add text on any page at any position. Pick font size, color, opacity, and rotation. Click on the preview to place it, or type exact X and Y. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Add Text to a PDF in 3 Steps',
      description:
        'Upload, type, place, download — the whole flow runs inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows a live preview of the first page. Your file stays on your device.',
        icon: Upload,
      },
      {
        num: '02',
        title: 'Type Text and Pick Options',
        description:
          'Type your text, pick a font size (8-72pt), color, opacity, and rotation, and the page to add it on. Type X and Y or click on the preview to place it.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Add Text and Download',
        description:
          'Click "Add Text". pdf-lib draws your text on the page with your exact settings. Click Download and the new PDF saves to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Pick Our Add Text to PDF Tool',
      description:
        'Full control, real privacy, click-to-place preview. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Text Add',
        description:
          'Type your text, pick size and color, click on the preview where you want the text. Get the new PDF in seconds. No waiting, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Full Control',
        description:
          'Set the text, font size (8-72pt), color, opacity, rotation, and exact X and Y position. Place text precisely on any page.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: MousePointerClick,
        title: 'Click to Place',
        description:
          'See a live preview of the page. Click anywhere on it to place the text right there. Or type exact X and Y coordinates in points.',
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
      title: 'Add Text to Any PDF Page',
      description:
        'From small notes to brand labels — place text precisely on any page.',
    },
    items: [
      {
        icon: FileText,
        title: 'Add Notes',
        description:
          'Add a small note to a PDF page — a comment, a reminder, or a quick fix — without changing the original text.',
      },
      {
        icon: Eye,
        title: 'Label Pages',
        description:
          'Add a "Page 1 of 10" label, a "DRAFT" stamp, or a section name on any page. Place it in any corner or center.',
      },
      {
        icon: Smartphone,
        title: 'Add a Date',
        description:
          'Stamp the date a document was signed or approved. The text stays on the page forever, in any color and size.',
      },
      {
        icon: Boxes,
        title: 'Add a Signature',
        description:
          'Type your name in a script-like color and size to fake a signature. Or add a tagline like "Approved by Jane Doe".',
      },
      {
        icon: Move,
        title: 'Position Precisely',
        description:
          'Need the text at exactly X=72, Y=36? Type those numbers in. Perfect for forms, watermarks, or precise placement.',
      },
      {
        icon: Globe,
        title: 'Add a Brand',
        description:
          'Add your website name or company name to the bottom corner of every page. Free branding for slide decks and ebooks.',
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
      'Fast Text Add',
      '100% Private',
      'Full Control',
      'Click to Place',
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
      description: 'Everything you need to know about adding text to PDFs.',
    },
    items: [
      {
        q: 'Is the add text to PDF tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add text to one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the add text to PDF tool work?',
        a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You type your text, pick a font size, color, opacity, and rotation, then choose a page. The tool calls page.drawText() with your settings on the page you pick, then saves the result. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All text drawing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'How do I position the text on the page?',
        a: 'Two ways. Type X and Y in the inputs (in points from the bottom-left corner — 1 point is 1/72 inch), or click on the live preview image to place the text exactly where you want it. The X and Y inputs update when you click.',
      },
      {
        q: 'How is this different from the watermark tool?',
        a: 'The watermark tool stamps one piece of text on every page in a preset position with a big centered look. This tool lets you place text precisely on one page (or every page) at exact X and Y coordinates, with full control over font size, color, opacity, and rotation. Use the watermark tool for "DRAFT" or "CONFIDENTIAL" stamps. Use this tool for notes, labels, dates, signatures, or precise text placement.',
      },
      {
        q: 'What font does the tool use?',
        a: 'You can pick from a set of built-in fonts (clean sans-serif and classic serif options) plus premium display fonts that ship with the site. Characters that a standard PDF font cannot draw are removed automatically before the text is written, and the tool tells you when that happened.',
      },
      {
        q: 'Can I add text on more than one page?',
        a: 'Yes. Pick "All Pages" to add the same text on every page at the same X and Y position, or "Specific Page" to add it on only one page. You can run the tool multiple times on the result if you want different text on different pages.',
      },
      {
        q: 'Can I add text to a password-protected PDF?',
        a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add text to that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Add Text to Your PDF?',
    description:
      'Free, no signup, no watermark. Type your text, set size and color, click on the preview to place it, and download. 100% browser-based.',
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
