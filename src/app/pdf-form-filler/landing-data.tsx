'use client';

/**
 * PDF Form Filler — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfFormFillerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf-lib AcroForm filling
 * in-browser, local blob download, optional flatten, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  List,
  Stamp,
  MousePointerClick,
  Settings2,
  FileDown,
  Briefcase,
  FileText,
  Layers,
  ClipboardCheck,
  CheckSquare,
  Globe,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfFormFillerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Form Filler',
  heroDescription:
    'Fill PDF form fields right in your browser — text boxes, checkboxes, radio groups, and dropdowns. Optional flattening locks your answers in. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps, One Minute',
      description:
        'Upload a form, fill every field from one list, and download the filled PDF — nothing is sent to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF Form',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. The tool reads the form fields right away — no account, no upload.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Fill Each Field',
        description:
          'Every field is listed with its name and current value: type into text boxes, tick checkboxes, pick radio and dropdown answers. The filled count updates live.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Fill and Download',
        description:
          'Click "Fill Form" to save your answers into the PDF. Turn on Flatten to lock the answers in. Then click Download.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Form Filler',
      description:
        'Every field listed by name, filled with pdf-lib inside your browser — no printing, no scanning, no upload.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fill in Seconds',
        description:
          'Load a PDF, see every form field listed by name, type your values, click "Fill Form". Done in seconds — no printing, no scanning, no uploading.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies of your contract.',
        color: 'from-primary to-primary',
      },
      {
        icon: List,
        title: 'Every Field, One List',
        description:
          'Text boxes, checkboxes, radio groups, and dropdowns are listed with their current values. PDFCraft-style form filling — pick a value for each field and see the count update live.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Stamp,
        title: 'Optional Flatten',
        description:
          'Turn on "Flatten after filling" to bake your answers into the page so nobody can change them later — perfect for final versions you email or file.',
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
      title: 'Who Fills PDF Forms Online?',
      description:
        'Applications, tax forms, contracts, consent slips, surveys, and intake PDFs — filled right in the browser.',
    },
    items: [
      {
        icon: Briefcase,
        title: 'Job Applications',
        description:
          'Fill application forms with your name, address, and work history without printing a single page.',
      },
      {
        icon: FileText,
        title: 'Tax & Government Forms',
        description:
          'Complete W-9s, permit forms, and official PDFs right in the browser, then flatten before you submit.',
      },
      {
        icon: Layers,
        title: 'Contracts & Agreements',
        description:
          'Fill the party names, dates, and amounts in a contract template, then send it out for signature.',
      },
      {
        icon: ClipboardCheck,
        title: 'School & Consent Forms',
        description:
          'Parents can fill permission slips and enrollment forms from a phone in one sitting.',
      },
      {
        icon: CheckSquare,
        title: 'Checklists & Surveys',
        description:
          'Tick checkboxes and pick survey answers in interactive PDFs — every click is saved into the file.',
      },
      {
        icon: Globe,
        title: 'Client Intake Forms',
        description:
          'Agencies fill client PDFs on any device — the filled copy stays local, private, and ready to email.',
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
      'Fill in Seconds',
      'Every Field, One List',
      'Optional Flatten',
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
      description: 'Everything you need to know about filling PDF forms online.',
    },
    items: [
      {
        q: 'Is the PDF form filler free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Fill one form or a hundred — same free price forever.',
      },
      {
        q: 'What kinds of form fields can it fill?',
        a: 'Text boxes, checkboxes, radio button groups, and dropdown lists (including multi-select lists). Signature fields and plain buttons are shown but must be handled in your PDF reader.',
      },
      {
        q: 'My PDF shows no fields. Why?',
        a: 'The PDF has no interactive form (no AcroForm). Fields that just look like boxes on the page image — like scanned forms — are not real fields. Use Add Text to PDF to type on top of those instead.',
      },
      {
        q: 'What does "Flatten after filling" do?',
        a: 'Flattening bakes your answers permanently into the page. After flattening, nobody can change the values in a PDF editor — the form becomes a regular page. Great for final copies; keep an unflattened original if you may need to edit later.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All form filling happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I clear the form and start again?',
        a: 'Yes. The "Clear fields" button resets every field to empty without removing the form itself. You can then fill the fields again with different values.',
      },
      {
        q: 'Does filling change the rest of the PDF?',
        a: 'No. Only the form field values are written. The page text, images, fonts, and layout stay exactly as they were. No re-render, no recompression, no quality loss.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Fill That Form?',
    description:
      'Free, no signup, no watermark. Every field, one list, optional flattening. 100% browser-based.',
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
