'use client';

/**
 * PDF Attachments — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfAttachmentsClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the old page rendered no demo image.
 * - formats / types / controls / compare: the old page had no equivalent
 *   sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  FolderOpen,
  Shield,
  Upload,
  Trash2,
  FileText,
  FileDown,
  Layers,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfAttachmentsLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Attachments',
  heroDescription:
    'See every file embedded inside a PDF, download any attachment to your device, attach new files of any type, or strip all attachments out in one click. Attachments ride along inside the PDF — pages stay untouched. 100% browser-based — nothing is ever uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to Handled Attachments',
      description:
        'List, download, attach, or strip embedded files — without the pages ever changing.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. The tool lists every embedded file with its name and size.',
        icon: FolderOpen,
      },
      {
        num: '02',
        title: 'Download, Add or Remove',
        description:
          'Download any attachment to your device, queue new files to attach, or mark all attachments for removal.',
        icon: Upload,
      },
      {
        num: '03',
        title: 'Save and Download',
        description:
          'Click "Save PDF" — attachments are added or stripped, the pages stay untouched. Download the finished file. Nothing was ever uploaded.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Attachments Tool',
      description:
        'See what is inside, attach any file type, or strip everything out — all inside your browser.',
    },
    items: [
      {
        icon: FolderOpen,
        title: 'See What Is Inside',
        description:
          'Every file riding along inside the PDF is listed with its name and size — spreadsheets, XML, images, anything the author embedded. No blind guessing.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and its attachments never leave your device. pdf.js reads the file list and pdf-lib writes the new one, all inside your browser. No uploads. No tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: Upload,
        title: 'Attach Any File Type',
        description:
          'Queue spreadsheets, CSVs, XML data, images or ZIPs — the PDF standard allows any file to ride along, and each one gets a sensible MIME type from its extension.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Trash2,
        title: 'Strip Them All Out',
        description:
          'Sending a clean copy? One click removes every embedded file while the pages, text and layout stay exactly as they were.',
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
      title: 'Who Uses PDF Attachments?',
      description:
        'Source data, recovered files, clean copies, and handover bundles — all inside one PDF.',
    },
    items: [
      {
        icon: FileText,
        title: 'Send Source Data',
        description:
          'Attach the spreadsheet behind a report so reviewers can check the numbers without a second email.',
      },
      {
        icon: FileDown,
        title: 'Recover Lost Files',
        description:
          'Got a PDF but lost the original documents? If they were embedded, download them straight back out.',
      },
      {
        icon: Shield,
        title: 'Clean Before Sharing',
        description:
          'PDFs can carry old embedded files you forgot about. Strip them out before publishing or sending to a client.',
      },
      {
        icon: FolderOpen,
        title: 'Bundle a Handover',
        description:
          'Attach contracts, invoices and drawings to one PDF so the whole handover travels as a single file.',
      },
      {
        icon: Layers,
        title: 'Archive Machine Files',
        description:
          'Embed the CSV or XML exports next to the printed report so future audits find the raw data in place.',
      },
      {
        icon: Upload,
        title: 'Compliance Copies',
        description:
          'Attach signed forms or certificates to a master PDF so auditors see everything in one document.',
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
      'See What Is Inside',
      '100% Private',
      'Attach Any File Type',
      'Strip Them All Out',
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
      description: 'Everything you need to know about PDF attachments.',
    },
    items: [
      {
        q: 'What are PDF attachments?',
        a: 'Attachments are whole files that ride along inside a PDF — like email attachments. Spreadsheets, XML data, source documents or images can be embedded in the file, and readers like Adobe Acrobat show them in the attachments side panel. The visible pages never change.',
      },
      {
        q: 'Which file types can I attach to a PDF?',
        a: 'Any file type. The tool embeds the raw bytes with a sensible MIME type guessed from the extension — spreadsheets, CSVs, XML, images, ZIPs, whatever you need. The PDF standard does not restrict embedded file types.',
      },
      {
        q: 'Will people who receive my PDF see the attachments?',
        a: 'Yes, in readers that support attachments — Adobe Acrobat and most desktop readers show an attachments panel. Some minimal mobile viewers ignore them, but the files stay inside the PDF and any standard reader can extract them.',
      },
      {
        q: 'Does removing attachments change how the pages look?',
        a: 'No. Only the embedded file entries are deleted. Pages, text, images, links and form fields are untouched — the document looks exactly the same.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF and your attachments never leave your device. All listing, embedding and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your files saved anywhere.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Manage PDF Attachments?',
    description:
      'List, download, attach or strip embedded files. Free, no signup, no watermark. 100% browser-based.',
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
