'use client';

/**
 * PDF to Markdown Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfToMarkdownClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js text-layer
 * extraction in browser, one .md Blob download, no upload).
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
  Globe,
  Type,
  MousePointerClick,
  Settings2,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Code2,
  Boxes,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfToMarkdownLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF to Markdown Converter',
  heroDescription:
    'Extract text content from PDF pages into clean Markdown with headings, lists, and paragraphs. One file, all pages in order. 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Extract PDF Text to Markdown in 3 Steps',
      description:
        'Upload a PDF, convert it to structured Markdown, then preview, copy, or download the .md file.',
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
        title: 'Convert to Markdown',
        description:
          'Click "Convert to Markdown". pdf.js reads the text layer of every page and rebuilds each as clean Markdown with headings and lists.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Preview and Download',
        description:
          'See the extracted Markdown on the page. Click "Download .md" to save the file, or "Copy" to send the Markdown to your clipboard.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Pick Our PDF to Markdown Tool',
      description:
        'Clean output, real privacy, fast extraction, all in one place. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Text Extraction',
        description:
          'pdf.js reads the text layer of every page in seconds. You get one .md file with all the words, ready to edit. No waiting, no page reload.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js does all the reading inside your browser. No uploads, no tracking, no server copy.',
        color: 'from-primary to-primary',
      },
      {
        icon: Type,
        title: 'Markdown Output',
        description:
          'The output is plain Markdown. Headings become # ## ###, bullet points become - items, paragraphs stay as paragraphs. Open in any Markdown app.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to Markdown on the go.',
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
      title: 'Turn PDFs into Markdown for Every Job',
      description: 'From blog drafts to note apps to READMEs — get text out of any PDF.',
    },
    items: [
      {
        icon: FileText,
        title: 'Blog Drafts',
        description:
          'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.',
      },
      {
        icon: Eye,
        title: 'Web Reading',
        description:
          'Some PDFs are hard to read on small screens. Convert to Markdown so the text reflows in any note app or web page.',
      },
      {
        icon: Smartphone,
        title: 'Note Apps',
        description:
          'Pull text out of a PDF and paste it into Notion, Obsidian, or any Markdown note. Headings and lists come through.',
      },
      {
        icon: Code2,
        title: 'GitHub README',
        description:
          'Skip the copy-paste step. Get the text out of a PDF as Markdown so you can drop it right into a README or a doc file.',
      },
      {
        icon: Boxes,
        title: 'Searchable Text',
        description:
          'PDF text extracted to Markdown becomes easy to search, copy, and index. Plain text is easier to search than PDFs.',
      },
      {
        icon: FileDown,
        title: 'Reuse Content',
        description:
          'Have a PDF brochure or flyer? Pull the text out as Markdown and reuse it on a landing page, in a doc, or in a slide deck.',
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
      'Fast Text Extraction',
      '100% Private',
      'Markdown Output',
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
      description: 'Everything you need to know about the PDF to Markdown converter.',
    },
    items: [
      {
        q: 'Is the PDF to Markdown converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF to Markdown converter work?',
        a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text, its positions, and its font sizes. It groups items into lines, detects headings from larger fonts, detects bullet list items from bullet characters, and keeps paragraph breaks. All pages are joined into one Markdown file. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'Does the Markdown keep the original PDF layout?',
        a: 'Not pixel-perfect. This tool extracts text content into clean Markdown. It keeps paragraph and line breaks where the PDF has them, and it guesses headings from larger fonts, but it does not preserve multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.',
      },
      {
        q: 'How does the tool detect headings?',
        a: 'For each page, the tool finds the median (middle) font size of all lines on that page. Lines with a much larger font become H1 (#), H2 (##), or H3 (###) based on how big they are. This is a best-guess. It works well on clean PDFs but may miss headings on PDFs with mixed font sizes.',
      },
      {
        q: 'What about images and tables in the PDF?',
        a: 'Images are not extracted — only text. Table text is pulled out in reading order, but the table structure is not preserved. If the PDF is a scanned image with no real text, the Markdown will be empty because there is no text layer inside the PDF.',
      },
      {
        q: 'Can I edit the Markdown after download?',
        a: 'Yes. The output is plain Markdown text. Open it in any text editor, Notion, Obsidian, GitHub, or any Markdown app. Change the words, fix the heading levels, restyle with bold or links, and reuse the text in a blog, doc, or note.',
      },
      {
        q: 'Will the converter work on a scanned PDF?',
        a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the Markdown will be empty. Run an OCR tool first to add a text layer, then use this converter.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Extract Markdown from Your PDF?',
    description:
      'Free, no signup, no watermark. Pull the text out of every page as clean Markdown with headings and lists. Download one file with all pages in order. 100% browser-based.',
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
