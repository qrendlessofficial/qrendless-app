'use client';

/**
 * PDF to JPG Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfToJpgClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js + Canvas in
 * browser, ZIP download, no upload).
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
  MousePointerClick,
  Settings2,
  FileDown,
  Images,
  Eye,
  Smartphone,
  Boxes,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfToJpgLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF to JPG Converter',
  heroDescription:
    'Convert each PDF page into a JPG or PNG image and download all pages as one ZIP file. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Convert a PDF to Images in 3 Steps',
      description:
        'Upload a PDF, pick JPG or PNG with a quality level, and download every page as one ZIP.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Format and Quality',
        description:
          'Choose JPG or PNG. Drag the quality slider from 50% to 100%. Pick a render scale from 1x to 3x for sharper images.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the ZIP',
        description:
          'Click "Convert to Images". See thumbnails of every page. Then click "Download ZIP" to save all images at once.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF to JPG Converter',
      description:
        'Two image formats, three render scales, one neat ZIP. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Conversion',
        description:
          'Each page is rendered to an image in seconds. Get all pages bundled into one neat ZIP file. No waiting, no page reload.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js and the Canvas API do all the work inside your browser. No uploads, no tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: FileImage,
        title: 'JPG or PNG',
        description:
          'Pick JPG for small photo files or PNG for sharp text and lines. Choose your quality level. Get exactly the images you need.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs on the go.',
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
      title: 'Convert PDFs for Every Job',
      description: 'From web pages to social media to email — get images from any PDF.',
    },
    items: [
      {
        icon: Images,
        title: 'Web Use',
        description:
          'Turn PDF pages into images you can put on a website or blog. Images load in any browser, no PDF viewer needed.',
      },
      {
        icon: Smartphone,
        title: 'Social Media',
        description:
          'Share a PDF page on Instagram, Facebook, or Twitter. Convert it to an image first since social sites prefer images.',
      },
      {
        icon: FileImage,
        title: 'Image Editing',
        description:
          'Pull a page out of a PDF so you can edit it in Photoshop, GIMP, or any image editor. Get a clean starting point.',
      },
      {
        icon: Eye,
        title: 'Quick Preview',
        description:
          'Make thumbnails of every page so you can see the whole PDF at a glance. Faster than opening each page in a viewer.',
      },
      {
        icon: FileDown,
        title: 'Email Attachments',
        description:
          'Some email apps block PDFs but accept images. Convert your PDF to images so it always goes through.',
      },
      {
        icon: Boxes,
        title: 'Slide Decks',
        description:
          'Drop each PDF page into a slide as a picture. Build a quick presentation from an existing PDF report.',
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
      'Fast Conversion',
      '100% Private',
      'JPG or PNG',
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
      description: 'Everything you need to know about the PDF to JPG converter.',
    },
    items: [
      {
        q: 'Is the PDF to JPG converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF to JPG converter work?',
        a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it draws the page onto an HTML5 canvas, then saves the canvas as a JPG or PNG file. All images are zipped together so you get one neat download. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All rendering happens inside your browser using pdf.js and the Canvas API. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'What image formats can I get?',
        a: 'You can pick JPG (smaller, best for photos) or PNG (lossless, best for text and sharp lines). For JPG you can also pick a quality level from 50% to 100%.',
      },
      {
        q: 'Can I choose the image quality?',
        a: 'Yes. For JPG, drag the quality slider from 50% to 100%. Lower quality means smaller files. Higher quality means sharper images. PNG is always lossless so the slider is not used for PNG.',
      },
      {
        q: 'How do I download all the images?',
        a: 'Click "Convert to Images". When done, all images are bundled into one ZIP file. Click "Download ZIP" to save it. Unzip the file to get every page as a separate image.',
      },
      {
        q: 'What is the render scale?',
        a: 'PDFs are vector files, so you can render them at any size. Scale 1x is the default page size. Scale 2x gives double the resolution (sharper, larger files). Scale 3x gives triple resolution (sharpest, biggest files).',
      },
      {
        q: 'Will the converter work on my phone?',
        a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Convert Your PDF?',
    description:
      'Free, no signup, no watermark. Turn each PDF page into a JPG or PNG image. Download all as one ZIP. 100% browser-based.',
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
