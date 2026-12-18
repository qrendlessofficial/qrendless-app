'use client';

/**
 * PDF Crop — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfCropClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security points come from the engine
 * facts (pdf-lib in-browser, original file untouched, new cropped copy).
 * The A-to-Z guide's key insights were folded into problems, useCases and faq.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: no demo image exists in /public/demo-images/ for this tool.
 * - types: the tool has no document/mode "types" to describe.
 * - formats: the engine's only output is the cropped PDF itself — no export
 *   format grid to show.
 * - compare: the tool has no before/after mode panel.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Crop,
  Zap,
  Shield,
  Globe,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  FileText,
  Settings2,
  Download,
  CheckCircle2,
  Lock,
  Ruler,
  Printer,
} from '@/components/shared/sprite-icons';

export const pdfCropLanding: ToolLandingData = {
  // ─── SEO hero (rendered as <h2> — the single page <h1> stays in PdfToolHero) ──
  heroTitle: 'PDF Crop Tool — Drag to Crop Pages Visually',
  heroDescription:
    'Crop PDF pages right on the screen: drag 8 handles, type exact width and height in points, or snap to an aspect ratio. Slide 1-by-1 and give each page its own crop, then save it permanently with pdf-lib. 100% browser-based — the PDF never leaves your device.',

  // ─── How it works (4 steps) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Crop a PDF in Four Steps',
      description:
        'From upload to a permanently cropped PDF in under a minute — every step happens inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works.',
        icon: MousePointerClick,
        details: [
          'Drag and drop or browse to select',
          'Paste from clipboard with Ctrl/Cmd + V',
          'Your file stays on your device',
          'The first page renders at full size',
        ],
      },
      {
        num: '02',
        title: 'Drag to Crop',
        description:
          'Drag the 8 handles to draw each page\'s crop box, type exact width and height in points, or snap to an aspect ratio.',
        icon: Crop,
        details: [
          '8 handles: 4 corners + 4 edges',
          'Dark mask shows exactly what gets cut',
          'Rule-of-thirds guides inside the box',
          'Exact width & height in points (1 pt = 1/72 in)',
        ],
      },
      {
        num: '03',
        title: 'Pick All or Specific Pages',
        description:
          'Slide through the pages 1-by-1 — each page remembers its own crop. Apply the crop you see to all pages, or only to the ones you drew on.',
        icon: Settings2,
        details: [
          'Slider moves page by page with prev/next buttons',
          'Each page stores its own crop box',
          'All Pages applies the current crop everywhere',
          'Specific Pages accepts a list like 1, 3, 5-7',
        ],
      },
      {
        num: '04',
        title: 'Crop and Download',
        description:
          'Click "Crop PDF". The new file is built on your device using pdf-lib — every page gets its own crop box, saved permanently.',
        icon: FileDown,
        details: [
          'Crop boxes are rotation-aware',
          'The crop is saved inside the PDF file itself',
          'Download the new cropped copy',
          'The original file is never modified',
        ],
      },
    ],
  },

  // ─── Feature spotlights ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Pick Our PDF Crop Tool',
      description:
        'Visual drag-to-crop with a 1-by-1 page slider, real privacy, exact points or aspect presets, works anywhere. No signup, no watermark, no limits.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Visual Cropping',
        description:
          'Drag 8 handles to draw the crop box right on the page. Slide 1-by-1 through pages and give each one its own crop. Click Crop PDF — pdf-lib sets every crop box in seconds.',
        details: [
          'Drag handles to draw the box visually',
          'Slide 1-by-1 through the pages',
          'Each page keeps its own crop',
          'pdf-lib sets every crop box in seconds',
        ],
        badges: ['Visual', 'Per page'],
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf-lib does all the cropping inside your browser. No uploads, no tracking, no server copy.',
        details: [
          'The PDF never leaves your device',
          'pdf-lib crops inside your browser',
          'No uploads, no tracking',
          'No server copy of your file',
        ],
        badges: ['Browser-based', 'pdf-lib'],
        color: 'from-primary to-primary',
      },
      {
        icon: Crop,
        title: 'Drag, Type, or Snap',
        description:
          'Drag handles to crop visually, type exact width & height in points, or snap to an aspect ratio (1:1, 16:9, A4…). Crop all pages, or slide 1-by-1 and crop each page its own way.',
        details: [
          'Visual dragging with 8 handles',
          'Exact points for precise cuts',
          'Aspect presets: 1:1, 4:3, 16:9, A4, Letter…',
          'All pages or specific pages',
        ],
        badges: ['Points', 'Aspect presets'],
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Crop PDFs on the go.',
        details: [
          'Desktop, tablet and mobile',
          'Any modern browser, any OS',
          'Nothing to install',
          'Free and unlimited',
        ],
        badges: ['Any device', 'No install'],
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Live controls ───
  controls: {
    header: {
      badge: 'Tool Controls',
      title: 'Crop Exactly Where You Want',
      description:
        'Everything you need to place the crop box is on one screen — drag it, type it, or snap it.',
    },
    items: [
      {
        icon: Ruler,
        title: 'Crop Size W/H',
        description:
          'Type the exact crop width and height in points. The box on the page updates instantly as you type.',
      },
      {
        icon: Crop,
        title: 'Aspect Ratio Presets',
        description:
          'Snap the box to 1:1, 4:3, 16:9, 9:16, A4, Letter and more — the box locks to that ratio as you drag.',
      },
      {
        icon: Boxes,
        title: 'Page Slider',
        description:
          'Move 1-by-1 through the pages with the slider and prev/next buttons. Each page remembers its own crop box.',
      },
      {
        icon: Settings2,
        title: 'Apply To',
        description:
          'Choose "all pages" to apply the crop you are viewing everywhere, or "specific pages" to use each page\'s own crop.',
      },
    ],
  },

  // ─── Security ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your PDF Never Leaves Your Device',
      description:
        'Cropping is 100% browser-based with pdf.js and pdf-lib — no upload, no storage, no tracking.',
    },
    items: [
      {
        icon: Shield,
        title: 'Never Uploaded',
        description:
          'Your PDF never leaves your device. pdf-lib does all the cropping inside your browser. No uploads, no tracking, no server copy.',
      },
      {
        icon: Lock,
        title: 'Original File Untouched',
        description:
          'The tool never modifies the file you pick — it builds a new cropped copy and lets you download that. Your original stays safe on your device.',
      },
      {
        icon: Download,
        title: 'Local Download',
        description:
          'The cropped PDF is saved in your browser and handed to you as a local download — no server round-trip.',
      },
      {
        icon: CheckCircle2,
        title: 'Nothing to Sign Up For',
        description:
          'No account, no watermark, no daily limit. Open the page and crop — free forever.',
      },
    ],
  },

  // ─── Use cases (gradient) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Crop PDFs for Every Job',
      description:
        'From trimming white space to printing booklets — crop any PDF fast.',
    },
    items: [
      {
        icon: FileText,
        title: 'Trim White Space',
        description:
          'PDFs with extra margins around the text look messy. Drag the crop box to trim the white space so the content fills the page.',
        tags: ['Margins', 'Clean pages'],
      },
      {
        icon: Eye,
        title: 'Hide Borders',
        description:
          'Remove page headers, footers, or watermarks by cropping the top or bottom of each page. The hidden area stays in the file but is not shown.',
        tags: ['Headers', 'Footers', 'Watermarks'],
      },
      {
        icon: Smartphone,
        title: 'Mobile Reading',
        description:
          'Crop wide PDFs to a narrower column so they fit a phone screen better. Get a cleaner reading experience on mobile.',
        tags: ['Phones', 'Reading'],
      },
      {
        icon: Printer,
        title: 'Print Booklets',
        description:
          'Trim PDF pages to a target size before printing booklets or leaflets. Get the exact page size you need for your printer.',
        tags: ['Print', 'Booklets', 'Leaflets'],
      },
      {
        icon: FileDown,
        title: 'Slide Decks',
        description:
          'Crop PDF pages to fit slide dimensions. Drop the cropped PDF into a slide as a clean, full-bleed picture.',
        tags: ['Slides', 'Decks'],
      },
      {
        icon: Crop,
        title: 'Focus Content',
        description:
          'Crop to a specific zone of a large page to highlight a chart, table, or diagram. Get just the part you need.',
        tags: ['Charts', 'Tables', 'Diagrams'],
      },
    ],
  },

  // ─── Problems solved ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Cropping Headaches, Solved',
      description:
        'The issues that come up again and again when cropping PDF pages — and how this tool handles each one.',
    },
    items: [
      {
        problem:
          'Scanned books come out with thick black borders from the scanner glass on every page.',
        solution:
          'Drop the PDF in, drag the crop box just inside the border, pick All Pages and click Crop PDF — 300 pages of black borders are gone in one pass.',
      },
      {
        problem:
          'You only need one chart from a 50-page report, but screenshots come out blurry and hard to place.',
        solution:
          'Slide to the page, draw a tight crop box around the chart, pick Specific Pages and leave the range empty — only that page is cropped, everything else stays as it was.',
      },
      {
        problem:
          'Slide decks exported as PDF have huge white borders around every slide, so they look empty when pasted.',
        solution:
          'Drag the handles to the slide edges, snap to the 16:9 preset, pick All Pages — the slides fill the page edge to edge.',
      },
      {
        problem:
          'Online croppers upload your PDF to a server — a non-starter for contracts, financial statements or medical records.',
        solution:
          'Everything runs inside your browser with pdf.js and pdf-lib. The original PDF never leaves your device, and the cropped copy downloads straight from the tab.',
      },
      {
        problem:
          'Some tools crop too aggressively and cut off content you wanted to keep.',
        solution:
          'Start with the default 85% box and shrink gradually, watching the dark mask. The tool always works on the file you upload, so you can start over any time.',
      },
      {
        problem:
          'You forgot which page you were on and drew the crop on the wrong one.',
        solution:
          'The slider shows "Page X of N" before you drag, and each page keeps its own crop — the box you draw always belongs to the page you are viewing.',
      },
      {
        problem:
          'Cropping made the file look right but the size did not shrink.',
        solution:
          'Cropping only changes the visible area — the hidden content is still inside. Run the cropped PDF through the PDF Compressor afterwards to strip redundant objects and get a leaner file.',
      },
      {
        problem:
          'A rotated page cropped in the wrong spot in other tools.',
        solution:
          'Crop boxes are rotation-aware: each page\'s fraction is converted to PDF CropBox coordinates using the page\'s MediaBox and /Rotate, so the crop lands exactly where you drew it.',
      },
    ],
  },

  // ─── Free forever ───
  freeForever: {
    badge: '100% Free',
    title: 'Free PDF Cropping, Forever',
    description:
      'Every feature is free: visual drag cropping, per-page crops, exact points, aspect presets, all-pages or specific-pages. Nothing is held back.',
    items: [
      'No signup, no account',
      'No watermark',
      'No daily limit',
      'Unlimited PDFs, unlimited pages',
      'Per-page crops and aspect presets included',
      'No upload — cropping is browser-based',
    ],
    guaranteeTitle: 'Crop one PDF or a hundred — same free price forever.',
    guaranteeText:
      'Cropping runs in your browser with pdf-lib, so there are no server costs to pass on to you. No trial, no paywall, no premium tier.',
    guaranteeBadges: ['No signup', 'No watermark', 'No daily limit'],
  },

  // ─── FAQ (existing page questions first, engine-derived after) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Quick answers about cropping PDF pages.',
    },
    items: [
      {
        q: 'Is the PDF crop tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Crop one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF crop tool work?',
        a: "The tool loads your PDF inside your browser using pdf-lib and renders the pages with pdf.js. You slide through the pages 1-by-1 and drag 8 handles to draw a crop box right on each page (or type exact width and height in points, or snap to an aspect ratio). When you click Crop PDF, the tool converts each page's crop box into a PDF CropBox and saves it permanently inside the PDF. Nothing is sent to a server.",
      },
      {
        q: 'Can I give each page a different crop?',
        a: 'Yes. Use the slider in the sidebar to move from page to page. Whatever crop you draw is stored for THAT page — slide back and forth and each page remembers its own box. Pick "Specific pages" and leave the range empty to crop exactly the pages you drew on, or pick "All pages" to apply the crop you are viewing to every page.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All cropping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'Can I type exact crop dimensions?',
        a: 'Yes. The Crop Size panel shows Width and Height in points (1 point = 1/72 inch). Type a value and the crop box updates instantly. You can also drag the 8 handles, or pick an aspect ratio preset (1:1, 4:3, 16:9, A4, Letter, and more) to snap the box to that ratio.',
      },
      {
        q: 'Can I crop only some pages?',
        a: 'Yes. Pick "Specific pages" and either slide to each page and draw its own crop, or type a list like "1, 3, 5-7". Page numbers start at 1. Commas list single pages and dashes give a range. Every page you list gets the crop applied. The rest keep their original size.',
      },
      {
        q: 'Is the crop permanent?',
        a: 'Yes. The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any PDF viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.',
      },
      {
        q: 'Does cropping delete the cropped-out content?',
        a: 'No. Cropping only changes the crop box — the visible area of each page. The original content is still inside the PDF, just hidden from view. To remove the hidden content fully (and reduce file size), use the PDF Compressor tool after cropping. Some advanced viewers may show the hidden area if the user disables the crop box.',
      },
      {
        q: 'What if I crop too much and cut off important content?',
        a: 'Just upload the original PDF again and draw a bigger crop box. The tool always works on the original file you upload, so you can start over any time. It never modifies the file you pick — it builds a new cropped copy and lets you download that.',
      },
    ],
  },

  // ─── Final CTA (gradient) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Crop Your PDF?',
    description:
      'Free, no signup, no watermark. Drag to crop visually, slide 1-by-1 and give each page its own crop, type exact points, or snap to an aspect ratio. 100% browser-based using pdf-lib.',
    badges: [
      { icon: Crop, text: 'Visual 8-handle cropping' },
      { icon: Boxes, text: 'Per-page crops, 1-by-1 slider' },
      { icon: Ruler, text: 'Exact points or aspect presets' },
      { icon: Settings2, text: 'All pages or specific pages' },
      { icon: Shield, text: 'Never uploaded' },
    ],
    tagline:
      'Cropping runs in your browser with pdf.js and pdf-lib — your PDF never leaves your device.',
  },
};
