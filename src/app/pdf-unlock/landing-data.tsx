'use client';

/**
 * Free PDF Unlock — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in PdfUnlockClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, final CTA → finalCta. Security/problems/free-forever
 * come from the PDF family boilerplate (engine facts: @cantoo/pdf-lib
 * decryption in browser, local download, no upload).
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
  Unlock,
  Key,
  MousePointerClick,
  FileDown,
  Briefcase,
  FileText,
  Smartphone,
  Globe,
  Lock,
  WifiOff,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

export const pdfUnlockLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <PdfToolHero title=... tagline=... />) ───
  heroTitle: 'Free PDF Unlock',
  heroDescription:
    'Remove a password from a PDF in your browser. Clear print, copy, and edit blocks. Type the password once if needed. 100% browser-based — your PDF and password never leave your device.',

  // ─── How it works (from old HOW_IT_WORKS) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Unlock a PDF in 3 Steps',
      description:
        'Upload the file, type the password if it is asked for, then download the unlocked PDF.',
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
        title: 'Type the Password (If Asked)',
        description:
          'For owner-password PDFs, no password is needed. For user-password PDFs, type the password — the tool decrypts the file with it.',
        icon: Key,
      },
      {
        num: '03',
        title: 'Unlock and Download',
        description:
          'Click "Unlock PDF". The tool decrypts the file and removes the encryption. Then click Download to save the unlocked PDF.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free PDF Unlock',
      description:
        'Remove restrictions, instant re-save, real privacy. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Fast Unlock',
        description:
          'Click "Unlock PDF" and the tool fully decrypts your file in seconds — RC4, AES-128 and AES-256 all supported. No waiting, no page reload, no queue.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your PDF and your password never leave your device. The decryption runs entirely inside your browser. No uploads, no tracking, no copies.',
        color: 'from-primary to-primary',
      },
      {
        icon: Unlock,
        title: 'Remove Restrictions',
        description:
          'Clear the print, copy, and edit blocks on an owner-password PDF. The decrypted file opens with no restrictions in any PDF viewer.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Key,
        title: 'Type the Password',
        description:
          'For user-password PDFs, type the password — the tool uses it to decrypt the streams for real. The download never asks for a password again.',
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
      title: 'Unlock PDFs for Every Job',
      description:
        'From forgotten passwords to old work files — clear restrictions the easy way.',
    },
    items: [
      {
        icon: Briefcase,
        title: 'Forgotten Owner Password',
        description:
          'You locked a PDF to stop edits, then forgot the owner password. Use this tool to clear the restriction so you can edit and print again.',
      },
      {
        icon: FileText,
        title: 'Old Work PDFs',
        description:
          'An old work PDF has a print block. Unlock it so you can print a clean copy for a meeting or a client. No re-buying the source file.',
      },
      {
        icon: Smartphone,
        title: 'Phone PDFs',
        description:
          'A PDF on your phone has copy disabled and you want to grab the text. Unlock it on the phone, then copy the text out.',
      },
      {
        icon: Key,
        title: 'Purchased E-Books',
        description:
          'A PDF e-book you bought has restrictions on copy. Unlock it (you have the right) so you can quote short parts in your notes.',
      },
      {
        icon: Globe,
        title: 'Web Forms',
        description:
          'A downloaded tax form PDF has fill-in fields blocked. Unlock it, fill the form in your reader, save and send.',
      },
      {
        icon: Unlock,
        title: 'Personal Files',
        description:
          'You made a PDF with a password a year ago and forgot it. Unlock the file to read your own notes without the password prompt every time.',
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
      'Fast Unlock',
      '100% Private',
      'Remove Restrictions',
      'Type the Password',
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
      description: 'Everything you need to know about unlocking PDF files.',
    },
    items: [
      {
        q: 'Is the PDF unlock tool free?',
        a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Unlock one PDF or a hundred — same free price forever.',
      },
      {
        q: 'How does the PDF unlock tool work?',
        a: 'The tool loads your PDF inside your browser using the @cantoo/pdf-lib fork of pdf-lib, which implements the standard PDF security handler. When you type the password, it decrypts the file’s encrypted streams for real (RC4, AES-128 and AES-256), then re-saves a clean copy with no /Encrypt dictionary. Nothing is sent to a server.',
      },
      {
        q: 'Is my PDF or my password uploaded to a server?',
        a: 'No. Your PDF and your password never leave your device. All decryption happens inside your browser. There is no upload, no server, no log of your password anywhere. 100% private.',
      },
      {
        q: 'What kinds of PDF passwords can this tool remove?',
        a: 'Both kinds. For owner-password PDFs (restrictions on print, copy, or edit) no password is needed — the tool decrypts with an empty user password. For user-password PDFs (a password required to open), type the password and the tool fully decrypts the streams. A wrong password is rejected with a clear error — never a broken file.',
      },
      {
        q: 'Do I need to type the password?',
        a: 'For owner-password PDFs (where you can open the file but cannot edit), no password is needed — just click Unlock. For user-password PDFs (where you need a password to open the file), type it in the password field and click Unlock. AES-256, AES-128 and RC4 encryption are all supported.',
      },
      {
        q: 'Is unlocking a PDF legal?',
        a: 'Yes, if you own the PDF or have the right to remove its password. You may need to unlock a PDF you forgot the password for, a PDF you bought and want to use on more devices, or a PDF you created. Do not use this tool to remove passwords from PDFs you do not have the right to unlock.',
      },
      {
        q: 'Why does my unlocked PDF still ask for a password?',
        a: 'It should not. The tool fully decrypts the file’s streams with the password you type and saves a clean copy without the /Encrypt dictionary. If you typed a wrong password, the tool tells you instead of producing a broken file. If a viewer still asks for a password, make sure you downloaded the newest output and re-run the unlock.',
      },
      {
        q: 'Will unlocking reduce PDF quality?',
        a: 'No. Unlocking is a structural change — the tool removes the /Encrypt dictionary from the PDF and re-saves. The visible content (text, images, fonts) stays exactly as it was. No re-render, no recompression, no quality loss.',
      },
    ],
  },

  // ─── Final CTA (title/description from the old final CTA) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Unlock Your PDF?',
    description:
      'Free, no signup, no watermark. Clear restrictions in seconds. 100% browser-based.',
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
