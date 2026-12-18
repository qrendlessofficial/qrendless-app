'use client';

/**
 * PDF Image Extract — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfImageExtractClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the family boilerplate (engine facts: pdf.js extraction + JSZip
 * in-browser, local blob download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image node is rendered by this client.
 * - formats / types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Images,
  FileArchive,
  ImageIcon,
  Layers,
  Globe,
  Search,
  FileDown,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfImageExtractLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Image Extract',
  heroDescription:
    'Pull every embedded image out of a PDF at its original quality — photos, logos, charts, figures — and download them all as one ZIP. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps, One Click',
      description:
        'Upload, pick format and filters, and download every embedded image as one ZIP — nothing is sent to a server.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Format & Filters',
        description:
          'Choose PNG or JPEG, skip tiny icons if you want, and (optionally) limit extraction to specific pages like "1-5, 8".',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Extract and Download',
        description:
          'Click "Extract Images". A gallery shows every picture found. Click Download to save them all as one ZIP.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1, gradients preserved) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This PDF Image Extractor',
      description:
        'Real embedded images decoded with pdf.js inside your browser — full resolution, one ZIP, no screenshots.',
    },
    items: [
      {
        icon: Zap,
        title: 'One Click, All Images',
        description:
          'Click "Extract Images" and the tool walks every page, pulls out every embedded picture, and packs them into one ZIP. No screenshotting page by page.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. The pdf.js library does all the work inside your browser. No uploads. No tracking. No copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Images,
        title: 'Original Quality',
        description:
          'Images are decoded exactly as stored in the PDF — not screenshots. Each picture keeps its real pixel size, so logos, photos, and charts come out crisp.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: FileArchive,
        title: 'Smart ZIP Output',
        description:
          'Files are named page-1-img-1, page-2-img-2… Duplicate images are detected and kept once. A gallery preview shows every image before you download.',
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
      title: 'Who Extracts Images from PDFs?',
      description:
        'Brand assets, report figures, catalog photos, legal evidence, design hunting, and scan archives.',
    },
    items: [
      {
        icon: ImageIcon,
        title: 'Reuse Company Assets',
        description:
          'Pull the logo and product shots out of a brand PDF so you can reuse them in slides and social posts.',
      },
      {
        icon: Layers,
        title: 'Report Charts & Figures',
        description:
          'Extract charts, diagrams, and figures from a research or annual report PDF at full resolution for your own deck.',
      },
      {
        icon: Globe,
        title: 'Product Catalogs',
        description:
          'Catalog PDFs hide hundreds of product photos. Extract them all in one ZIP instead of clicking through 200 pages.',
      },
      {
        icon: Search,
        title: 'Evidence & Discovery',
        description:
          'Collect every image from a legal or audit PDF in order, with page numbers in the file names for easy citing.',
      },
      {
        icon: Images,
        title: 'Meme & Design Hunting',
        description:
          'Found a great illustration inside a shared PDF? Extract it at original quality — no blurry screenshot.',
      },
      {
        icon: FileDown,
        title: 'Old Scans & Archives',
        description:
          'Scan archives and pull out the embedded photos for a family album or a digital backup.',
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
      'One Click, All Images',
      'Original Quality',
      'Smart ZIP Output',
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
      description: 'Everything you need to know about extracting images from a PDF.',
    },
    items: [
      {
        q: 'Is the PDF image extractor free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract from one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the image extractor work?',
        a: 'The tool loads your PDF in your browser using the pdf.js JavaScript library. It walks the drawing commands of every page, finds every image the page paints, decodes it at full resolution, and saves each one as a PNG or JPEG file. Nothing is sent to a server.',
      },
      {
        q: 'Are the images re-compressed or screenshots?',
        a: 'No. The images are decoded exactly as the PDF stores them. A screenshot would capture what the page looks like on screen; extraction gives you the real embedded image file at its true pixel size.',
      },
      {
        q: 'Why did I get fewer images than I expected?',
        a: 'Two common reasons: (1) "Skip tiny images" is on and small icons or bullets were filtered — turn it off to keep everything; (2) the image is repeated on many pages — duplicates are detected and saved once. Also, some PDFs draw photos as vector graphics or text; those are not images and cannot be extracted.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All extraction happens inside your browser using pdf.js and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I extract images from only some pages?',
        a: 'Yes. Type the pages in the "Pages" field, like "1-5, 8". Leave it empty to scan every page.',
      },
      {
        q: 'PNG or JPEG — which should I pick?',
        a: 'PNG is lossless and best for logos, charts, and screenshots. JPEG files are smaller and best for photos. If you are not sure, keep PNG.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Pull Those Images Out?',
    description:
      'Free, no signup, no watermark. Original quality, one ZIP, gallery preview. 100% browser-based.',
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
