'use client';

/**
 * Barcode Verifier — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeVerifierClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate adapted to this tool's real engine
 * facts (ZXing decode + Canvas pixel analysis in the browser — no uploads).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client.
 * - formats / types / controls / compare: no equivalent old content.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an anchor button and real cross-tool link rows that
 *   LandingFinalCta data cannot express.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  ScanLine,
  Shield,
  Lock,
  Cpu,
  WifiOff,
  Gauge,
  Eye,
  Upload,
  ShoppingCart,
  Pill,
  Package,
  Building2,
  Hospital,
  Printer,
} from '@/components/shared/sprite-icons';

export const barcodeVerifierLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero-title section) ───
  heroTitle: 'Barcode Verifier — Soft-Verify Any Barcode',
  heroDescription:
    'Soft-verify barcode quality: check edge sharpness, modulation, defect rate, and quiet zones. Visual grading like a verifier wand.',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Three Steps to a Soft A–F Grade',
      description:
        'Upload an image, let ZXing decode it, and read the per-parameter breakdown — all inside your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your Barcode Image',
        description:
          'Drag-and-drop a PNG, JPG, WebP, GIF, or BMP image of a barcode, or click to select. The image is loaded locally — it never leaves your browser.',
        icon: Upload,
      },
      {
        num: '02',
        title: 'Decode + Analyze',
        description:
          'ZXing decodes the barcode (100+ formats supported). Canvas pixel analysis measures contrast, quiet zone, modulation, defects, and edge acuity from the actual image pixels.',
        icon: ScanLine,
      },
      {
        num: '03',
        title: 'Get Your Grade',
        description:
          'Soft A-F grade with per-parameter breakdown. Use this as a pre-print check before mass production — for ISO compliance audits, use a hardware verifier.',
        icon: Gauge,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Soft Barcode Verifier',
      description:
        'A 6-parameter soft grade, decoded via ZXing, analyzed via Canvas pixel analysis — free and private.',
    },
    items: [
      {
        icon: ScanLine,
        title: 'ZXing Decode',
        description:
          'Decodes 100+ barcode formats via the same ZXing engine used by our Barcode Scanner — Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code, GS1 DataBar, HIBC, and more.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Gauge,
        title: '6-Parameter Grade',
        description:
          'Soft grade A-F for Decode, Contrast, Quiet Zone, Modulation, Defects, and Edge Acuity. Overall grade is the minimum per-parameter grade (per ISO convention).',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Eye,
        title: 'Image Analysis Overlay',
        description:
          'Visualizes the analysis on your uploaded image — red bounding box around the detected barcode, green lines marking the quiet zones, yellow lines marking bar-space boundaries.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Shield,
        title: '100% Private + Soft',
        description:
          'Your image never leaves your browser — all analysis runs in JavaScript + Canvas. Clearly labeled as soft verification, not ISO 15415/15416 certified (which requires hardware).',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — adapted to the verifier's real
  //     engine: ZXing decode + Canvas pixel analysis, no uploads) ───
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
          'All verification happens in your browser with the ZXing engine and Canvas pixel analysis. No data is sent to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your images, codes, and results never leave your device. Nothing is stored, logged, or shared.',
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
          'Decoding, analysis, and grading run on your own device in real time — no queue, no waiting.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Soft-Verify Before You Mass-Print',
      description:
        'From retail packaging to pharma DSCSA, shipping labels to UDI medical-device codes — catch print-quality issues before they cost you a rejected batch.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Packaging',
        description:
          'Verify your EAN-13 / UPC-A barcodes meet the minimum quality grade required by major retailers (Walmart mandates grade C or better, Target mandates B).',
      },
      {
        icon: Pill,
        title: 'Pharmaceuticals',
        description:
          'Soft-verify Data Matrix codes for DSCSA and FMD compliance before releasing a batch. Pair with a hardware verifier for audit-grade certification.',
      },
      {
        icon: Package,
        title: 'Shipping Labels',
        description:
          'Verify SSCC-18 and Code 128 barcodes on shipping labels before mass-printing — catch quiet-zone or contrast issues before the carrier rejects them.',
      },
      {
        icon: Building2,
        title: 'Manufacturing',
        description:
          'Soft-verify parts-tracking barcodes (Data Matrix, Code 39) before applying them to production-line inventory. Avoid scan failures downstream.',
      },
      {
        icon: Hospital,
        title: 'Healthcare UDI',
        description:
          'Soft-verify GS1 DataMatrix UDI labels for medical devices — catch print-quality issues before they cause scan failures at the point of care.',
      },
      {
        icon: Printer,
        title: 'Print Pre-Flight',
        description:
          'Use as a pre-flight check before mass-printing barcode labels. Catch low contrast, narrow quiet zones, or barcode defects before committing to a print run.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate) ───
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
          'This tool encodes everything locally in your browser — your data never leaves your device, and every feature is free.',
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
          'Export crisp, high-resolution codes in PNG, SVG, and more — no watermarks, no resolution caps.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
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
      'ZXing decode — 100+ formats',
      '6-parameter soft A-F grade',
      'Image analysis overlay',
      '100% private — nothing leaves your device',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'ZXing and Canvas pixel analysis run inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the soft barcode verifier.',
    },
    items: [
      {
        q: 'Is the barcode verifier free?',
        a: 'Yes. No API key, no credit card. Verify unlimited barcode images free forever.',
      },
      {
        q: 'What is ISO 15415 / 15416 verification?',
        a: 'ISO/IEC 15415 (for 2D barcodes like Data Matrix and QR) and ISO/IEC 15416 (for 1D barcodes like Code 128 and EAN-13) are the international standards for barcode print-quality verification. They require a calibrated hardware verifier with controlled 45° lighting, specific aperture, and specific distance.',
      },
      {
        q: 'Is this tool ISO-certified?',
        a: 'NO. This tool performs SOFT verification — it analyzes the image using ZXing (decode) + Canvas pixel analysis (contrast, quiet zone, modulation, defects, edge acuity) and produces a soft A-F grade. For ISO compliance audits, you MUST use a hardware verifier (e.g., Axicon 7015, Cognex 5300).',
      },
      {
        q: 'How accurate is the soft verification?',
        a: 'Soft verification catches most common print-quality issues (low contrast, narrow quiet zone, modulation problems) but does NOT replace a hardware verifier for compliance audits. Use this tool as a pre-print check; use a hardware verifier for audits.',
      },
      {
        q: 'What parameters are graded?',
        a: '6 parameters: Decode (did ZXing decode it?), Contrast (bar-space luminance difference), Quiet Zone (empty space on either side), Modulation (min bar/space difference), Defects (extra marks/voids), Edge Acuity (transition sharpness). Overall grade = minimum per-parameter grade.',
      },
      {
        q: 'What image formats are supported?',
        a: 'PNG, JPG, WebP, GIF, BMP. Recommended: high-resolution (≥ 300 DPI equivalent), even lighting, no skew, no motion blur. Low-quality images will get lower grades.',
      },
      {
        q: 'Is my image private?',
        a: 'Yes. The image never leaves your browser. All decode (ZXing) and pixel analysis (Canvas getImageData) runs in JavaScript on your device — no upload, no server, no logging.',
      },
      {
        q: 'What grade do I need to pass?',
        a: 'Most major retailers mandate grade C or better (Walmart, Target, Costco). Aerospace (ATA Spec 2000) mandates B. Pharmaceutical DSCSA mandates B. For your specific requirement, check with your retailer or industry body.',
      },
    ],
  },
};
