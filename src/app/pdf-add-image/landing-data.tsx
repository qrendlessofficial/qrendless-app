'use client';

/**
 * Add Image to PDF — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfAddImageClient.tsx:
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
  ImagePlus,
  Upload,
  Layers,
  Shield,
  MousePointerClick,
  FileDown,
  FileText,
  Type,
  Move,
  Globe,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfAddImageLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Add Image to PDF',
  heroDescription:
    'Place logos, photos, stamps, and signatures anywhere on any PDF page — click where it goes, set the size, and download. 100% browser-based; nothing is uploaded.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a PDF with Images',
      description:
        'Upload a PDF, click to place your images, then download the finished file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload PDF + Images',
        description:
          'Pick your PDF, then add one or more images — logos, photos, signatures, stamps. Everything stays on your device.',
        icon: Upload,
      },
      {
        num: '02',
        title: 'Click to Place Them',
        description:
          'Choose an image, set the size, opacity, and rotation, then click on the page. Flip pages to place images anywhere else.',
        icon: MousePointerClick,
      },
      {
        num: '03',
        title: 'Apply and Download',
        description:
          'Click "Add Images & Download". pdf-lib embeds every picture into the pages for good. Then download the finished PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Add Images with This Tool',
      description:
        'Click-to-place positioning, any common image format, and per-placement size, opacity, and rotation.',
    },
    items: [
      {
        icon: ImagePlus,
        title: 'Click to Place',
        description:
          'Upload your logo, photo, or stamp, then click anywhere on the page preview. What you see in the preview is exactly what lands in the PDF.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Layers,
        title: 'Any Image Format',
        description:
          'PNG, JPG, WebP, GIF, BMP, and SVG all work. Transparent PNG logos keep their transparency in the final PDF.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and images never leave your device. pdf.js renders the preview and pdf-lib writes the images, all inside your browser. No uploads, no tracking.',
        color: 'from-primary to-primary',
      },
      {
        icon: MousePointerClick,
        title: 'One Page or Every Page',
        description:
          'Place an image on the page you are viewing, or stamp it on every page at the same spot — perfect for letterheads, seals, and repeated logos.',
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
      title: 'Who Adds Images to PDFs?',
      description:
        'Logos, stamps, signatures, photos, and artwork — placed exactly where they belong on the page.',
    },
    items: [
      {
        icon: FileText,
        title: 'Letterheads & Logos',
        description:
          'Stamp your company logo in the corner of one page or every page — contracts, quotes, and reports stay on brand.',
      },
      {
        icon: CheckCircle2,
        title: 'Stamps & Seals',
        description:
          'Place an APPROVED stamp, a round seal, or a received-date mark exactly where it belongs on the page.',
      },
      {
        icon: Type,
        title: 'Signatures & Initials',
        description:
          'Add a scanned signature image or initials to the signing spot — no printer, no scanner round-trip.',
      },
      {
        icon: Move,
        title: 'Photos & Evidence',
        description:
          'Attach site photos, product shots, or evidence images to reports at the exact spot that references them.',
      },
      {
        icon: Globe,
        title: 'Forms & Certificates',
        description:
          'Drop badges, portraits, and award graphics onto certificates and forms, sized and rotated just right.',
      },
      {
        icon: Layers,
        title: 'Watermark Images',
        description:
          'Place a faint logo or artwork over a page at low opacity when a text watermark is not enough.',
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
      'Click to Place',
      'Any Image Format',
      '100% Private',
      'One Page or Every Page',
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
      description: 'Everything you need to know about adding images to PDFs.',
    },
    items: [
      {
        q: 'Is the add image to PDF tool free and private?',
        a: 'Yes, it is 100% free with no signup and no watermark. Your PDF and images never leave your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.',
      },
      {
        q: 'Which image formats can I add?',
        a: 'PNG, JPG, WebP, GIF, BMP, and SVG. Every image is converted to PNG inside your browser first, so transparent PNG logos keep their transparency. SVG files are drawn at their natural size so they stay crisp.',
      },
      {
        q: 'How do I place an image on the page?',
        a: 'Pick the image in the side panel, set the size, opacity, and rotation, then click on the page preview. The click point becomes the top-left corner of the image. Add as many placements as you like, on as many pages as you like.',
      },
      {
        q: 'Can I put the same image on every page?',
        a: 'Yes. Switch "Place on" to "Every page" before you click. The image is stamped on all pages at the same relative position — ideal for letterheads, seals, and repeated logos. Switch back to "This page only" for one-off placements.',
      },
      {
        q: 'How is this different from the watermark tool?',
        a: 'The watermark tool stamps one text or logo across every page in preset positions. This tool places images anywhere you click, on any page, with per-placement size, opacity, and rotation. Use the watermark tool for uniform DRAFT stamps; use this tool for logos, photos, signatures, and mixed placements.',
      },
      {
        q: 'Can I undo a placement before saving?',
        a: 'Yes. Nothing is written into the PDF until you click "Add Images & Download". "Undo" removes the last placement on the current page, "Clear page" removes all of them, and the X next to each entry in the list removes that one.',
      },
      {
        q: 'Can I add images to a password-protected PDF?',
        a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save an unprotected copy, and then add your images here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Add Images to Your PDF?',
    description:
      'Free, no signup, no watermark. Logos, photos, stamps, and signatures — placed exactly where you click.',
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
