'use client';

/**
 * PDF to HTML Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfToHtmlClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js text extraction
 * in-browser, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a .html download),
 *   already covered in steps/features/final CTA — a one-card grid adds nothing.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  FileText,
  Globe,
  Eye,
  Smartphone,
  Boxes,
  FileDown,
  Code2,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfToHtmlLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF to HTML Converter',
  heroDescription:
    'Extract text content from PDF pages into clean HTML. One file, all pages in order. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Extract PDF Text to HTML in 3 Steps',
      description:
        'Upload a PDF, convert it to clean HTML, and download one file with every page in order.',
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
        title: 'Extract Text to HTML',
        description:
          'Click "Convert to HTML". pdf.js reads the text layer of every page and rebuilds each as a clean HTML section.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Preview and Download',
        description:
          'See the extracted text on the page. Click "Download HTML" to save one HTML file with all pages in order.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Pick Our PDF to HTML Tool',
      description:
        'Clean output, real privacy, fast extraction, all in one place. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Text Extraction',
        description:
          'pdf.js reads the text layer of every page in seconds. You get one HTML file with all the words, ready to edit. No waiting, no page reload.',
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
        icon: FileText,
        title: 'Clean HTML',
        description:
          'The output is plain HTML with paragraph and line breaks kept where the PDF has them. Open it in any editor and change the words.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to HTML on the go.',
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
      title: 'Turn PDFs into HTML for Every Job',
      description:
        'From blog drafts to email content to web pages — get text out of any PDF.',
    },
    items: [
      {
        icon: FileText,
        title: 'Blog Posts',
        description:
          'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.',
      },
      {
        icon: Eye,
        title: 'Web Reading',
        description:
          'Some PDFs are hard to read on small screens. Convert to HTML so the text reflows to fit any phone or tablet.',
      },
      {
        icon: Smartphone,
        title: 'Email Content',
        description:
          'Pull text out of a PDF so you can paste it into an email. HTML works in most email apps and keeps the line breaks.',
      },
      {
        icon: Code2,
        title: 'Web Scraping',
        description:
          'Skip the copy-paste step. Get the text out of a PDF as structured HTML so your script or editor can read it fast.',
      },
      {
        icon: Boxes,
        title: 'Searchable Text',
        description:
          'PDF text extracted to HTML becomes easy to search, copy, and index. Web pages are easier to search than PDFs.',
      },
      {
        icon: FileDown,
        title: 'Reuse Content',
        description:
          'Have a PDF brochure or flyer? Pull the text out as HTML and reuse it on a landing page, in a doc, or in a slide deck.',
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
      'Clean HTML',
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

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about converting PDF text to HTML.',
    },
    items: [
      {
        q: 'Is the PDF to HTML converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF to HTML converter work?',
        a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text and its positions, then rebuilds each page as a clean HTML section. All pages are joined into one HTML file. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'Does the HTML keep the original PDF layout?',
        a: 'Not pixel-perfect. This tool extracts text content into clean HTML. It keeps paragraph and line breaks where the PDF has them, but it does not preserve complex multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.',
      },
      {
        q: 'What about images and tables in the PDF?',
        a: 'Images are not extracted — only text. Table text is pulled out in reading order. If the PDF is a scanned image with no real text, the HTML will be empty because there is no text layer inside the PDF.',
      },
      {
        q: 'Can I edit the HTML after download?',
        a: 'Yes. The output is plain HTML with standard tags. Open it in any text editor or HTML editor, change the words, restyle with CSS, and reuse the text in a blog post, email, or web page.',
      },
      {
        q: 'Will the tool work on a scanned PDF?',
        a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the HTML will be empty. Run an OCR tool first to add a text layer, then use this converter.',
      },
      {
        q: 'Will the converter work on my phone?',
        a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Extract Text from Your PDF?',
    description:
      'Free, no signup, no watermark. Pull the text out of every page as clean HTML. Download one file with all pages in order. 100% browser-based.',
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
