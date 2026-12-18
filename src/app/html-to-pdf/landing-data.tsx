'use client';

/**
 * HTML to PDF Converter — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in HtmlToPdfClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: jsPDF in browser,
 * URL fetched directly by the browser, local download, no upload).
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
  Code2,
  Globe,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  FileDown,
  MousePointerClick,
  Settings2,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const htmlToPdfLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'HTML to PDF Converter',
  heroDescription:
    'Paste HTML code or enter a URL, click convert, download a PDF. 100% browser-based using jsPDF — your content never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Convert HTML to PDF in 3 Steps',
      description:
        'Paste HTML or enter a URL, pick the page setup, then convert and download the PDF.',
    },
    items: [
      {
        num: '01',
        title: 'Paste HTML or Enter URL',
        description:
          'Switch to "Paste HTML" and paste your HTML source code, or switch to "Enter URL" and type a web page address. Anything works.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick Page Size and Margins',
        description:
          'Choose page size (A4, Letter, Legal), orientation (Portrait or Landscape), and margins (None, Small, Big). Defaults work for most cases.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Convert and Download',
        description:
          'Click "Convert to PDF". The PDF is built on your device using jsPDF. When ready, click "Download PDF" to save the file.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free HTML to PDF Converter',
      description:
        'Paste HTML or enter a URL. Pick page size, orientation, and margins. Get a clean PDF in one click. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Conversion',
        description:
          'jsPDF writes your HTML text into a PDF in seconds. Pick page size, orientation, and margins. Get a clean PDF in one click.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your HTML never leaves your device. All conversion happens inside your browser. No uploads, no tracking, no server copy.',
        color: 'from-primary to-primary',
      },
      {
        icon: Code2,
        title: 'HTML or URL',
        description:
          'Paste raw HTML code, or enter a URL and the browser fetches the page. Either way, your content is converted locally on your device.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert HTML to PDF on the go.',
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
      title: 'Convert HTML for Every Job',
      description:
        'From offline reading to email-friendly PDFs — convert any HTML on the go.',
    },
    items: [
      {
        icon: FileText,
        title: 'Save Articles',
        description:
          'Save a blog post or news article as a PDF for offline reading. Paste the HTML source or enter the URL and click convert.',
      },
      {
        icon: Eye,
        title: 'Email-Friendly',
        description:
          'Some email apps block HTML in emails. Convert your HTML content to a PDF and attach it instead so everyone can read it.',
      },
      {
        icon: Smartphone,
        title: 'Offline Reading',
        description:
          'Turn a long web page into a PDF you can read on a plane, train, or anywhere without internet. Save it once, read it forever.',
      },
      {
        icon: Code2,
        title: 'Dev Preview',
        description:
          'Build a quick PDF preview of your HTML template before sending it to a print service or sharing with a client.',
      },
      {
        icon: Boxes,
        title: 'Archive Pages',
        description:
          'Snapshot a web page as a PDF to keep a record. Store the file in your notes or cloud drive so you can find it later.',
      },
      {
        icon: FileDown,
        title: 'Print-Ready',
        description:
          'Make a PDF from your HTML report, handout, or recipe. Print it, email it, or upload it to a document system.',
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
      'HTML or URL',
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
      description: 'Everything you need to know about the HTML to PDF converter.',
    },
    items: [
      {
        q: 'Is the HTML to PDF converter free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one page or a hundred — same free price forever.',
      },
      {
        q: 'How does the HTML to PDF converter work?',
        a: 'You paste HTML code or enter a URL. The tool reads the text content of your HTML and writes it page by page using jsPDF inside your browser. You can pick page size, orientation, and margins. When done, the PDF is downloaded to your device. Nothing is sent to a server.',
      },
      {
        q: 'Is my content uploaded to a server?',
        a: 'No. Your HTML code never leaves your device. All conversion happens inside your browser using jsPDF. If you enter a URL, the browser fetches the page directly from the source site, not from our server. There is no upload, no server copy, no tracking.',
      },
      {
        q: 'Does the PDF keep the exact web page styling?',
        a: 'Not pixel-perfect. This tool reads the text content of your HTML and writes it page by page. It keeps headings, paragraphs, and line breaks but does not preserve fonts, colors, multi-column layouts, or images. For a pixel-perfect snapshot, use your browser Print to PDF option on the live page.',
      },
      {
        q: 'Why does URL mode sometimes fail?',
        a: 'Most websites block cross-origin requests (CORS). When you enter a URL, your browser tries to fetch the page directly from the source site. If the site does not allow cross-origin reads, the browser blocks it. For best results, open the page in another tab, copy the HTML source (View Source), and paste it into the HTML box on this tool.',
      },
      {
        q: 'What page sizes can I pick?',
        a: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or Legal (long pages used for contracts in the US). You can also pick orientation (Portrait or Landscape) and margins (None, Small, or Big).',
      },
      {
        q: 'Can I convert a whole HTML file?',
        a: 'Yes. Open your HTML file in any text editor, copy the full source, and paste it into the HTML box. The tool reads the whole file and writes the text content into the PDF. Inline CSS and script tags are ignored — only the visible text is included.',
      },
      {
        q: 'Will the converter work on my phone?',
        a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, paste your HTML code or enter a URL, and convert.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Convert HTML to PDF?',
    description:
      'Free, no signup, no watermark. Paste HTML or enter a URL, pick page size and margins, and download a clean PDF. 100% browser-based.',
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
