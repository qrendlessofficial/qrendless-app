'use client';

/**
 * PDF Compressor — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfCompressorClient.tsx:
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
  Globe,
  Mail,
  HardDrive,
  Briefcase,
  Layers,
  MousePointerClick,
  FileDown,
  CheckCircle2,
  Lock,
  WifiOff,
} from '@/components/shared/sprite-icons';

export const pdfCompressorLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Compressor',
  heroDescription:
    'Reduce PDF size in your browser. Pick a level, see the new size, download. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Compress a PDF in 3 Steps',
      description:
        'Upload, pick a compression level, and download the smaller file — all inside your browser.',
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
        title: 'Pick a Compression Level',
        description:
          'Choose Extreme for the smallest file, Recommended for a good balance, or Less for safe and gentle compression.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the Compressed PDF',
        description:
          'Click Compress PDF. See the original and the compressed size. Click Download and the smaller PDF saves to your device.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free PDF Compressor',
      description:
        'Three compression levels, instant preview, real savings. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Compression',
        description:
          'Re-saves your PDF with compressed object streams in seconds. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Three Levels',
        description:
          'Pick Extreme for the smallest file, Recommended for a balance, or Less for safe and gentle compression.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Compress PDFs on the go.',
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
      title: 'Compress PDFs for Every Job',
      description:
        'From email attachments to web uploads — shrink your PDFs the easy way.',
    },
    items: [
      {
        icon: Mail,
        title: 'Email PDFs',
        description:
          'Shrink a PDF before sending by email. Many email services block attachments over 25 MB. Compress first, send without trouble.',
      },
      {
        icon: HardDrive,
        title: 'Save Storage',
        description:
          'Cut big PDF reports, books, and scans down to size. Free up space on your phone, tablet, laptop, or cloud drive.',
      },
      {
        icon: Briefcase,
        title: 'Work Documents',
        description:
          'Compress contracts, invoices, and slide decks before uploading to a job portal, a client portal, or a school system.',
      },
      {
        icon: Globe,
        title: 'Web Uploads',
        description:
          'Many websites limit PDF upload size. Shrink the file first so the upload goes through the first time.',
      },
      {
        icon: Layers,
        title: 'Batch Prep',
        description:
          'Compress many PDFs one by one before sharing. Faster page loads, smaller attachments, less waiting for everyone.',
      },
      {
        icon: Zap,
        title: 'Quick Share',
        description:
          'Smaller PDFs upload and download faster on slow Wi-Fi or mobile data. Share a link or a file in seconds, not minutes.',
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
      'Fast Compression',
      '100% Private',
      'Three Levels',
      'Works Anywhere',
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
      description: 'Everything you need to know about compressing PDFs.',
    },
    items: [
      {
        q: 'Is the PDF compressor free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compress one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF compressor work?',
        a: 'The tool scans your PDF inside your browser for pages that draw raster images. Those pages are re-rendered at the chosen DPI and re-encoded as JPEG at the chosen quality, then rebuilt into the PDF. Pages without images are kept exactly as they were. Finally the tool compares the rebuilt file with a pure structure re-save and delivers the smaller one — your file never grows. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All compression happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'What is the difference between Extreme, Recommended, and Less?',
        a: 'The levels control how aggressively image pages are re-encoded: Extreme renders at ~90 DPI with JPEG quality 60 for the smallest file, Recommended at ~120 DPI / quality 75 for a balance, and Less at ~150 DPI / quality 85 for near-original image quality. Extreme also strips extra metadata (Producer, Creator, Subject, Keywords). In Manual mode the quality slider sets the JPEG quality directly.',
      },
      {
        q: 'How much can the PDF size be reduced?',
        a: 'It depends on how the original PDF was made. PDFs exported from Word, PowerPoint, or a scanner often shrink a lot. PDFs already saved with compressed object streams may only shrink a little. You will see the original and the compressed size before you download.',
      },
      {
        q: 'Does compression reduce PDF quality?',
        a: 'Pages without images are untouched — text stays vector-sharp and selectable. Pages that contain images are flattened to a JPEG at the chosen quality: images look great at reading zoom, but text sitting on those pages becomes part of the image (still crisp at 90–150 DPI). If the rebuilt file would be bigger than a plain re-save, the tool automatically delivers the plain re-save instead.',
      },
      {
        q: 'Can I compress a password-protected PDF?',
        a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then compress that copy here.',
      },
      {
        q: 'What is the maximum PDF size I can compress?',
        a: 'There is no hard limit set by the tool. The limit is your device memory. Most modern phones and laptops can handle PDFs up to about 100 MB. Very large PDFs may take longer to process and may use a lot of memory while loading.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Shrink Your PDF?',
    description:
      'Free, no signup, no watermark. Three compression levels. See the new size before you download. 100% browser-based.',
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
