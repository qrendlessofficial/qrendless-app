'use client';

/**
 * PDF Redact — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfRedactClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: pdf.js + pdf-lib
 * in-browser, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a redacted .pdf download),
 *   already covered in steps/features/final CTA.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Search,
  EyeOff,
  Shield,
  Settings2,
  Lock,
  Briefcase,
  Mail,
  Eraser,
  Smartphone,
  MousePointerClick,
  Type,
  FileDown,
  WifiOff,
  CheckCircle2,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfRedactLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Free PDF Redaction',
  heroDescription:
    'Search any word or phrase in your PDF. Black out every match with a solid black rectangle on every page. 100% browser-based — your PDF never leaves your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Redact a PDF in 3 Steps',
      description:
        'Upload a PDF, type the keyword to hide, and download the blacked-out file — all inside your browser.',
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
        title: 'Type a Keyword',
        description:
          'Type the word or phrase you want to redact. Pick case-sensitive or whole-word mode. The tool searches every page for matches.',
        icon: Type,
      },
      {
        num: '03',
        title: 'Find & Redact, then Download',
        description:
          'Click Find & Redact. See how many matches were found. The tool burns black boxes into every affected page and removes the text underneath. Click Download to save.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Redaction Tool',
      description:
        'Find every match, black out every box, see the count before you download. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Search,
        title: 'Find Every Match',
        description:
          'Type a word or phrase. The tool searches every page of the PDF and finds every match for your keyword. See the count before you redact.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: EyeOff,
        title: 'Truly Removes Text',
        description:
          'Click Find & Redact. Every page with a redaction is flattened — the text under the black box is physically removed from the file and cannot be copied or extracted. Title/Subject metadata that names the keyword is wiped too.',
        color: 'from-primary to-primary',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF never leaves your device. pdf.js finds the text, pdf-lib draws the boxes — all inside your browser. No uploads, no tracking, no copies.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Settings2,
        title: 'Match Options',
        description:
          'Turn on case-sensitive to match exact case. Turn on whole-word to match only full words. Combine both for precise redaction.',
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
      title: 'Black Out Text for Every Job',
      description:
        'From contracts to invoices — hide the text you do not want anyone to see.',
    },
    items: [
      {
        icon: Lock,
        title: 'Hide Personal Data',
        description:
          'Black out names, phone numbers, email addresses, or social security numbers before you share a contract or a form.',
      },
      {
        icon: Briefcase,
        title: 'Share Sensitive Reports',
        description:
          'Cover pricing, salary, or vendor details in a business report before you send it to a partner or client.',
      },
      {
        icon: Mail,
        title: 'Redact Invoices',
        description:
          'Hide customer names or account numbers on an invoice before you forward it. Keep the rest of the page intact.',
      },
      {
        icon: EyeOff,
        title: 'Censor Drafts',
        description:
          'Cover unfinished sections of a slide deck or contract so reviewers cannot see them, but the page layout stays the same.',
      },
      {
        icon: Eraser,
        title: 'Quick Black-out',
        description:
          'Need to cover a name, date, or address in a hurry? Upload the PDF, type the word, click one button, download.',
      },
      {
        icon: Smartphone,
        title: 'On the Go',
        description:
          'Works on any phone, tablet, or laptop. Redact a PDF right from your browser — no install, no app, no signup.',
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
      'Find Every Match',
      'Truly Removes Text',
      '100% Private',
      'Match Options',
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
      description: 'Everything you need to know about redacting sensitive text in a PDF.',
    },
    items: [
      {
        q: 'Is the PDF redaction tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Redact one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF redaction tool work?',
        a: 'The tool works in two passes inside your browser. First, pdf.js reads the text of every page and finds every match for your keyword (with its exact position and size). Second, every page that contains a redaction is flattened: the page is rendered to a high-resolution image with the black boxes burned in, and the original page — including its text layer — is replaced by that image. Pages without redactions stay untouched. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDF never leaves your device. All text search and redaction happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy of your file saved anywhere. 100% private.',
      },
      {
        q: 'Does this tool really remove the text from the PDF?',
        a: 'Yes. This is true redaction, not a cover-up. Every page that contains a redaction is flattened: it is re-rendered as a high-resolution image with the black box burned in, and the original text objects of that page are deleted. The redacted text no longer exists anywhere in the file — it cannot be selected, copied, or extracted with Ctrl+A or any PDF tool. The file\u2019s metadata is scrubbed as well: if the Title, Author, Subject, Keywords, or XMP info names your keyword, those fields are wiped so nothing leaks through the properties panel. Pages without any redaction keep their original text layer.',
      },
      {
        q: 'Can I redact a scanned PDF?',
        a: 'No. Scanned PDFs are images, not text. This tool searches the text layer inside a real PDF. If the PDF is just photos of pages, there is no text layer to search and no matches will be found. Run an OCR tool first to add a text layer, then use this redaction tool.',
      },
      {
        q: 'What is the difference between case-sensitive and whole-word modes?',
        a: 'By default the tool is case-insensitive (so "john" finds "John" and "JOHN"). Turn on case-sensitive to match only the exact case you typed. Turn on whole-word to match only the full word (so "john" matches "John" but not "Johnson"). Both options can be combined.',
      },
      {
        q: 'Will the redaction boxes line up exactly with the text?',
        a: 'Usually yes. The tool reads the exact position and size of each text item from the PDF and draws a black rectangle that covers it. In rare cases (custom fonts, unusual text spacing) the box may be slightly too small or too large. The tool adds a small padding to make sure the text is fully covered. You can preview the result by opening the downloaded PDF.',
      },
      {
        q: 'How do I draw a redaction box by hand?',
        a: 'Drag anywhere on the page preview — the black box you draw is added to the page you are viewing. Use the Previous / Next page buttons to move through the document and draw boxes on any page. Prefer exact numbers? Use the "Add redaction box" fields instead: X/Y start from the bottom-left of the page, in points (1 pt = 1/72 inch).',
      },
      {
        q: 'Will redacted pages look the same?',
        a: 'Yes, visually identical at reading zoom. Pages with redactions are flattened to images at about 144 DPI, which keeps text crisp for reading and printing. The trade-off of true redaction: on flattened pages the remaining text is no longer selectable, and file size may grow. Pages without redactions are kept exactly as they were.',
      },
      {
        q: 'Can I redact a password-protected PDF?',
        a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then redact that copy here.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Black Out Text in Your PDF?',
    description:
      'Free, no signup, no watermark. Find every match. Black out every box. See the count before you download. 100% browser-based.',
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
