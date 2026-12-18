'use client';

/**
 * JPG to PDF Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in JpgToPdfClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib embedding in
 * browser, reorder + page control, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage /> node is passed through the client's
 *   demoImage prop instead (no landing-demo data block).
 * - formats / types / controls / compare: the old page had no equivalent
 *   content for these sections.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  FileImage,
  Globe,
  Images,
  FileText,
  Smartphone,
  FileDown,
  Eye,
  Boxes,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const jpgToPdfLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'JPG to PDF Converter',
  heroDescription:
    'Combine JPG, PNG, and WebP images into one PDF. Reorder pages, pick page size, set margins. 100% browser-based — your photos never leave your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Make a PDF From Images in 3 Steps',
      description:
        'Add your images, reorder them and set the page options, then create and download the PDF.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your Images',
        description:
          'Click to pick JPG, PNG, or WebP files. Drag and drop many at once. Or paste from your clipboard. Your files stay on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Reorder and Set Options',
        description:
          'Drag image cards to reorder. Remove any you do not want. Pick page size (A4, Letter, or fit), orientation, and margins.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Create and Download PDF',
        description:
          'Click "Create PDF". The file is built in your browser. Then click "Download" to save it. No watermark, no waiting.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free JPG to PDF Converter',
      description:
        'Three image types, drag-to-reorder, full page control. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Combine Many Images',
        description:
          'Add as many images as you want. Each image becomes one page in your PDF. Reorder them, remove some, then build the file. One PDF with all your pictures.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your images never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies saved anywhere.',
        color: 'from-primary to-primary',
      },
      {
        icon: FileImage,
        title: 'Three Image Types',
        description:
          'JPG, PNG, and WebP all work. Mix them in the same PDF. WebP is auto-converted so every page stays sharp and clear.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Full Page Control',
        description:
          'Pick A4, Letter, or fit-to-image page size. Choose auto, portrait, or landscape. Set margins to none, small, or big. Total control.',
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
      title: 'Make PDFs From Images for Every Job',
      description:
        'From photo albums to document scans to phone screenshots — build a clean PDF.',
    },
    items: [
      {
        icon: Images,
        title: 'Photo Albums',
        description:
          'Turn a folder of vacation photos into one PDF you can share or print. Keep your pictures in order on each page.',
      },
      {
        icon: FileText,
        title: 'Document Scans',
        description:
          'Take photos of paper documents with your phone, then combine them into one clean PDF. Easier than emailing many files.',
      },
      {
        icon: Smartphone,
        title: 'Phone to PDF',
        description:
          'Make a PDF from screenshots saved on your phone. Pick the order, choose page size, and download a single file.',
      },
      {
        icon: FileDown,
        title: 'Receipt Batches',
        description:
          'Group many receipts or invoices into one PDF for accounting. Each receipt becomes its own page, easy to flip through.',
      },
      {
        icon: Eye,
        title: 'Presentations',
        description:
          'Turn a set of charts or slides saved as images into a single PDF. Share one file instead of many attachments.',
      },
      {
        icon: Boxes,
        title: 'Art Portfolios',
        description:
          'Bundle drawings, paintings, or design drafts into one portfolio PDF. Reorder pages so the story flows the right way.',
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
      'Combine Many Images',
      '100% Private',
      'Three Image Types',
      'Full Page Control',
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
      description: 'Everything you need to know about the JPG to PDF converter.',
    },
    items: [
      {
        q: 'Is the JPG to PDF converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one image or a hundred — same free price forever.',
      },
      {
        q: 'How does the JPG to PDF converter work?',
        a: 'The tool loads your images inside your browser. It uses pdf-lib to embed each image as a page in a new PDF. You can pick page size, orientation, and margins. When you click "Create PDF", the file is built on your device. Nothing is sent to a server.',
      },
      {
        q: 'Is my image uploaded to a server?',
        a: 'No. Your images never leave your device. All work happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'What image formats can I convert to PDF?',
        a: 'You can upload JPG, PNG, and WebP files. You can mix all three in the same PDF. JPG and PNG are embedded directly. WebP is converted to PNG inside your browser first, then embedded.',
      },
      {
        q: 'Can I reorder the images before making the PDF?',
        a: 'Yes. Drag any image card up or down the list to reorder. The order of the list is the order of the pages in the PDF.',
      },
      {
        q: 'What page sizes can I pick?',
        a: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or "Fit to image" where each page is exactly the size of its image. You can also pick orientation (auto, portrait, or landscape) and margins (none, small, or big).',
      },
      {
        q: 'Will the PDF be a big file?',
        a: 'The PDF size is close to the sum of your image sizes. If your images are large (say 5 MB each), the PDF will be large too. To make smaller PDFs, resize or compress your images first using our Image Resizer tool.',
      },
      {
        q: 'Can I combine many images into one PDF?',
        a: 'Yes. You can add as many images as you want. Each image becomes one page in the PDF. Reorder them, remove the ones you do not want, then click "Create PDF". One file with all your images.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Make Your PDF?',
    description:
      'Free, no signup, no watermark. Combine JPG, PNG, and WebP images into one PDF. 100% browser-based.',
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
