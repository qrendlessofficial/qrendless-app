'use client';

/**
 * PDF Compare — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfCompareClient.tsx:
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
  GitCompareArrows,
  FileDiff,
  Shield,
  FileDown,
  FileCheck2,
  Briefcase,
  Scale,
  Search,
  Smartphone,
  MousePointerClick,
  CheckCircle2,
  Lock,
  WifiOff,
  Zap,
} from '@/components/shared/sprite-icons';

export const pdfCompareLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'PDF Compare',
  heroDescription:
    'Upload two PDFs and see the text differences side by side. Green = added, red = removed, gray = unchanged. Download the report as HTML. 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Compare Two PDFs in 3 Steps',
      description:
        'Drop the original and the modified PDF, click Compare, and read the color-coded diff.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Two PDFs',
        description:
          'Drop the original in the left box and the modified in the right box. Both stay on your device. Either order works — green = added in the modified version.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Click Compare',
        description:
          'The tool extracts text from every page of both PDFs using pdf.js, then runs a line-level LCS diff to find every added, removed, and unchanged line.',
        icon: Search,
      },
      {
        num: '03',
        title: 'Read the Diff, Download',
        description:
          'See the color-coded diff and the counts of added, removed, and unchanged lines. Click Download to save the full report as an HTML file.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free PDF Compare Tool',
      description:
        'Side-by-side diff, color-coded lines, downloadable report. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: GitCompareArrows,
        title: 'See Every Change',
        description:
          'Upload two PDFs. The tool finds every line that was added, removed, or kept the same. A clean, easy-to-read list of changes.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: FileDiff,
        title: 'Color-Coded Diff',
        description:
          'Green = added lines. Red = removed lines. Gray = unchanged lines. Spot what changed at a glance, no reading every word twice.',
        color: 'from-primary to-primary',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Both PDFs stay on your device. pdf.js extracts the text, a simple LCS diff finds the changes — all inside your browser. No uploads, no tracking.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: FileDown,
        title: 'Download Report',
        description:
          'Click Download and get a single HTML file with the full diff report. Send it to a teammate, attach it to a ticket, or save it for your records.',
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
      title: 'Compare PDFs for Every Job',
      description:
        'From contract edits to version compare — see every change at a glance.',
    },
    items: [
      {
        icon: FileCheck2,
        title: 'Contract Edits',
        description:
          'See exactly which lines your client or vendor changed in a contract. Spot added clauses, removed terms, or small word swaps before you sign.',
      },
      {
        icon: Briefcase,
        title: 'Version Compare',
        description:
          'Compare version 1 and version 2 of a report or proposal. See what was added, what was cut, and what stayed the same.',
      },
      {
        icon: Scale,
        title: 'Legal Review',
        description:
          'Lawyers and paralegals can compare two drafts of a brief or motion. Catch every change between revisions without reading line by line.',
      },
      {
        icon: Search,
        title: 'Audit Trails',
        description:
          'See what changed between an old and a new policy, manual, or process document. Highlight every edit at a glance.',
      },
      {
        icon: FileDiff,
        title: 'Pull-Request Style',
        description:
          'Treat two PDFs like a pull request. The diff shows what was added (green) and what was removed (red) — same idea as git diff for code.',
      },
      {
        icon: Smartphone,
        title: 'On the Go',
        description:
          'Works on any phone, tablet, or laptop. Compare two PDFs right from your browser — no install, no app, no signup.',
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
      'See Every Change',
      'Color-Coded Diff',
      '100% Private',
      'Download Report',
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
      description: 'Everything you need to know about comparing two PDFs.',
    },
    items: [
      {
        q: 'Is the PDF compare tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compare one pair of PDFs or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF compare tool work?',
        a: 'The tool loads both PDFs inside your browser using pdf.js. It extracts the text from every page in reading order. Then it runs a simple LCS (longest common subsequence) line diff between the original and the modified version. Added lines are shown in green, removed lines in red, and unchanged lines in gray. You can download the result as a single HTML file. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF uploaded to a server?',
        a: 'No. Your PDFs never leave your device. All text extraction and diffing happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
      {
        q: 'Does the tool compare visual layout or images?',
        a: 'No. This tool compares text content only, not visual layout or images. If you move a paragraph, change a font, or swap an image, the text may be the same so the diff may show no changes. For a visual pixel-diff, use a dedicated image-compare tool on rendered page images.',
      },
      {
        q: 'What is LCS diff?',
        a: 'LCS stands for Longest Common Subsequence. It is a simple algorithm that finds the longest run of lines that are the same in both versions, then marks the rest as added or removed. The result is a clean, easy-to-read list of changes. It is the same idea used by most text-diff tools.',
      },
      {
        q: 'What happens if the two PDFs have different page counts?',
        a: 'The tool compares all the text from both PDFs. Lines that only appear in the longer PDF are shown as added (green). The tool shows the total count of added, removed, and unchanged lines so you can see at a glance how different the two files are.',
      },
      {
        q: 'Can I compare scanned PDFs?',
        a: 'No. Scanned PDFs are images, not text. This tool reads the text layer inside real PDFs. If a PDF is just photos of pages, the text layer is empty and the diff will be empty. Run an OCR tool first to add a text layer, then use this compare tool.',
      },
      {
        q: 'Will the diff match my exact words?',
        a: 'Usually yes. The tool rebuilds lines from the PDF text in reading order. If a PDF has unusual text spacing, very wide columns, or strange font metrics, two words on the same visual line may split into two diff lines. The result is still useful for spotting changes — it just may not be pixel-perfect.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Compare Two PDFs?',
    description:
      'Free, no signup, no watermark. Side-by-side diff. Color-coded lines. Downloadable report. 100% browser-based.',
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
