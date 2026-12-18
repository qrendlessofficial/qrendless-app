'use client';

/**
 * Barcode Scanner — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeScannerClient.tsx:
 * MARKETING_HOW_IT_WORKS → steps, RETAIL_FEATURES → features, SCAN_MODES → types
 * (the old per-mode chips are preserved as the "When to use" line), the
 * FormatsSection cards → formats, SecuritySection → security (real engine facts,
 * kept 1:1), USE_CASES → useCases, FAQ_ITEMS → faq. The compact scanner hero's
 * old CTA copy supplies the hero description. Problems solved come from the
 * barcode family boilerplate (ZXing engine facts).
 *
 * Sections omitted (kept as untouched JSX passthroughs or no real content):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client.
 * - controls / compare: no equivalent old content.
 * - freeForever: the old "Free vs Paid" table + Free Forever Guarantee card are
 *   kept as live JSX (FreeFeaturesSection) — richer than a data mapping and
 *   kept 1:1.
 * - finalCta: the old CTA section is kept as JSX (cross-tool links +
 *   link rows that LandingFinalCta data cannot express).
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Upload,
  Zap,
  Copy,
  Camera,
  Link2,
  Keyboard,
  Barcode,
  Boxes,
  Lock,
  Shield,
  Usb,
  Volume2,
  Layers,
  Repeat,
  FileSpreadsheet,
  Search,
  ShoppingCart,
  Warehouse,
  BookOpen,
  HeartPulse,
  Truck,
  Ticket,
} from '@/components/shared/sprite-icons';

export const barcodeScannerLanding: ToolLandingData = {
  // ─── SEO hero (the old page had a compact tool hero; the visible "Barcode
  //     Scanner" h1 stays in place, so this block uses the page's SEO title
  //     text and the old final-CTA description 1:1) ───
  heroTitle: 'Free Barcode Scanner Online — Camera, Upload, URL',
  heroDescription:
    'Scan from camera, upload 100+ images, paste remote URLs, or fire a USB scanner — all 13+ barcode formats, retail duplicate counting, beep on scan, and CSV export.',

  // ─── How it works (from old MARKETING_HOW_IT_WORKS 1:1) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Decode Any Barcode in 3 Steps',
      description:
        'Upload an image, point your camera, paste a URL, or fire a USB scanner — instant in-browser decode, then copy or export the results. The fastest free barcode scanner online.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Image, Point Camera, or Paste URL',
        description:
          'Drag and drop barcode images into the upload zone, switch to the live camera tab to point at any 1D or 2D barcode, paste remote image URLs for batch fetch-and-decode, or fire up keyboard mode for a physical USB / Bluetooth HID scanner. No format selection needed — the engine auto-detects every supported symbology.',
        icon: Upload,
        details: [
          'Drag & drop 100+ images',
          'Live camera scanning',
          'Paste URL batch mode',
          'Physical USB / Bluetooth scanner',
        ],
      },
      {
        num: '02',
        title: 'Instant Browser-Side Decode',
        description:
          'ZXing BrowserMultiFormatReader decodes your barcode entirely in the browser using WebAssembly — no server round-trip, no API key, no rate limit. Retail-grade deduplication collapses repeat scans of the same code, and an optional beep (Web Audio API) confirms each new successful read.',
        icon: Zap,
        details: [
          'ZXing WASM engine',
          'No server uploads',
          'Retail duplicate counting',
          'Optional sound beep',
        ],
      },
      {
        num: '03',
        title: 'Copy, Export CSV, or Lookup',
        description:
          'Every decoded barcode is shown with its format (Code128, EAN-13, Data Matrix, PDF417, …). Copy the raw value to your clipboard with one click, export the entire scan history to a UTF-8 BOM CSV for Excel / Google Sheets, or paste it into a barcode lookup engine to identify the product.',
        icon: Copy,
        details: [
          'One-click copy',
          'CSV export for Excel / Sheets',
          'Format-aware results',
          'Barcode lookup ready',
        ],
      },
    ],
  },

  // ─── Feature spotlights (from old RETAIL_FEATURES 1:1) ───
  features: {
    header: {
      badge: 'Retail & Warehouse',
      title: 'Built for POS, Inventory & Cycle Counts',
      description:
        'Retail-grade features that match a dedicated handheld scanner: toggleable sound beep, duplicate counting, continuous scanning, USB / Bluetooth HID support, and CSV export that drops straight into your WMS.',
    },
    items: [
      {
        icon: Volume2,
        title: 'Sound Beep (Toggle On)',
        description:
          "Toggle the beep on the hero bar — every new successful scan emits a crisp A5 (880 Hz) retail beep via the Web Audio API. Off by default so you can scan silently in libraries or meetings; one tap turns it back on for warehouse and POS workflows.",
      },
      {
        icon: Layers,
        title: 'Duplicate Counting',
        description:
          "Scanning the same barcode twice doesn't duplicate rows — it increments a ×N counter on the existing entry. Perfect for retail cycle counts: scan the same SKU ten times and you'll see one row with ×10 instead of ten identical rows cluttering your results.",
      },
      {
        icon: Repeat,
        title: 'Continuous Scanning',
        description:
          'Camera mode runs continuous decoding with an 800 ms cooldown between identical reads. Walk the warehouse aisle and pull the trigger (or hold the camera) on every shelf — each unique barcode is captured without manual restart, and identical codes are throttled to avoid duplicates.',
      },
      {
        icon: Keyboard,
        title: 'Physical Scanner Support',
        description:
          'The dedicated Keyboard tab accepts input from any USB or Bluetooth HID barcode scanner (Honeywell Voyager, Zebra DS2208, Datalogic QuickScan, etc.). Pull the trigger, the captured text streams into the hidden input, and on Enter the value lands in your results instantly.',
      },
      {
        icon: FileSpreadsheet,
        title: 'CSV Export for Excel / Sheets',
        description:
          'Export every scanned barcode to a CSV file (filename, format, decoded text, count, status) with UTF-8 BOM encoding so Excel and Google Sheets open it without garbled characters. Drop straight into your inventory spreadsheet, WMS, or ERP import pipeline.',
      },
      {
        icon: Search,
        title: 'Barcode Lookup Ready',
        description:
          'Every decoded barcode value is shown in monospace and one click away from being copied. Paste the GTIN / EAN-13 / UPC-A into Google Shopping, Amazon, Barcode Lookup, or your internal PIM to instantly identify the product, fetch pricing, or verify shelf placement.',
      },
    ],
  },

  // ─── Supported formats (from old FormatsSection cards 1:1) ───
  formats: {
    header: {
      badge: 'Supported Formats',
      title: '13+ Barcode Formats Auto-Detected',
      description:
        'From Code128 reader to EAN-13 scanner, from Data Matrix decoder to PDF417 — every common 1D and 2D symbology is recognized with no manual format selection. Auto-detection — no format selection needed, just scan and decode.',
    },
    items: [
      {
        icon: Barcode,
        name: '2D Symbologies',
        label: '2D',
        description: 'QR Code · Data Matrix · Aztec · PDF417',
      },
      {
        icon: Barcode,
        name: '1D Symbologies',
        label: '1D',
        description:
          'Code128 · Code39 · Code93 · EAN-13 · EAN-8 · UPC-A · UPC-E · ITF · Codabar',
      },
      {
        icon: Boxes,
        name: '13+ More',
        label: 'Extra',
        description:
          'GS1-128 (EAN-128) · GS1 DataBar · RSS-14 · RSS Expanded · MSI Plessey · Pharmacode · Code 11 · Code 32 · Telepen · Patch Code · Matrix 2 of 5 · Industrial 2 of 5 · IATA 2 of 5',
      },
    ],
  },

  // ─── Scan modes (from old SCAN_MODES 1:1; the old chips are kept as the
  //     "When to use" line) ───
  types: {
    header: {
      badge: 'Scan Modes',
      title: '4 Ways to Scan Barcodes',
      description:
        'Camera live scanning, 100+ image bulk upload, paste URL fetch-and-decode, and USB / Bluetooth keyboard scanner support — every workflow in one free tool.',
    },
    items: [
      {
        icon: Camera,
        title: 'Camera Mode — Live Barcode Scanner',
        description:
          'Point your device camera at any 1D or 2D barcode for continuous real-time scanning. A corner-accented reticle with an animated scan line guides framing, LIVE and READY badges confirm active capture, and the retail deduplication logic keeps your result list clean while still counting repeat scans of the same code.',
        when: '30fps Live · Reticle Overlay · Beep on New Scan',
      },
      {
        icon: Upload,
        title: 'Upload Mode — Bulk Image Decode',
        description:
          'Drag and drop or click to select 100+ barcode images at once. PNG, JPG, WebP, GIF, and BMP are all supported. Each image is decoded sequentially with per-file status (pending / success / error) shown in the results grid — perfect for inventory counts and warehouse batch scanning.',
        when: '100+ Files · 5 Image Formats · Sequential Batch',
      },
      {
        icon: Link2,
        title: 'Paste URL Mode — Fetch & Decode',
        description:
          'Paste one or more remote image URLs (one per line) and the scanner fetches each CORS-enabled image, decodes the barcode, and lists results. Great for scanning barcodes hosted on product pages, S3 buckets, or CDN URLs without downloading anything first.',
        when: 'Multi-URL · CORS Fetch · Remote Decode',
      },
      {
        icon: Keyboard,
        title: 'Keyboard Scanner — USB / Bluetooth HID',
        description:
          "Connect any USB or Bluetooth barcode scanner that emulates a keyboard (Honeywell, Zebra, Datalogic, Netum, NADAMOB, etc.). The keyboard tab captures the scanner's output, triggers on Enter, and logs the decoded barcode to results instantly — no driver or native app needed.",
        when: 'USB HID · Bluetooth HID · Trigger on Enter',
      },
    ],
  },

  // ─── Security (from old SecuritySection 1:1 — real engine facts) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Zero Server Uploads',
      description:
        'Every barcode is decoded locally in your browser using WebAssembly. No images are uploaded to any server, no decoded text is logged anywhere, no cookies, no tracking. Your data never leaves your device.',
    },
    items: [
      {
        icon: Lock,
        title: 'Zero Uploads',
        description:
          'Barcode images and decoded text never leave your browser. No server round-trip, no API call, no log line on any backend.',
      },
      {
        icon: Shield,
        title: 'No Tracking',
        description:
          'No analytics on scanned values, no cookies, no fingerprinting of barcodes. HIPAA- and GDPR-friendly because there is no data to leak.',
      },
      {
        icon: Usb,
        title: 'Works Offline',
        description:
          'Once the page is loaded, the scanner works with no internet connection. Decoding runs entirely in WebAssembly on your device CPU.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Barcode Scanner for Every Industry',
      description:
        'From retail checkout to hospital pharma labels — one free tool covers every barcode scanning workflow in retail, warehouse, library, healthcare, shipping, and events.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail & Shopping Malls',
        description:
          'Scan EAN-13, UPC-A, and UPC-E product barcodes at point of sale or during cycle counts. Use the keyboard tab with a Honeywell or Zebra handheld scanner for high-throughput checkout and inventory audits without buying a dedicated POS terminal.',
      },
      {
        icon: Warehouse,
        title: 'Warehouse & Inventory',
        description:
          'Bulk-scan 100+ Code128 / GS1-128 / ITF carton labels in one upload. Continuous camera mode with the beep on gives audible confirmation for each pick. CSV export drops straight into your WMS (SAP, NetSuite, Fishbowl) for stock reconciliation.',
      },
      {
        icon: BookOpen,
        title: 'Libraries & Book Stores',
        description:
          'Codabar is the de-facto library barcode — scan book covers, member cards, and ISBN labels (EAN-13 starting with 978/979). Continuous mode with duplicate counting makes checkout and returns fast, and CSV exports feed your ILS (Koha, Evergreen, Sierra).',
      },
      {
        icon: HeartPulse,
        title: 'Healthcare & Pharma',
        description:
          'Decode Data Matrix HIBC and GS1 GTIN codes on medication blister packs, vials, and surgical instruments. The browser-based scanner keeps PHI on-device — no scanned drug data ever leaves the workstation, satisfying HIPAA-safe workflows.',
      },
      {
        icon: Truck,
        title: 'Shipping & Logistics',
        description:
          'Scan PDF417 shipping labels, Code128 tracking numbers, and GS1-128 SSCC pallet labels. Paste tracking URLs from carrier APIs to bulk-decode consignment numbers, then export CSV for customs paperwork and last-mile delivery manifests.',
      },
      {
        icon: Ticket,
        title: 'Events & Tickets',
        description:
          'Read PDF417 and Aztec codes on boarding passes, concert wristbands, and event tickets. Live camera mode with bounding-box reticle verifies each attendee in real time, and the duplicate counter flags fraudulent re-entries instantly at the gate.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate — ZXing engine facts) ───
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

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description:
        'Quick answers to the most common questions about this free online barcode decoder.',
    },
    items: [
      {
        q: 'Is the barcode scanner free?',
        a: 'Yes — every feature is free forever. No API key, no credit card, no usage cap. Camera scanning, 100+ image bulk upload, URL fetch-and-decode, USB / Bluetooth keyboard scanner mode, retail duplicate counting, beep toggle, and CSV export are all included at zero cost.',
      },
      {
        q: 'How do I scan a barcode from an image?',
        a: 'Open the Upload tab, drag and drop your barcode image (PNG, JPG, WebP, GIF, or BMP) onto the dashed drop zone, or click to select from your device. The image is decoded instantly in your browser using the ZXing BrowserMultiFormatReader — the decoded text and detected format (e.g. Code128, EAN-13, Data Matrix) appear in the results list, where you can copy the value or export it as CSV.',
      },
      {
        q: 'How do I scan a barcode with my camera?',
        a: 'Switch to the Camera tab and tap Start. The browser requests camera permission, then begins continuous live scanning. A reticle with corner accents and an animated scan line helps you frame the barcode; LIVE and READY badges confirm capture is active. Each new unique barcode is decoded and added to the results list with an optional beep.',
      },
      {
        q: 'What barcode formats are supported?',
        a: '13+ formats are auto-detected with no manual selection needed. 2D: QR Code, Data Matrix, Aztec, PDF417. 1D: Code128, Code39, Code93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, and Codabar. The engine also supports GS1-128 / EAN-128, GS1 DataBar, RSS-14, MSI Plessey, Pharmacode, Code 11, Code 32, Telepen, Patch Code, and 2-of-5 variants.',
      },
      {
        q: 'Can I use my USB or Bluetooth barcode scanner?',
        a: 'Yes — switch to the Keyboard tab. The scanner listens for any USB HID or Bluetooth HID barcode scanner (Honeywell, Zebra, Datalogic, Netum, NADAMOB, etc.) that emulates a keyboard. Pull the trigger, the captured text streams into a hidden input, and on Enter the value lands in your results list instantly with format detection. No driver or native app required.',
      },
      {
        q: 'How do I bulk scan 100+ barcodes at once?',
        a: 'Open the Upload tab and drag-and-drop 100+ barcode images at once (or shift-click to multi-select). Each file is decoded sequentially with per-file status (success / error / pending) shown in the results grid. When finished, click CSV to export every decoded value (filename, format, text, count, status) to a UTF-8 BOM spreadsheet-ready file. Perfect for warehouse inventory and cycle counts.',
      },
    ],
  },

  // ─── Final CTA: omitted — the old CTASection stays as live JSX ───
};
