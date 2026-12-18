'use client';

/**
 * PDF Protect — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfProtectClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: in-browser AES-256
 * encryption via the @cantoo/pdf-lib fork, local download, no upload).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the existing <ToolDemoImage> node is passed via the demoImage prop.
 * - formats: the engine has exactly ONE output format (a password-protected
 *   .pdf download), already covered in steps/features/final CTA.
 * - types / controls / compare: the old page had no equivalent content.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  Key,
  Lock,
  FileText,
  Globe,
  Briefcase,
  Smartphone,
  MousePointerClick,
  FileDown,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfProtectLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Free PDF Password Protect',
  heroDescription:
    'Add a password to any PDF in your browser. Set a user password to open the file or an owner password to lock changes. 100% browser-based — your PDF and password never leave your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Protect a PDF in 3 Steps',
      description:
        'Upload a PDF, type a password, and download the encrypted file — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your PDF',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Type a Password',
        description:
          'Type a strong password twice (to confirm). Optionally set a separate owner password that gates permission changes.',
        icon: Key,
      },
      {
        num: '03',
        title: 'Protect and Download',
        description:
          'Click "Protect PDF". The tool encrypts the file with AES-256 and verifies the encryption. Then click Download to save the protected PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Password Protect',
      description:
        'User and owner password, instant re-save, real privacy. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Real AES-256 Encryption',
        description:
          'Click "Protect PDF" and the tool applies true 256-bit AES encryption — the strongest cipher the PDF standard recommends. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and your password never leave your device. The encryption runs entirely inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Key,
        title: 'User + Owner Password',
        description:
          'Set a user password to require it on open. Set an optional owner password to lock permission changes (print, copy, edit).',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Lock,
        title: 'Restrict Actions',
        description:
          'Block printing, block copying text, block editing the file. The standard PDF security handler enforces every checkbox you pick.',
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
      title: 'Protect PDFs for Every Job',
      description:
        'From work contracts to private notes — lock your PDF the easy way.',
    },
    items: [
      {
        icon: Briefcase,
        title: 'Work Contracts',
        description:
          'Add a password to a contract PDF before you send it to a client. Only the right person can open and read it.',
      },
      {
        icon: FileText,
        title: 'Sensitive Reports',
        description:
          'A financial or medical report needs a password before you share it. Lock it down so only the named person can open it.',
      },
      {
        icon: Smartphone,
        title: 'Phone Scans',
        description:
          'A scan of an ID card, a passport, or a tax form needs a password before it goes into cloud storage. Lock it on your phone.',
      },
      {
        icon: Key,
        title: 'Legal Documents',
        description:
          'A will, a power of attorney, or a deed needs a password before you email it. Only the named reader can open the file.',
      },
      {
        icon: Globe,
        title: 'Client Portals',
        description:
          'Upload a password-protected PDF to a portal or shared drive. Only people with the password can read what is inside.',
      },
      {
        icon: Lock,
        title: 'Private Notes',
        description:
          'Personal notes or a private journal saved as a PDF can be locked with a password so no one else can read them.',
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
      'Real AES-256 Encryption',
      '100% Private',
      'User + Owner Password',
      'Restrict Actions',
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
      description: 'Everything you need to know about protecting PDF files with a password.',
    },
    items: [
      {
        q: 'Is the PDF password protect tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Protect one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF password protect tool work?',
        a: 'The tool loads your PDF inside your browser and applies true AES-256 encryption (revision 6 — the cipher the PDF standard ISO 32000-2 recommends) using the @cantoo/pdf-lib fork of pdf-lib. It then verifies the output really carries an /Encrypt dictionary before reporting success. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF or my password uploaded to a server?',
        a: 'No. Your PDF and your password never leave your device. All processing happens inside your browser. There is no upload, no server, no log of your password anywhere. 100% private.',
      },
      {
        q: 'What is the difference between a user password and an owner password?',
        a: 'A user password (open password) is required to open and view the PDF. An owner password (permissions password) is required to change the restrictions (print, copy, edit). The main password field sets the user password; the optional owner password field sets the permissions password — leave it empty and the same password covers both.',
      },
      {
        q: 'Can this tool really encrypt my PDF?',
        a: 'Yes. The tool applies real 256-bit AES encryption entirely in your browser. The downloaded file asks for the password in any PDF viewer before it opens, and the permission checkboxes (print, copy, edit) are enforced by the standard PDF security handler.',
      },
      {
        q: 'What if I forget the password?',
        a: 'There is no way to recover a forgotten password from a truly-encrypted PDF. The tool does not store your password anywhere. Keep your password in a safe place (a password manager is best). If you still have the file open in the tool, protect a new copy with a password you will remember.',
      },
      {
        q: 'Can I remove a password from a PDF later?',
        a: 'Yes. Open the file with its password and use our PDF Unlock tool: type the password once and it saves a decrypted copy with the encryption removed.',
      },
      {
        q: 'Will the password protection reduce PDF quality?',
        a: 'No. Encryption wraps the file — it does not touch the visible content. Text, images and fonts stay exactly as they were. No re-render, no recompression, no quality loss.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA; badges from boilerplate) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Protect Your PDF?',
    description:
      'Free, no signup, no watermark. User and owner password. 100% browser-based.',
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
