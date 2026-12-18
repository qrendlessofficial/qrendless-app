'use client';

/**
 * PDF Watermark — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfWatermarkClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf-lib stamping in
 * browser, text + image logos, local download, no upload).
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
  Settings2,
  Stamp,
  MousePointerClick,
  FileDown,
  FileText,
  Smartphone,
  Boxes,
  FileType,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfWatermarkLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Watermark',
  heroDescription:
    'Add a text or logo watermark to every page of a PDF. Type text — start from 15 style presets or 17 fonts — or upload a PNG/JPG logo, then set size, opacity, position (or drag it anywhere in the preview), Mosaic tiling, and rotation. 100% browser-based — your files never leave your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Watermark a PDF in 3 Steps',
      description:
        'Upload the PDF, design the stamp from text or a logo, then add it to every page and download.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Type Text or Upload a Logo',
        description:
          'Text: type your own words, tap one of 15 style presets, or pick a font (17 choices with bold, italic, underline, background, border, and letter spacing). Logo: upload a PNG, JPG, WebP, GIF, BMP, or SVG image. Both share size, color/opacity, position (or Mosaic tiling), and rotation.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Add Watermark and Download',
        description:
          'Click "Add Watermark". The tool stamps every page with your text. Then click "Download" to save the watermarked PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Watermark',
      description:
        'Text or logo image, fonts, color, opacity, position, rotation — full control. No signup, no watermark from us, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Watermark',
        description:
          'Type your text or upload your logo, pick a position, click Add Watermark. The new PDF is ready in seconds. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and logo never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Settings2,
        title: 'Full Control',
        description:
          'Start from 15 curated style presets for an instant pro look, or set everything yourself: 17 fonts with bold, italic, and underline, background box, border, letter spacing, size, color, opacity, a 3×3 position grid, Mosaic tiling, and rotation — or stamp an image logo with the same controls.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Stamp,
        title: 'Stamp Every Page',
        description:
          'The watermark goes on every page of the PDF in one click. Perfect for DRAFT, CONFIDENTIAL, copyright, or brand labels.',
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
      title: 'Stamp PDFs for Every Job',
      description:
        'From draft stamps to brand labels to copyright notices — watermark PDFs the easy way.',
    },
    items: [
      {
        icon: FileText,
        title: 'Mark Drafts',
        description:
          'Add a big "DRAFT" watermark across the center of every page so readers know the file is not final. Set opacity low so text stays readable.',
      },
      {
        icon: Shield,
        title: 'Label Confidential',
        description:
          'Stamp "CONFIDENTIAL" diagonally on every page before you share a contract, a report, or an internal document.',
      },
      {
        icon: Stamp,
        title: 'Brand Your PDFs',
        description:
          'Add your company name — or your actual logo image — to the corner of every page. Free branding for slide decks, white papers, and ebooks.',
      },
      {
        icon: Smartphone,
        title: 'Date and Time',
        description:
          'Add the date a document was approved or printed. The text watermark can include any text — dates, names, version numbers.',
      },
      {
        icon: Boxes,
        title: 'Version Stamps',
        description:
          'Mark slide decks with "v1.0", "v2.0", or "REVIEW COPY" so readers always know which version they are reading.',
      },
      {
        icon: FileType,
        title: 'Copyright Notice',
        description:
          'Add a small "© 2024 Your Name" to the bottom corner of every page so anyone who copies the PDF knows who owns it.',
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
      'Fast Watermark',
      '100% Private',
      'Full Control',
      'Stamp Every Page',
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
      description: 'Everything you need to know about watermarking PDF files.',
    },
    items: [
      {
        q: 'Is the PDF watermark tool free?',
        a: 'Yes. 100% free. No signup, no account, no daily limit. We do not add our own watermark to your file. Watermark one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF watermark tool work?',
        a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws your stamp — text via page.drawText() with your font, size, color, opacity, rotation, and position, or an uploaded logo via embedPng/embedJpg + page.drawImage(). The result is saved as a new PDF. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All watermarking happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Can I pick the position of the watermark?',
        a: 'Yes. Tap a cell in the 3×3 position grid — nine zones from Top Left to Bottom Right — or drag the watermark right in the live preview to place it anywhere, clicking the page to jump it. Want all-over coverage? Turn on Mosaic and the watermark repeats across the whole page in a grid, with your rotation and opacity applied to every stamp.',
      },
      {
        q: 'Can I make the watermark transparent?',
        a: 'Yes. The opacity slider runs from 10% to 100%. Lower opacity makes a faint, see-through watermark over the text. Higher opacity makes a solid, bold watermark on top.',
      },
      {
        q: 'Can I rotate the watermark?',
        a: 'Yes. Drag the rotation slider anywhere from -180° to +180° in 5° steps, or tap a preset: 0° (straight), 45° and -45° (diagonals), 90° and -90° (sideways), 135°, and 180° (upside down). A diagonal watermark across the center is the classic draft stamp look.',
      },
      {
        q: 'What font does the watermark use?',
        a: 'You pick the font. There are 17 choices: three standard PDF fonts (Helvetica, Times, Courier — each with bold and italic variants, built into every PDF viewer so they add almost nothing to the file size) plus 14 premium fonts (sans, serif, signature scripts like Dancing Script and Great Vibes, and display faces like Bebas Neue and Anton). Premium fonts are embedded into the watermarked PDF, so they display correctly on any device even without the font installed.',
      },
      {
        q: 'Can I get a styled watermark without fiddling with settings?',
        a: 'Yes — 15 curated style presets are built in: Classic Diagonal, Confidential Stamp, Ghost Slate, Spine Label, Signature Gold, Editorial Serif, Monogram Tag, Wedding Blush, Studio Mark, Mosaic Slate, Legal Footer, Top Secret Banner, Rosé Pop, First Edition, and Approved Tag. Type your own text, tap a preset, and it sets the font, size, color, rotation, position (or Mosaic tiling), letter spacing, and background/border in one tap — always at full 100% opacity, with subtlety coming from refined colors. Every value stays editable — tweak anything afterwards to make the look yours.',
      },
      {
        q: 'Can I add an image or logo watermark instead of text?',
        a: 'Yes. Switch the Watermark type toggle to “Logo (image)” and upload your image — PNG (keeps transparent backgrounds), JPG, WebP, GIF, BMP, or SVG. Set the logo size, opacity, position (or drag it in the live preview), rotation, and Mosaic tiling exactly like a text watermark. The image is embedded into the PDF right in your browser — it is never uploaded to a server.',
      },
      {
        q: 'Can I watermark only specific pages?',
        a: 'Yes. In the “Apply to pages” section pick Custom range and type pages like 1-3, 5, 8-10 — only those pages get the stamp and the rest stay clean. All pages (the default) keeps stamping every page, exactly like before.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Watermark Your PDF?',
    description:
      'Free, no signup, no watermark from us. Start from 15 style presets or pick from 17 fonts, set color, opacity, position, rotation. 100% browser-based.',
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
