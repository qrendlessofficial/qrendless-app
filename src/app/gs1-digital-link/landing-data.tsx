'use client';

/**
 * GS1 Digital Link — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in GS1DigitalLinkClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, SECTION 1 hero title/tagline → hero. Security/problems/
 * free-forever come from the barcode family boilerplate (engine facts — this
 * tool renders QR codes with the qrcode JavaScript library, so the bwip-js/
 * ZXing mention is swapped for the tool's real engine).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the real illustration is a 1344×768 landscape webp rendered by
 *   the existing <section> in the client, passed through as the demoImage node.
 * - formats / types / controls / compare: the 30+ Application Identifiers are
 *   already visible in the tool's live AI selectors and covered in features,
 *   steps and FAQ; the engine catalogs carry no per-card landing copy.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Open the Generator" anchor and real link rows
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Database,
  Calendar,
  Shield,
  Tag,
  Plus,
  Download,
  ShoppingCart,
  Pill,
  Package,
  Building2,
  Recycle,
  BookOpen,
  WifiOff,
  Lock,
  Cpu,
} from '@/components/shared/sprite-icons';

export const gs1DigitalLinkLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old SECTION 1 <h1> + tagline) ───
  heroTitle: 'GS1 Digital Link',
  heroDescription:
    'Encode GTIN, batch, expiry, serial, and other GS1 Application Identifiers as a Digital Link URL. Render as a QR code ready for retail checkout.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a GS1 Digital Link QR Code',
      description:
        'Pick your primary AI, add secondary AIs, copy the URL or download the QR. The whole flow takes 30 seconds.',
    },
    items: [
      {
        num: '01',
        title: 'Pick Your Primary AI',
        description:
          'Choose the primary identifier (typically 01 = GTIN for retail products, 00 = SSCC for shipping containers). Enter the value — the tool validates the check digit (mod-10 algorithm).',
        icon: Tag,
      },
      {
        num: '02',
        title: 'Add Secondary AIs',
        description:
          'Add batch (10), expiry date (17), serial number (21), production date (11), or any of 30+ GS1 Application Identifiers. Each AI has format validation (date format YYMMDD, GLN format 13 digits, etc.).',
        icon: Plus,
      },
      {
        num: '03',
        title: 'Copy URL or Download QR',
        description:
          'The GS1 Digital Link URL appears live. Copy the URL, download the QR PNG, or copy a full HTML embed snippet with the QR as a data URI.',
        icon: Download,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best GS1 Digital Link Generator',
      description:
        'Real GS1 spec compliance, real-time QR rendering, 30+ Application Identifiers, and client-side privacy. Sunrise 2027 ready.',
    },
    items: [
      {
        icon: Zap,
        title: 'Live URL + QR',
        description:
          'Type your GTIN and batch — see the GS1 Digital Link URL update instantly, plus a rendered QR code preview using the qrcode library. No submit button, no waiting.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Database,
        title: '30+ Application Identifiers',
        description:
          'All primary AIs (01/8006/8013/8017/8018/255/00) plus 30+ secondary AIs (batch 10, expiry 17, serial 21, location 414, etc.) supported. Each AI has format validation.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Calendar,
        title: 'Sunrise 2027 Ready',
        description:
          "GS1's Sunrise 2027 initiative mandates 2D codes (QR or Data Matrix) at retail checkout by 2027. The GS1 Digital Link is the URL structure that powers these codes — get ready now.",
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: 'Private',
        description:
          'All URL generation and QR rendering runs in your browser. Your GTIN, batch, serial, and expiry never leave your device — no server, no logging, no tracking.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — engine adapted to this tool) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Your Data Never Leaves Your Device',
      description:
        'No server uploads. No cloud processing. No data collection. Everything runs locally in your browser.',
    },
    items: [
      {
        icon: Shield,
        title: '100% Browser-Based',
        description:
          'All URL building and QR rendering happens in your browser with the qrcode JavaScript library. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your codes, texts, and results never leave your device. Nothing is stored, logged, or shared.',
      },
      {
        icon: WifiOff,
        title: 'Works Offline',
        description:
          'Once the page has loaded, the tool keeps working even without an internet connection.',
      },
      {
        icon: Cpu,
        title: 'Instant Local Processing',
        description:
          'URL building, validation, and QR export run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'GS1 Digital Link for Every Industry',
      description:
        'From retail checkout to pharmaceutical track-and-trace, supply-chain traceability to product recalls — the GS1 Digital Link is the foundation of Sunrise 2027.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Products',
        description:
          'Generate QR codes that scan at checkout and link to product information, allergens, and recycling instructions. Sunrise 2027 retail compliance.',
      },
      {
        icon: Pill,
        title: 'Pharmaceuticals',
        description:
          'Encode GTIN + batch + expiry + serial in one QR code for DSCSA and FMD compliance. Track-and-trace ready.',
      },
      {
        icon: Package,
        title: 'Logistics & Shipping',
        description:
          'Use primary AI 00 (SSCC) for pallets and containers. Add AI 414 (location GLN) for source/destination tracking.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Encode production date (11), lot/batch (10), and serial (21) on every part. Track every unit through the supply chain.',
      },
      {
        icon: Recycle,
        title: 'Sustainability',
        description:
          'Link to recycling instructions, carbon footprint data, and EPR (Extended Producer Responsibility) compliance info via the digital link.',
      },
      {
        icon: BookOpen,
        title: 'Product Recalls',
        description:
          'Encode GTIN + batch + serial so consumers can scan and check if their product is affected by a recall. Sunrise 2027 enables point-of-sale recall checks.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; QR PNG export is real) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Every Barcode-Tool Headache — Fixed',
      description:
        'Real problems people have with online barcode tools, and exactly how this tool solves each one.',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    },
    items: [
      {
        problem:
          'Most barcode generators upload your data to a server and stamp watermarks or sign-up walls on results.',
        solution:
          'This tool builds URLs and QR codes locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Free generators export tiny, low-resolution images that fail to scan or print cleanly.',
        solution:
          'Download the QR as a crisp, high-resolution PNG — no watermarks, no resolution caps.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (boilerplate items = old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Live URL + QR',
      '30+ Application Identifiers',
      'Sunrise 2027 Ready',
      'Private',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The URL math and QR rendering run inside your browser with the qrcode library, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Common Questions',
      description: 'Everything you need to know about the GS1 Digital Link.',
    },
    items: [
      {
        q: 'Is the GS1 Digital Link generator free?',
        a: 'Yes. No API key, no credit card. Generate unlimited GS1 Digital Link URLs for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there are no server costs to recoup.',
      },
      {
        q: 'What is the GS1 Digital Link?',
        a: 'The GS1 Digital Link is a URL structure (published in the GS1 General Specifications) that encodes GS1 identification keys — GTIN, batch, expiry, serial, location — as path components. The format is https://id.gs1.org/{AI}/{value}/{AI}/{value}/... — for example https://id.gs1.org/01/01234567890128/10/ABC123/17/251231 encodes a GTIN (AI 01), a batch (AI 10), and an expiration date (AI 17). It allows any 2D code (QR, Data Matrix) to carry structured GS1 data and link to online resources.',
      },
      {
        q: 'What is Sunrise 2027?',
        a: "GS1's Sunrise 2027 initiative mandates that retailers worldwide accept 2D codes (QR or Data Matrix) at point-of-sale by 2027, replacing the linear barcode on product packaging. The GS1 Digital Link is the URL structure that powers these 2D codes — the same QR code that scans at checkout can also link to product information, allergens, recall notices, and recycling instructions when scanned by a smartphone.",
      },
      {
        q: 'What is an Application Identifier (AI)?',
        a: 'An Application Identifier is a 2-4 digit prefix that tells scanners what kind of data follows. AI 01 = GTIN (Global Trade Item Number), AI 10 = Batch or lot number, AI 17 = Expiration date, AI 21 = Serial number, AI 00 = SSCC (Serial Shipping Container Code), AI 414 = Identification of a physical location (GLN), and so on. There are 30+ AIs in the GS1 system — every AI has its own format rules (digit count, character set, date format YYMMDD, etc.).',
      },
      {
        q: "What's the difference between id.gs1.org and a custom domain?",
        a: 'id.gs1.org is the canonical GS1 resolver — any GS1 Digital Link URL starting with id.gs1.org will resolve through GS1\'s official service. You can also use your own domain (e.g., yourbrand.com/01/.../10/.../17/...) and host a resolver — this is called "GS1 Digital Link resolver hosting" and gives you full control over the landing page experience. Many brands use their own domain so the consumer sees a branded URL when they scan the QR code.',
      },
      {
        q: 'Does the QR code work at retail checkout?',
        a: "Yes — if the GTIN encoded is a valid, registered GTIN-13 or GTIN-14 and the retailer's scanner supports GS1 Digital Link (which is the Sunrise 2027 mandate), the QR code will scan and the GTIN will be sent to the POS exactly like a linear barcode. The scanner reads the URL, parses the /01/{GTIN}/ path component, and sends it as a GTIN to the point-of-sale system. The other AIs (batch, expiry, serial) travel with the code for traceability and consumer scanning.",
      },
      {
        q: 'Is my GTIN and batch data private?',
        a: 'Yes. All URL generation and QR rendering runs in your browser. Your GTIN, batch, serial, and expiry never leave your device — no server, no logging, no tracking. The QR code is rendered locally by the qrcode JavaScript library; the URL is computed locally from the AI values you enter. You can use this tool offline once the page has loaded.',
      },
      {
        q: 'How accurate is the URL format?',
        a: '100%. The URL structure follows the GS1 Digital Link standard (gs1.org/standards/digital-link) verbatim. Every AI code, value format, and ordering rule is per the published spec. The tool also validates the GTIN check digit (mod-10 algorithm), the SSCC check digit, the date AIs (11/12/13/15/16/17/7003 must be YYMMDD or YYMMDDHHMM), and the GLN AIs (410-417 must be 13 digits with a valid check digit) before accepting the input.',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Open the Generator" anchor + real link rows
  //     that cannot be expressed in LandingFinalCta data).
};
