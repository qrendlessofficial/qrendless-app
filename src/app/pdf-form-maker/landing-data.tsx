'use client';

/**
 * PDF Form Maker — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfFormMakerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf.js preview + pdf-lib
 * AcroForm writing in-browser, local blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  MousePointerClick,
  CheckSquare,
  Settings2,
  Shield,
  Type,
  FileDown,
  Briefcase,
  FileText,
  ClipboardList,
  Layers,
  Globe,
  Lock,
  WifiOff,
  Zap,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfFormMakerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Form Maker',
  heroDescription:
    'Prepare a form: draw text fields, checkboxes, dropdowns, and radio groups right on the page preview. Fields are saved as real fillable form fields that work in Adobe Reader. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Fillable Form',
      description:
        'Upload any PDF, draw fields on the preview, and download a fillable form — nothing is uploaded.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works — even one with no form at all. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Draw Your Fields',
        description:
          'Pick text field, checkbox, dropdown, or radio group. Drag on the page preview to place each field, rename it, and set its options in the fields list.',
        icon: Type,
      },
      {
        num: '03',
        title: 'Create Form & Download',
        description:
          'Click "Create Form & Save". The fields are written into the PDF as real fillable form fields. Download and share the form — anyone can now fill it.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Form Maker',
      description:
        'Draw real AcroForm fields on the page preview with pdf.js and pdf-lib — right in your browser.',
    },
    items: [
      {
        icon: MousePointerClick,
        title: 'Draw Fields Anywhere',
        description:
          'Pick a field type, then drag on the page preview to draw the box exactly where the field belongs. Works page by page, just like Acrobat\'s form builder.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: CheckSquare,
        title: 'Real Fillable Fields',
        description:
          'Text boxes, checkboxes, dropdowns, and radio groups are saved as real AcroForm fields — not flat drawings — so any PDF reader can fill them and save the answers.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Name and Tune Each Field',
        description:
          'Every field gets a unique auto name you can rename. Text fields can be multiline, dropdowns get one choice per line, and radio boxes join a shared group.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the fields — all inside your browser. No uploads, no tracking, no copies.',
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
      title: 'Who Makes Fillable PDF Forms?',
      description:
        'Application templates, intake and consent forms, checklists, contracts, and school paperwork — all made fillable in the browser.',
    },
    items: [
      {
        icon: Briefcase,
        title: 'Job Application Templates',
        description:
          'Turn a plain application PDF into a form candidates can type into — name, address, work history, and signature date fields.',
      },
      {
        icon: FileText,
        title: 'Intake & Consent Forms',
        description:
          'Add text boxes and tick boxes to intake sheets, consent slips, and waiver PDFs so clients can fill them on any device.',
      },
      {
        icon: ClipboardList,
        title: 'Checklists & Surveys',
        description:
          'Draw checkboxes for task lists and radio groups for multiple-choice survey questions, then share the fillable file.',
      },
      {
        icon: Layers,
        title: 'Contract Templates',
        description:
          'Prepare contracts with party name fields, date fields, and dropdowns for payment terms — reusable for every new client.',
      },
      {
        icon: Globe,
        title: 'Team Templates',
        description:
          'Build one master form, save it, and let teammates fill their own copies in Adobe Reader without printing or scanning.',
      },
      {
        icon: CheckSquare,
        title: 'School & Admin Paperwork',
        description:
          'Convert permission slips, request forms, and administrative PDFs into fillable documents parents and staff can complete online.',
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
      'Draw Fields Anywhere',
      'Real Fillable Fields',
      'Name and Tune Each Field',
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
      description: 'Everything you need to know about making fillable PDF forms.',
    },
    items: [
      {
        q: 'What is a fillable PDF form?',
        a: 'A fillable PDF form has real form fields inside it — text boxes you can type in, checkboxes you can tick, dropdowns you can pick from, and radio buttons. The fields live inside the file itself, so anyone can open the PDF in a reader, click a field, and fill it in.',
      },
      {
        q: 'Will the form work in Adobe Reader and other PDF apps?',
        a: 'Yes. The tool creates standard AcroForm fields — the same kind Adobe Acrobat creates. They work in Adobe Acrobat Reader, Preview on Mac, Chrome and Edge viewers, Foxit, and mobile PDF apps. Anyone can fill the form and save a filled copy.',
      },
      {
        q: 'Is my file uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All rendering and form creation happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'How do I place a field on the page?',
        a: 'Pick a field type in the right panel, then press and drag on the page preview to draw the box where the field should go. The field appears as a dashed overlay with its name. Rename it, tune it, or delete it in the fields list below.',
      },
      {
        q: 'How is this different from the Form Filler tool?',
        a: 'The Form Filler fills fields that already exist in a PDF. The Form Maker (this tool) creates new fields on a PDF that has none — it prepares a form. A common workflow: build the form here first, then use the Form Filler later to fill it with real answers.',
      },
      {
        q: 'Can I add dropdowns and radio buttons?',
        a: 'Yes. For a dropdown, draw the box and then type one choice per line in the fields list — the lines become the dropdown options. For a radio group, draw one small box per choice; boxes with the same group name work together, so picking one choice clears the others.',
      },
      {
        q: 'How do radio groups work?',
        a: 'A radio group is one question with several boxes. Give the group a name, then draw one box per choice on the page. Every box drawn while that group name is selected joins the group and gets a value like Choice 1, Choice 2, and so on. In the filled PDF, only one box in the group can be selected at a time.',
      },
      {
        q: 'Can I edit or remove a field after placing it?',
        a: 'Yes. Every placed field is listed in the right panel with its name, type, and page number. Click a row to highlight it on the preview, type a new name to rename it, set options for dropdowns, or press the X to delete it. "Clear page" removes every field on the page you are viewing; "Clear all" removes everything.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Prepare That Form?',
    description:
      'Free, no signup, no watermark. Draw fields on the page, download a fillable PDF. 100% browser-based.',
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
