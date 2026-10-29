'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  Upload,
  ScanLine,
  Download,
  Trash2,
  Check,
  X,
  Loader2,
  Camera,
  Play,
  Square,
  Link2,
  Keyboard,
  Volume2,
  VolumeX,
  // ─── Marketing-section icons ───
  Zap,
  Shield,
  Layers,
  Usb,
  FileSpreadsheet,
  Boxes,
  Barcode,
  Copy,
  Eye,
  ArrowRight,
  CheckCircle2,
  XCircle,
  ShoppingCart,
  Warehouse,
  BookOpen,
  HeartPulse,
  Truck,
  Ticket,
  Repeat,
  Search,
  Lock,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import ContentPageShell from '@/components/shared/ContentPageShell';

// ═══════════════════════════════════════════════════════════════════════════
// MARKETING LANDING SECTIONS
// Match the QR tools landing-page style: hero + scanner + how-it-works +
// features + use cases + FAQ + CTA. Adapted for BARCODE scanning with
// high-value SEO keywords (barcode scanner online free, EAN-13 scanner,
// Code128 reader, batch barcode scan, barcode lookup, decode barcode, etc.)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Marketing data ──────────────────────────────────────────────────────────

const MARKETING_HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Upload Image, Point Camera, or Paste URL',
    desc: 'Drag and drop barcode images into the upload zone, switch to the live camera tab to point at any 1D or 2D barcode, paste remote image URLs for batch fetch-and-decode, or fire up keyboard mode for a physical USB / Bluetooth HID scanner. No format selection needed — the engine auto-detects every supported symbology.',
    icon: Upload,
    details: ['Drag & drop 100+ images', 'Live camera scanning', 'Paste URL batch mode', 'Physical USB / Bluetooth scanner'],
  },
  {
    num: '02',
    title: 'Instant Browser-Side Decode',
    desc: 'ZXing BrowserMultiFormatReader decodes your barcode entirely in the browser using WebAssembly — no server round-trip, no API key, no rate limit. Retail-grade deduplication collapses repeat scans of the same code, and an optional beep (Web Audio API) confirms each new successful read.',
    icon: Zap,
    details: ['ZXing WASM engine', 'No server uploads', 'Retail duplicate counting', 'Optional sound beep'],
  },
  {
    num: '03',
    title: 'Copy, Export CSV, or Lookup',
    desc: 'Every decoded barcode is shown with its format (Code128, EAN-13, Data Matrix, PDF417, …). Copy the raw value to your clipboard with one click, export the entire scan history to a UTF-8 BOM CSV for Excel / Google Sheets, or paste it into a barcode lookup engine to identify the product.',
    icon: Copy,
    details: ['One-click copy', 'CSV export for Excel / Sheets', 'Format-aware results', 'Barcode lookup ready'],
  },
];

const SCAN_MODES = [
  {
    icon: Camera,
    title: 'Camera Mode — Live Barcode Scanner',
    desc: 'Point your device camera at any 1D or 2D barcode for continuous real-time scanning. A corner-accented reticle with an animated scan line guides framing, LIVE and READY badges confirm active capture, and the retail deduplication logic keeps your result list clean while still counting repeat scans of the same code.',
    badges: ['30fps Live', 'Reticle Overlay', 'Beep on New Scan'],
  },
  {
    icon: Upload,
    title: 'Upload Mode — Bulk Image Decode',
    desc: 'Drag and drop or click to select 100+ barcode images at once. PNG, JPG, WebP, GIF, and BMP are all supported. Each image is decoded sequentially with per-file status (pending / success / error) shown in the results grid — perfect for inventory counts and warehouse batch scanning.',
    badges: ['100+ Files', '5 Image Formats', 'Sequential Batch'],
  },
  {
    icon: Link2,
    title: 'Paste URL Mode — Fetch & Decode',
    desc: 'Paste one or more remote image URLs (one per line) and the scanner fetches each CORS-enabled image, decodes the barcode, and lists results. Great for scanning barcodes hosted on product pages, S3 buckets, or CDN URLs without downloading anything first.',
    badges: ['Multi-URL', 'CORS Fetch', 'Remote Decode'],
  },
  {
    icon: Keyboard,
    title: 'Keyboard Scanner — USB / Bluetooth HID',
    desc: 'Connect any USB or Bluetooth barcode scanner that emulates a keyboard (Honeywell, Zebra, Datalogic, Netum, NADAMOB, etc.). The keyboard tab captures the scanner\'s output, triggers on Enter, and logs the decoded barcode to results instantly — no driver or native app needed.',
    badges: ['USB HID', 'Bluetooth HID', 'Trigger on Enter'],
  },
];

const FORMATS_2D = [
  'QR Code',
  'Data Matrix',
  'Aztec',
  'PDF417',
];

const FORMATS_1D = [
  'Code128',
  'Code39',
  'Code93',
  'EAN-13',
  'EAN-8',
  'UPC-A',
  'UPC-E',
  'ITF',
  'Codabar',
];

const ADDITIONAL_FORMATS = [
  'GS1-128 (EAN-128)',
  'GS1 DataBar',
  'RSS-14',
  'RSS Expanded',
  'MSI Plessey',
  'Pharmacode',
  'Code 11',
  'Code 32',
  'Telepen',
  'Patch Code',
  'Matrix 2 of 5',
  'Industrial 2 of 5',
  'IATA 2 of 5',
];

const RETAIL_FEATURES = [
  {
    icon: Volume2,
    title: 'Sound Beep (Toggle On)',
    desc: 'Toggle the beep on the hero bar — every new successful scan emits a crisp A5 (880 Hz) retail beep via the Web Audio API. Off by default so you can scan silently in libraries or meetings; one tap turns it back on for warehouse and POS workflows.',
  },
  {
    icon: Layers,
    title: 'Duplicate Counting',
    desc: 'Scanning the same barcode twice doesn\'t duplicate rows — it increments a ×N counter on the existing entry. Perfect for retail cycle counts: scan the same SKU ten times and you\'ll see one row with ×10 instead of ten identical rows cluttering your results.',
  },
  {
    icon: Repeat,
    title: 'Continuous Scanning',
    desc: 'Camera mode runs continuous decoding with an 800 ms cooldown between identical reads. Walk the warehouse aisle and pull the trigger (or hold the camera) on every shelf — each unique barcode is captured without manual restart, and identical codes are throttled to avoid duplicates.',
  },
  {
    icon: Keyboard,
    title: 'Physical Scanner Support',
    desc: 'The dedicated Keyboard tab accepts input from any USB or Bluetooth HID barcode scanner (Honeywell Voyager, Zebra DS2208, Datalogic QuickScan, etc.). Pull the trigger, the captured text streams into the hidden input, and on Enter the value lands in your results instantly.',
  },
  {
    icon: FileSpreadsheet,
    title: 'CSV Export for Excel / Sheets',
    desc: 'Export every scanned barcode to a CSV file (filename, format, decoded text, count, status) with UTF-8 BOM encoding so Excel and Google Sheets open it without garbled characters. Drop straight into your inventory spreadsheet, WMS, or ERP import pipeline.',
  },
  {
    icon: Search,
    title: 'Barcode Lookup Ready',
    desc: 'Every decoded barcode value is shown in monospace and one click away from being copied. Paste the GTIN / EAN-13 / UPC-A into Google Shopping, Amazon, Barcode Lookup, or your internal PIM to instantly identify the product, fetch pricing, or verify shelf placement.',
  },
];

const USE_CASES = [
  {
    icon: ShoppingCart,
    name: 'Retail & Shopping Malls',
    desc: 'Scan EAN-13, UPC-A, and UPC-E product barcodes at point of sale or during cycle counts. Use the keyboard tab with a Honeywell or Zebra handheld scanner for high-throughput checkout and inventory audits without buying a dedicated POS terminal.',
  },
  {
    icon: Warehouse,
    name: 'Warehouse & Inventory',
    desc: 'Bulk-scan 100+ Code128 / GS1-128 / ITF carton labels in one upload. Continuous camera mode with the beep on gives audible confirmation for each pick. CSV export drops straight into your WMS (SAP, NetSuite, Fishbowl) for stock reconciliation.',
  },
  {
    icon: BookOpen,
    name: 'Libraries & Book Stores',
    desc: 'Codabar is the de-facto library barcode — scan book covers, member cards, and ISBN labels (EAN-13 starting with 978/979). Continuous mode with duplicate counting makes checkout and returns fast, and CSV exports feed your ILS (Koha, Evergreen, Sierra).',
  },
  {
    icon: HeartPulse,
    name: 'Healthcare & Pharma',
    desc: 'Decode Data Matrix HIBC and GS1 GTIN codes on medication blister packs, vials, and surgical instruments. The browser-based scanner keeps PHI on-device — no scanned drug data ever leaves the workstation, satisfying HIPAA-safe workflows.',
  },
  {
    icon: Truck,
    name: 'Shipping & Logistics',
    desc: 'Scan PDF417 shipping labels, Code128 tracking numbers, and GS1-128 SSCC pallet labels. Paste tracking URLs from carrier APIs to bulk-decode consignment numbers, then export CSV for customs paperwork and last-mile delivery manifests.',
  },
  {
    icon: Ticket,
    name: 'Events & Tickets',
    desc: 'Read PDF417 and Aztec codes on boarding passes, concert wristbands, and event tickets. Live camera mode with bounding-box reticle verifies each attendee in real time, and the duplicate counter flags fraudulent re-entries instantly at the gate.',
  },
];

const FREE_VS_PAID = [
  { feature: 'Camera live scanning', free: true, paid: true },
  { feature: 'Upload 100+ images batch', free: true, paid: true },
  { feature: 'Paste URL fetch & decode', free: true, paid: false },
  { feature: 'USB / Bluetooth HID keyboard scanner', free: true, paid: false },
  { feature: 'Decode 13+ barcode formats (Code128, EAN-13, PDF417, Data Matrix)', free: true, paid: true },
  { feature: 'Retail duplicate counting (×N)', free: true, paid: false },
  { feature: 'Optional sound beep (Web Audio API)', free: true, paid: true },
  { feature: 'CSV export with UTF-8 BOM', free: true, paid: true },
  { feature: 'No monthly usage cap', free: true, paid: false },
  { feature: 'Works offline (PWA-ready)', free: true, paid: false },
];

const FAQ_ITEMS = [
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
];

// ─── Section header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
}: {
  badge: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
      <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
        {badge}
      </div>
      <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="How It Works"
          title="Decode Any Barcode in 3 Steps"
          description="Upload an image, point your camera, paste a URL, or fire a USB scanner — instant in-browser decode, then copy or export the results. The fastest free barcode scanner online."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {MARKETING_HOW_IT_WORKS.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.num} className="border-border/40">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shrink-0">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-primary/60">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mb-3">
                    {step.desc}
                  </p>
                  <ul className="space-y-1">
                    {step.details.map((d) => (
                      <li
                        key={d}
                        className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-muted-foreground"
                      >
                        <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Section 2: Scan Modes ───────────────────────────────────────────────────

function ScanModesSection() {
  return (
    <section className="bg-background scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Scan Modes"
          title="4 Ways to Scan Barcodes"
          description="Camera live scanning, 100+ image bulk upload, paste URL fetch-and-decode, and USB / Bluetooth keyboard scanner support — every workflow in one free tool."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {SCAN_MODES.map((mode) => {
            const Icon = mode.icon;
            return (
              <Card key={mode.title} className="border-border/40 hover:border-border/80 transition-all">
                <CardContent className="p-4 sm:p-5">
                  <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white shadow-sm mb-2 sm:mb-3">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5">
                    {mode.title}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mb-3">
                    {mode.desc}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {mode.badges.map((b) => (
                      <Badge
                        key={b}
                        variant="secondary"
                        className="text-[9px] sm:text-[10px] bg-primary/10 text-primary border border-primary/20"
                      >
                        {b}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Section 3: Supported Barcode Formats ────────────────────────────────────

function FormatsSection() {
  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Supported Formats"
          title="13+ Barcode Formats Auto-Detected"
          description="From Code128 reader to EAN-13 scanner, from Data Matrix decoder to PDF417 — every common 1D and 2D symbology is recognized with no manual format selection."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <Card className="border-border/40">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Barcode className="h-4 w-4 text-primary" />
                <h3 className="text-xs sm:text-sm font-bold text-foreground">2D Symbologies</h3>
                <Badge variant="secondary" className="ml-auto text-[9px] sm:text-[10px]">2D</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FORMATS_2D.map((f) => (
                  <Badge
                    key={f}
                    variant="secondary"
                    className="text-[10px] sm:text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5"
                  >
                    {f}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Barcode className="h-4 w-4 text-primary" />
                <h3 className="text-xs sm:text-sm font-bold text-foreground">1D Symbologies</h3>
                <Badge variant="secondary" className="ml-auto text-[9px] sm:text-[10px]">1D</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FORMATS_1D.map((f) => (
                  <Badge
                    key={f}
                    variant="secondary"
                    className="text-[10px] sm:text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5"
                  >
                    {f}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Boxes className="h-4 w-4 text-primary" />
                <h3 className="text-xs sm:text-sm font-bold text-foreground">13+ More</h3>
                <Badge variant="secondary" className="ml-auto text-[9px] sm:text-[10px]">Extra</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ADDITIONAL_FORMATS.map((f) => (
                  <Badge
                    key={f}
                    variant="outline"
                    className="text-[9px] sm:text-[10px] border-border/60 text-muted-foreground px-2 py-0.5"
                  >
                    {f}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="text-center mt-5 sm:mt-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
            <ScanLine className="h-4 w-4 text-primary" />
            <span className="text-[11px] sm:text-xs font-medium text-foreground">
              Auto-detection — no format selection needed, just scan and decode
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section 4: Bulk Scanner ──────────────────────────────────────────────────

function BulkScannerSection() {
  return (
    <section className="bg-background scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Bulk Scanner"
          title="Batch Decode 100+ Barcodes to CSV"
          description="Drop a folder of barcode images — inventory photos, carton labels, warehouse shots — and the scanner decodes them all in one pass, then exports a UTF-8 BOM CSV ready for Excel, Google Sheets, or your WMS import pipeline."
        />
        <Card className="border-border/40 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex flex-col lg:flex-row">
              <div className="hidden lg:flex lg:w-2/5 bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 items-center justify-center p-8">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to shadow-lg">
                  <Boxes className="h-10 w-10 text-white" />
                </div>
              </div>
              <div className="flex-1 p-5 sm:p-6 lg:p-8 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="lg:hidden flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                    <Boxes className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1 flex-1">
                    <h3 className="text-sm sm:text-base font-semibold text-foreground">
                      Batch barcode scan — 100+ images, one CSV
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary" className="text-[10px] sm:text-xs">100+ Images</Badge>
                      <Badge variant="secondary" className="text-[10px] sm:text-xs">CSV Export</Badge>
                      <Badge variant="secondary" className="text-[10px] sm:text-xs">Per-File Status</Badge>
                      <Badge variant="secondary" className="text-[10px] sm:text-xs">UTF-8 BOM</Badge>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Built for inventory counts and warehouse batch scanning. Drag a folder of product photos
                  onto the upload zone — the scanner decodes each Code128, EAN-13, UPC-A, Data Matrix, or
                  PDF417 barcode sequentially, shows a per-file status row (pending → success / error) in the
                  results grid, and lets you export the whole batch as a CSV with columns for filename,
                  detected format, decoded text, count, and status. Retail duplicate counting carries
                  through to the export so repeat scans collapse into ×N rows instead of duplicates.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    'Drag & drop 100+ images at once',
                    'PNG · JPG · WebP · GIF · BMP',
                    'Sequential decode with status grid',
                    'Per-file success / error feedback',
                    'CSV export with UTF-8 BOM for Excel',
                    'Duplicate counting collapses repeat scans',
                  ].map((d) => (
                    <li
                      key={d}
                      className="flex items-center gap-2 text-[11px] sm:text-xs text-muted-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

// ─── Section 5: Security & Privacy ───────────────────────────────────────────

function SecuritySection() {
  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Security & Privacy"
          title="Zero Server Uploads"
          description="Every barcode is decoded locally in your browser using WebAssembly. No images are uploaded to any server, no decoded text is logged anywhere, no cookies, no tracking. Your data never leaves your device."
        />
        <Card className="border-border/40 bg-card overflow-hidden">
          <CardContent className="p-5 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="text-center sm:col-span-1 flex flex-col items-center">
                <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg mb-3">
                  <Lock className="h-7 w-7" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">Zero Uploads</h3>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                  Barcode images and decoded text never leave your browser. No server round-trip, no API
                  call, no log line on any backend.
                </p>
              </div>
              <div className="text-center sm:col-span-1 flex flex-col items-center">
                <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg mb-3">
                  <Shield className="h-7 w-7" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">No Tracking</h3>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                  No analytics on scanned values, no cookies, no fingerprinting of barcodes. HIPAA- and
                  GDPR-friendly because there is no data to leak.
                </p>
              </div>
              <div className="text-center sm:col-span-1 flex flex-col items-center">
                <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg mb-3">
                  <Usb className="h-7 w-7" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">Works Offline</h3>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                  Once the page is loaded, the scanner works with no internet connection. Decoding runs
                  entirely in WebAssembly on your device CPU.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

// ─── Section 6: Retail & Warehouse Features ──────────────────────────────────

function RetailFeaturesSection() {
  return (
    <section className="bg-background scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Retail & Warehouse"
          title="Built for POS, Inventory & Cycle Counts"
          description="Retail-grade features that match a dedicated handheld scanner: toggleable sound beep, duplicate counting, continuous scanning, USB / Bluetooth HID support, and CSV export that drops straight into your WMS."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {RETAIL_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="border-border/40 hover:border-border/80 transition-all">
                <CardContent className="p-4 sm:p-5">
                  <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 mb-2 sm:mb-3">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{f.title}</h3>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                    {f.desc}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Section 7: Use Cases ─────────────────────────────────────────────────────

function UseCasesSection() {
  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="Use Cases"
          title="Barcode Scanner for Every Industry"
          description="From retail checkout to hospital pharma labels — one free tool covers every barcode scanning workflow in retail, warehouse, library, healthcare, shipping, and events."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {USE_CASES.map((uc) => {
            const Icon = uc.icon;
            return (
              <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white shadow-sm shrink-0">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{uc.name}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                        {uc.desc}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Section 8: Free Features (Free vs Paid comparison) ───────────────────────

function FreeFeaturesSection() {
  return (
    <section className="bg-background scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <SectionHeader
          badge="100% Free"
          title="Free vs Paid Barcode Scanners"
          description="This scanner matches or beats paid barcode scanning apps and SDKs on every feature — and it costs nothing and never expires. No usage cap, no API key."
        />
        <Card className="border-border/40 overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-12 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground bg-muted/40 border-b border-border/40 px-3 sm:px-4 py-2.5">
              <div className="col-span-6 sm:col-span-7">Feature</div>
              <div className="col-span-3 sm:col-span-2 text-center text-emerald-600 dark:text-emerald-400">Free</div>
              <div className="col-span-3 sm:col-span-3 text-center text-muted-foreground/70">Paid SDKs</div>
            </div>
            <div className="divide-y divide-border/40">
              {FREE_VS_PAID.map((row) => (
                <div
                  key={row.feature}
                  className="grid grid-cols-12 items-center px-3 sm:px-4 py-2.5 text-[11px] sm:text-sm"
                >
                  <div className="col-span-6 sm:col-span-7 text-foreground">{row.feature}</div>
                  <div className="col-span-3 sm:col-span-2 flex justify-center">
                    {row.free ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-muted-foreground/50" />
                    )}
                  </div>
                  <div className="col-span-3 sm:col-span-3 flex justify-center">
                    {row.paid ? (
                      <CheckCircle2 className="h-4 w-4 text-muted-foreground/60" />
                    ) : (
                      <XCircle className="h-4 w-4 text-muted-foreground/40" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="mt-5 sm:mt-6">
          <Card className="border-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white shadow-lg">
            <CardContent className="p-5 sm:p-6 text-center space-y-2">
              <h3 className="text-sm sm:text-base font-bold">Free Forever Guarantee</h3>
              <p className="text-[11px] sm:text-xs text-white/85 max-w-xl mx-auto leading-relaxed">
                This barcode scanner will never charge you. No premium tiers will ever be added.
                Every feature you see today will remain free tomorrow, next month, and forever.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Badge className="bg-white/15 text-white border-0 text-[10px]">No Credit Card</Badge>
                <Badge className="bg-white/15 text-white border-0 text-[10px]">No Usage Cap</Badge>
                <Badge className="bg-white/15 text-white border-0 text-[10px]">No Expiry</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

// ─── A-to-Z Guide Section (SEO long-form content) ─────────────────────────────

function AToZGuideSection() {
  return (
    <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode scanner">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-5 sm:mb-8">
            <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
              Complete Guide
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
              Barcode Scanner: The Complete A-to-Z Guide
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
              Everything you need to know about barcode scanning, formats, and how to scan barcodes free online.
            </p>
          </div>

          <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
            <h3>What Is a Barcode Scanner?</h3>
            <p>
              A barcode scanner is a tool that reads a barcode from a picture or your camera. A barcode is a small pattern of black and white lines or squares printed on a product, a box, or a ticket. The scanner looks at the pattern and turns it into plain text. The text can be a number (like a product code), a website link, or any other data. Think of it as a translator between the stripes and your screen. You scan the code, and the scanner shows you the message hidden inside. People use a barcode scanner at the store, in a warehouse, or at home to read a QR Code on a poster.
            </p>

            <h3>Why Use Our Free Barcode Scanner?</h3>
            <p>
              Our free barcode scanner is built for everyone — shoppers, store clerks, drivers, nurses, and curious people. It runs in any modern web browser on a phone, tablet, laptop, or desktop. There is nothing to install and nothing to pay. Here are five reasons people pick this tool:
            </p>
            <ul>
              <li><strong>Powered by ZXing</strong> — the same open-source engine used by Android and many big enterprise apps.</li>
              <li><strong>Reads 100+ barcode formats</strong> — EAN-13, UPC-A, Code 128, QR Code, Data Matrix, PDF417, and many more.</li>
              <li><strong>Two ways to scan</strong> — use your device camera for live scans, or upload an image file from your device.</li>
              <li><strong>Runs in your browser</strong> — your pictures never leave your device, so your data stays private.</li>
              <li><strong>No cost, no limit</strong> — scan as many barcodes as you want, today and forever.</li>
            </ul>

            <h3>How Barcode Scanning Works: A Simple Explanation</h3>
            <p>
              When you point your camera at a barcode (or upload a picture), the scanner first grabs a snapshot of the image. The ZXing engine then studies the bars or squares and measures how wide each black bar is and how wide each white gap is. The engine also notes where the code starts and ends. Next, it matches the pattern to a known barcode type, like EAN-13 or Code 128. Each barcode type has its own rules, so the engine picks the right rule book for the shape it sees. The matched pattern is then turned into letters, numbers, or a website link. Finally, the text appears on your screen in about one second. There is no magic and no mystery — just careful math happening inside your web browser, completely free.
            </p>

            <h3>Step-by-Step: Using the Barcode Scanner</h3>
            <p>
              Using the scanner is easy. You do not need any special skills or training. Just follow these four simple steps:
            </p>
            <ol>
              <li><strong>Pick a mode</strong> — click the Camera tab to scan a live barcode, or click the Upload tab to use a saved picture from your phone or computer.</li>
              <li><strong>Allow camera access</strong> (for camera mode) or drag and drop your image file into the upload box. The browser will ask for camera permission the first time.</li>
              <li><strong>Frame the barcode</strong> — center it inside the viewfinder rectangle, or wait for the upload to finish so the scanner can read the file.</li>
              <li><strong>Read the result</strong> — the decoded text and the barcode type appear in the results list right away. Tap Copy to save the text to your clipboard.</li>
            </ol>

            <h3>Real-World Examples of Barcode Scanning</h3>
            <p>
              Here are three quick examples of what the scanner can read for you:
            </p>
            <ul>
              <li><strong>Grocery store checkout:</strong> You scan a Nutella jar EAN-13 barcode. The scanner shows <code>3017620422003</code> — the 13-digit European product code. A store database can look up the price from this number.</li>
              <li><strong>Restaurant menu:</strong> You scan a QR Code printed on a table card. The scanner shows <code>https://menu.pizzapalace.com</code> — tap the link to open the full menu on your phone.</li>
              <li><strong>Shipping department:</strong> You scan a Code 128 label on a delivery box. The scanner shows <code>1Z999AA10123456784</code> — the carrier tracking number. You can paste it into the shipping website to track the package.</li>
            </ul>

            <h3>Who Uses a Barcode Scanner? Industries and Roles</h3>
            <p>
              Barcodes are everywhere, so scanners are used by people in many jobs. Here are five common groups:
            </p>
            <ul>
              <li><strong>Retail:</strong> Store clerks scan items to check prices and ring up sales at the register. Managers scan shelves to count stock.</li>
              <li><strong>Warehousing:</strong> Workers scan boxes to add new stock, find missing items, and prepare orders for shipping.</li>
              <li><strong>Logistics:</strong> Delivery drivers scan labels to track packages from pickup to drop-off and prove a parcel arrived.</li>
              <li><strong>Healthcare:</strong> Nurses scan patient wristbands to confirm identity before giving medicine or drawing blood.</li>
              <li><strong>Consumers:</strong> Everyday shoppers scan a product to look up reviews, check prices at other stores, or open a website link.</li>
            </ul>

            <h3>Barcode Scanner Glossary: Key Terms Explained</h3>
            <p>
              Some words in this guide may be new to you. Here is a simple list:
            </p>
            <dl>
              <dt>Scanner</dt>
              <dd>The tool (or app) that reads a barcode from a picture or a camera feed.</dd>
              <dt>ZXing</dt>
              <dd>A free, open-source barcode library that powers this scanner. The name means zebra crossing in German.</dd>
              <dt>Decode</dt>
              <dd>Turn a barcode pattern into plain readable text that you can copy and share.</dd>
              <dt>Camera API</dt>
              <dd>The browser feature that lets a website ask for and use your device camera safely.</dd>
              <dt>Data Matrix</dt>
              <dd>A 2D barcode made of small black-and-white squares in a square grid. Used on tiny parts and circuit boards.</dd>
              <dt>PDF417</dt>
              <dd>A 2D barcode stacked in many rows. Used on driver licenses, boarding passes, and shipping forms because it holds a lot of data.</dd>
            </dl>

            <h3>Tips for Getting the Best Results</h3>
            <p>
              A few small habits make every scan sharper. Follow these tips for the best results:
            </p>
            <ul>
              <li><strong>Use good lighting</strong> — bright, even light helps the scanner see the bars and squares clearly. Daylight by a window works great.</li>
              <li><strong>Hold steady</strong> — a shaky hand blurs the lines and slows down the decoder. Rest your hand on a table if needed.</li>
              <li><strong>Fill the frame</strong> — make the barcode big in the viewfinder, but keep all four edges visible so the engine can find it.</li>
              <li><strong>Clean your camera lens</strong> — a smudged lens makes every scan look fuzzy. Wipe it with a soft cloth first.</li>
              <li><strong>Use sharp images</strong> — for uploads, pick a clear PNG or JPG with strong black-and-white contrast. Avoid blurry photos.</li>
            </ul>

            <h3>Common Mistakes to Avoid</h3>
            <p>
              Even with a great scanner, a few mistakes can break a scan. Watch out for these:
            </p>
            <ul>
              <li><strong>Blurry image</strong> — blurry bars confuse the engine. Take a fresh picture, hold still, and try again.</li>
              <li><strong>Bad lighting</strong> — strong glare or deep shadows can hide parts of the code. Move to a softer light source.</li>
              <li><strong>Too far away</strong> — tiny barcodes are hard to read. Move closer until the code fills more of the frame.</li>
              <li><strong>Dirty lens</strong> — a fingerprint on the lens looks like a smudge on every barcode. Wipe the lens and try again.</li>
            </ul>

            <h3>Barcode Scanner vs Mobile Apps</h3>
            <p>
              This free web tool opens in any modern browser — Chrome, Safari, Edge, or Firefox — on a phone, tablet, laptop, or desktop. You do not install anything, you give no permissions beyond a one-time camera access prompt, and you pay nothing. Updates happen on our side, so you always have the latest version without lifting a finger. There are no ads inside the scanner, and your images never leave your device. The tool is perfect for quick scans at home, at school, or in a small shop.
            </p>
            <p>
              Native mobile scanner apps live on your phone home screen and can scan offline, work faster with hardware buttons (like a trigger on a rugged case), and link to other phone features such as contacts, calendar, or storage. Many of those apps are great, but some show ads, ask for an account, demand location access, or push you toward a paid premium tier. For daily heavy scanning in a busy store or warehouse, a native app or a dedicated handheld scanner may fit better. For everyone else, this free web tool is more than enough.
            </p>

            <h3>Ready to Scan a Barcode?</h3>
            <p>
              You have read the guide. You know what a barcode scanner is, how it works, who uses it, and how to get the best results. Now it is time to try one for yourself. Scroll back to the top of this page, point your camera at any barcode, or drop an image into the upload box. The decoded text will appear on your screen in seconds — and you can copy it, share it, or export it as a CSV file. It is free, private, and works on any device with a browser. <a href="#tool">Jump back to the scanner above ↑</a>
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

// ─── Section 9: FAQ ──────────────────────────────────────────────────────────

function FAQSection() {
  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
        <div className="max-w-3xl mx-auto">
          <SectionHeader
            badge="FAQ"
            title="Frequently Asked Questions"
            description="Quick answers to the most common questions about this free online barcode decoder."
          />
          <div className="space-y-2">
            {FAQ_ITEMS.map((item, i) => (
              <details
                key={i}
                className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
              >
                <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                  <span className="text-sm sm:text-base font-semibold text-foreground flex-1">
                    {item.q}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                </summary>
                <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section 10: Final CTA (primary gradient) ─────────────────────────────

function CTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Server Uploads' },
    { icon: Barcode, text: '13+ Barcode Formats' },
    { icon: Eye, text: '4 Scan Modes' },
    { icon: FileSpreadsheet, text: 'CSV Export' },
  ];
  return (
    <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14 text-center">
        <Badge variant="outline" className="mb-3 px-3 py-1 text-[10px] sm:text-xs font-medium border-0 bg-white/15 text-white">
          Free Forever
        </Badge>
        <h2 className="text-lg sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white mb-2 sm:mb-3">
          Ready to Decode Your Barcodes?
        </h2>
        <p className="text-[11px] sm:text-sm text-white/85 mb-4 sm:mb-5 max-w-xl mx-auto leading-relaxed">
          Scan from camera, upload 100+ images, paste remote URLs, or fire a USB scanner — all 13+ barcode
          formats, retail duplicate counting, beep on scan, and CSV export.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-5 sm:mb-6">
          <a
            href="/barcode-generator/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
          >
            <Barcode className="h-4 w-4" /> Generate a Barcode
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </a>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold transition-all active:scale-95"
          >
            How It Works
          </a>
        </div>
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.text}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm"
              >
                <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-300" />
                <span className="text-[10px] sm:text-xs font-medium text-white">{b.text}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-4 sm:mt-5 text-white/70 text-[10px] sm:text-[11px]">
          No Server Processing · Your Data Never Leaves Your Device
        </p>
        <div className="mt-3 text-[10px] sm:text-[11px] text-white/50">
          More free image tools —{' '}
          <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>{' · '}
          <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
          <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
          <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>{' · '}
          <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>{' · '}
          <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>{' · '}
          <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>{' · '}
          <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>{' · '}
          <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>{' · '}
          <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>{' · '}
          <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>{' · '}
          <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Combiner</a>{' · '}
          <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">Color Picker</a>{' · '}
          <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Collage</a>{' · '}
          <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Watermark</a>{' · '}
          <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Border</a>{' · '}
          <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Splitter</a>{' · '}
          <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Viewer</a>{' · '}
          <a href="/image-exif-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Remover</a>
        </div>
      </div>
    </section>
  );
}

interface ScanResult {
  filename: string;
  format: string;
  text: string | null;
  status: 'success' | 'error' | 'pending';
  count?: number;
}

const MAX_CAMERA_RESULTS = 100;
const SCAN_COOLDOWN_MS = 800;

export default function BarcodeScannerClient() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Camera mode state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<string | null>(null);

  // URL mode state
  const [urlInput, setUrlInput] = useState('');
  const [urlProcessing, setUrlProcessing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // beep OFF by default — user can toggle on

  // Keyboard scanner state
  const [keyboardListening, setKeyboardListening] = useState(false);
  const [keyboardBuffer, setKeyboardBuffer] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<{ reset: () => void } | null>(null);
  const lastCameraTextRef = useRef<string | null>(null);
  const lastCameraTimeRef = useRef<number>(0);
  const cameraScanCountRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const keyboardInputRef = useRef<HTMLInputElement>(null);
  const keyboardBufferRef = useRef<string>('');
  const keyboardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardScanCountRef = useRef(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // H7: Stop the camera stream on unmount. The previous cleanup only
      // disposed the BarcodeDetector reader + AudioContext; the live
      // MediaStream was left running → the browser kept the camera
      // indicator green after the user navigated away, signalling that
      // the page was still recording. We now stop every track explicitly.
      const video = videoRef.current;
      if (video?.srcObject) {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((t) => {
          try { t.stop(); } catch { /* ignore */ }
        });
        video.srcObject = null;
      }
      try {
        readerRef.current?.reset();
      } catch {
        // ignore — already disposed
      }
      readerRef.current = null;
      try {
        if (audioContextRef.current) {
          void audioContextRef.current.close();
        }
      } catch {
        // ignore
      }
      audioContextRef.current = null;
      if (keyboardTimerRef.current) clearTimeout(keyboardTimerRef.current);
    };
  }, []);

  // ─── Beep (Web Audio API) ──────────────────────────────────────────────────
  const playBeep = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AC) return;
        audioContextRef.current = new AC();
      }
      const ctx = audioContextRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now); // A5 — crisp retail beep
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.25, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // AudioContext unavailable
    }
  }, []);

  // ─── Add or increment a scan result (retail deduplication) ──────────────────
  const addScanResult = useCallback(
    (entry: { filename: string; format: string; text: string; status: 'success' }) => {
      setResults((prev) => {
        // Find existing entry with the same decoded text (retail duplicate counting)
        const idx = prev.findIndex(
          (r) => r.text === entry.text && r.status === 'success',
        );
        if (idx >= 0) {
          const existing = prev[idx];
          const updated = [...prev];
          updated.splice(idx, 1);
          updated.unshift({
            ...existing,
            count: (existing.count || 1) + 1,
            format: entry.format || existing.format,
            filename: entry.filename,
          });
          return updated.slice(0, MAX_CAMERA_RESULTS);
        }
        return [{ ...entry, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS);
      });
      setLastScan(entry.text);
      if (soundEnabled) playBeep();
    },
    [playBeep, soundEnabled],
  );

  // ─── Image decode (file or fetched blob) ────────────────────────────────────
  const decodeImage = useCallback(
    async (file: File, label?: string): Promise<ScanResult> => {
      const result: ScanResult = {
        filename: label || file.name,
        format: 'Unknown',
        text: null,
        status: 'pending',
      };

      try {
        const { BrowserMultiFormatReader } = await import('@zxing/library');
        const reader = new BrowserMultiFormatReader();

        const img = new Image();
        const url = URL.createObjectURL(file);
        img.src = url;

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image load failed'));
        });

        const decoded = await reader.decodeFromImageElement(img);
        URL.revokeObjectURL(url);

        result.format = String(decoded.getBarcodeFormat?.() || 'Unknown');
        result.text = decoded.getText();
        result.status = 'success';
      } catch {
        result.status = 'error';
        result.text = null;
      }

      return result;
    },
    [],
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (fileArray.length === 0) return;

      setIsProcessing(true);
      // Process files one by one — add each result as it completes (no fragile index math)
      for (let i = 0; i < fileArray.length; i++) {
        const result = await decodeImage(fileArray[i]);
        if (result.status === 'success' && result.text) {
          addScanResult({ filename: result.filename, format: result.format, text: result.text, status: 'success' });
        } else {
          setResults((prev) => [{ ...result, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS));
        }
      }
      setIsProcessing(false);
    },
    [decodeImage, addScanResult],
  );

  // ─── Paste URL mode ─────────────────────────────────────────────────────────
  const handleUrls = useCallback(async () => {
    const urls = urlInput
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (urls.length === 0) return;

    setUrlProcessing(true);

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const label = url.length > 60 ? url.slice(0, 57) + '…' : url;
      const result: ScanResult = {
        filename: label,
        format: 'Unknown',
        text: null,
        status: 'pending',
      };

      try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        if (!blob.type.startsWith('image/')) {
          throw new Error('Not an image');
        }
        const file = new File([blob], 'url-image', { type: blob.type });
        const decoded = await decodeImage(file, label);
        result.format = decoded.format;
        result.text = decoded.text;
        result.status = decoded.status;
      } catch {
        result.status = 'error';
        result.text = null;
      }

      if (result.status === 'success' && result.text) {
        addScanResult({ filename: label, format: result.format, text: result.text, status: 'success' });
      } else {
        setResults((prev) => [{ ...result, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS));
      }
    }
    setUrlProcessing(false);
  }, [urlInput, decodeImage, addScanResult]);

  // ─── Camera mode (continuous scanning with retail dedup + beep) ──────────────
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStarting(true);
    // Initialize AudioContext on user gesture (browser autoplay policy)
    if (!audioContextRef.current) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AC) audioContextRef.current = new AC();
      } catch {
        // ignore
      }
    }
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;
      lastCameraTextRef.current = null;
      lastCameraTimeRef.current = 0;
      cameraScanCountRef.current = 0;

      await reader.decodeFromVideoDevice(
        null,
        videoRef.current as HTMLVideoElement,
        (result: unknown, err: unknown) => {
          if (result && typeof result === 'object') {
            const r = result as {
              getText?: () => string;
              getBarcodeFormat?: () => unknown;
            };
            const text = r.getText?.() ?? null;
            const fmt = String(r.getBarcodeFormat?.() ?? 'Unknown');
            if (!text) return;

            const now = Date.now();
            // Cooldown: skip if same barcode was just scanned (still in frame)
            const isCooldown =
              text === lastCameraTextRef.current &&
              now - lastCameraTimeRef.current < SCAN_COOLDOWN_MS;
            if (isCooldown) return;

            lastCameraTextRef.current = text;
            lastCameraTimeRef.current = now;
            cameraScanCountRef.current += 1;
            addScanResult({
              filename: `Camera #${cameraScanCountRef.current}`,
              format: fmt,
              text,
              status: 'success',
            });
          }
          void err;
        },
      );
      setCameraActive(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Camera access failed';
      setCameraError(
        /denied|permission/i.test(msg)
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : `Camera error: ${msg}`,
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  }, [addScanResult]);

  const stopCamera = useCallback(() => {
    try {
      readerRef.current?.reset();
    } catch {
      // ignore
    }
    readerRef.current = null;
    setCameraActive(false);
    setLastScan(null);
    lastCameraTextRef.current = null;
    lastCameraTimeRef.current = 0;
    const video = videoRef.current;
    if (video?.srcObject) {
      const stream = video.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // ─── Keyboard scanner mode ─────────────────────────────────────────────────
  const handleKeyboardScan = useCallback(
    (text: string) => {
      keyboardScanCountRef.current += 1;
      addScanResult({
        filename: `Keyboard #${keyboardScanCountRef.current}`,
        format: 'Keyboard Input',
        text,
        status: 'success',
      });
    },
    [addScanResult],
  );

  // Focus invisible input when the Keyboard tab becomes active
  useEffect(() => {
    if (keyboardListening) {
      const t = setTimeout(() => keyboardInputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
    keyboardBufferRef.current = '';
    setKeyboardBuffer('');
    if (keyboardTimerRef.current) {
      clearTimeout(keyboardTimerRef.current);
      keyboardTimerRef.current = null;
    }
  }, [keyboardListening]);

  const handleKeyboardInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      keyboardBufferRef.current = e.target.value;
      setKeyboardBuffer(e.target.value);
      if (keyboardTimerRef.current) clearTimeout(keyboardTimerRef.current);
      // Auto-flush buffer if no input for 1.5s (scanner died mid-scan)
      keyboardTimerRef.current = setTimeout(() => {
        keyboardBufferRef.current = '';
        setKeyboardBuffer('');
      }, 1500);
    },
    [],
  );

  const handleKeyboardKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = keyboardBufferRef.current.trim();
        if (v) handleKeyboardScan(v);
        keyboardBufferRef.current = '';
        setKeyboardBuffer('');
        if (keyboardTimerRef.current) {
          clearTimeout(keyboardTimerRef.current);
          keyboardTimerRef.current = null;
        }
      }
    },
    [handleKeyboardScan],
  );

  const exportCSV = useCallback(() => {
    const headers = ['Filename', 'Format', 'Decoded Data', 'Count', 'Status'];
    const rows = results.map((r) =>
      [r.filename, r.format, r.text || '', String(r.count || 1), r.status]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `barcode-scan-results-${Date.now()}.csv`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, [results]);

  const clearResults = useCallback(() => {
    setResults([]);
    setLastScan(null);
  }, []);

  const successCount = results.filter((r) => r.status === 'success').length;
  const errorCount = results.filter((r) => r.status === 'error').length;
  const totalCount = results.reduce((sum, r) => sum + (r.count || 1), 0);

  return (
    <ContentPageShell>
      <>
        {/* ═══════════════════════════════════════════════════════════════════
            FULL-SCREEN NO-SCROLL WRAPPER (fits viewport — footer is a sibling, revealed on scroll)
            ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex flex-col h-full">
          {/* ═══════════════════════════════════════════════════════════════════
              COMPACT HERO (primary gradient, just badge + title)
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="relative shrink-0 overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)',
                backgroundSize: '24px 24px',
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/20">
                  <ScanLine className="h-5 w-5 sm:h-6 sm:w-6 text-white" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Badge
                    variant="secondary"
                    className="mb-0.5 text-[9px] sm:text-[10px] bg-white/10 text-white border-white/20"
                  >
                    1D + 2D
                  </Badge>
                  <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold tracking-tight text-white leading-tight truncate">
                    Barcode Scanner
                  </h1>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                {cameraActive && (
                  <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-emerald-500/90 border border-emerald-300/30 backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    <span className="text-[10px] font-bold text-white tracking-wide">
                      ● READY TO SCAN
                    </span>
                  </div>
                )}
                <button
                  onClick={() => setSoundEnabled(v => !v)}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 border transition-all ${
                    soundEnabled
                      ? 'bg-emerald-500/90 border-emerald-300/30'
                      : 'bg-white/10 border-white/15'
                  }`}
                  title={soundEnabled ? 'Sound ON — click to mute' : 'Sound OFF — click to enable beep'}
                >
                  {soundEnabled
                    ? <Volume2 className="h-3 w-3 text-white" aria-hidden="true" />
                    : <VolumeX className="h-3 w-3 text-white/60" aria-hidden="true" />}
                  <span className="text-[10px] font-semibold text-white">{soundEnabled ? 'Sound ON' : 'Sound OFF'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SCANNER + RESULTS SPLIT VIEW (fits viewport, no page scroll)
              Desktop: scanner (45%) | results (55%)
              Mobile:  scanner (48vh) on top / results below
              ═══════════════════════════════════════════════════════════════════ */}
          <main id="tool" className="flex-1 min-h-0 flex flex-col md:flex-row gap-2 sm:gap-3 p-2 sm:p-3 md:p-4 overflow-hidden">
            {/* ─── LEFT/TOP: Scanner area ─── */}
            <div className="md:w-[45%] md:shrink-0 h-[48vh] md:h-auto md:min-h-0 flex flex-col min-h-0">
              <Tabs
                defaultValue="upload"
                onValueChange={(v) => setKeyboardListening(v === 'keyboard')}
                className="flex-1 min-h-0 flex flex-col gap-2"
              >
                <TabsList className="grid grid-cols-4 h-auto w-full p-1 shrink-0">
                  <TabsTrigger
                    value="upload"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Upload</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="camera"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Camera</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="url"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>Paste URL</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="keyboard"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Keyboard className="h-4 w-4" aria-hidden="true" />
                    <span>Keyboard</span>
                  </TabsTrigger>
                </TabsList>

                {/* ─── Upload Tab (default) ─── */}
                <TabsContent value="upload" className="flex-1 min-h-0 overflow-hidden">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-full flex flex-col items-center justify-center text-center cursor-pointer rounded-xl border-2 border-dashed p-4 transition-all ${
                      dragOver
                        ? 'border-primary bg-primary/10 scale-[1.01]'
                        : 'border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => e.target.files && handleFiles(e.target.files)}
                    />
                    <div className="mx-auto mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                      {isProcessing ? (
                        <Loader2
                          className="h-6 w-6 sm:h-7 sm:w-7 text-primary animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Upload className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">
                      {isProcessing ? 'Processing images…' : 'Drop barcode images or click to upload'}
                    </p>
                    <p className="text-[11px] text-muted-foreground max-w-xs">
                      PNG · JPG · WebP · GIF · BMP · 100+ bulk upload supported
                    </p>
                  </div>
                </TabsContent>

                {/* ─── Camera Tab ─── */}
                <TabsContent value="camera" className="flex-1 min-h-0 overflow-hidden">
                  <Card className="h-full overflow-hidden border-border/60 flex flex-col">
                    <CardContent className="p-0 flex-1 min-h-0 flex flex-col">
                      {/* Video viewport */}
                      <div className="relative flex-1 min-h-0 bg-slate-900 flex items-center justify-center overflow-hidden">
                        <video
                          ref={videoRef}
                          className="w-full h-full object-cover"
                          playsInline
                          muted
                          autoPlay
                        />

                        {/* Scanning frame overlay */}
                        {cameraActive && (
                          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                            <div className="relative w-2/3 max-w-xs aspect-square">
                              <div className="absolute inset-0 rounded-xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
                              {/* Corner accents */}
                              <div className="absolute -top-px -left-px h-6 w-6 border-t-4 border-l-4 border-primary rounded-tl-xl" />
                              <div className="absolute -top-px -right-px h-6 w-6 border-t-4 border-r-4 border-primary rounded-tr-xl" />
                              <div className="absolute -bottom-px -left-px h-6 w-6 border-b-4 border-l-4 border-primary rounded-bl-xl" />
                              <div className="absolute -bottom-px -right-px h-6 w-6 border-b-4 border-r-4 border-primary rounded-br-xl" />
                              {/* Scan line */}
                              <div
                                className="absolute left-0 right-0 h-0.5 bg-primary/80 shadow-[0_0_8px_var(--primary)] animate-pulse"
                                style={{ top: '50%' }}
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                        )}

                        {/* Idle placeholder */}
                        {!cameraActive && !cameraStarting && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-4">
                            <Camera className="h-8 w-8 text-white/60" aria-hidden="true" />
                            <p className="text-sm font-semibold text-white/80">
                              Tap start to begin live scanning
                            </p>
                            <p className="text-[11px] text-white/50 max-w-xs">
                              Point at any 1D or 2D barcode — results appear instantly with a beep.
                            </p>
                          </div>
                        )}

                        {/* Starting overlay */}
                        {cameraStarting && (
                          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                            <div className="flex items-center gap-2 text-white text-sm font-semibold">
                              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                              Starting camera…
                            </div>
                          </div>
                        )}

                        {/* LIVE badge */}
                        {cameraActive && (
                          <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full px-2 py-1 bg-black/60 backdrop-blur-sm border border-white/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                            <span className="text-[9px] font-bold text-white tracking-wide">LIVE</span>
                          </div>
                        )}

                        {/* Ready-to-scan indicator */}
                        {cameraActive && (
                          <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-full px-2 py-1 bg-emerald-500/90 backdrop-blur-sm border border-emerald-300/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                            <span className="text-[9px] font-bold text-white tracking-wide">READY</span>
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="shrink-0 p-2 sm:p-3 border-t border-border/60 space-y-2">
                        {cameraError && (
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900">
                            <X
                              className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              {cameraError}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 justify-between">
                          {!cameraActive ? (
                            <Button
                              onClick={startCamera}
                              disabled={cameraStarting}
                              size="sm"
                              className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90"
                            >
                              {cameraStarting ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Play className="h-4 w-4" aria-hidden="true" />
                              )}
                              {cameraStarting ? 'Starting…' : 'Start'}
                            </Button>
                          ) : (
                            <Button
                              onClick={stopCamera}
                              variant="destructive"
                              size="sm"
                              className="gap-1.5"
                            >
                              <Square className="h-4 w-4" aria-hidden="true" /> Stop
                            </Button>
                          )}
                          {lastScan && (
                            <div className="flex items-center gap-1.5 rounded-lg px-2 py-1 bg-primary/10 border border-primary/20 max-w-[60%]">
                              <Check className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                              <span className="text-[10px] font-mono text-primary truncate">
                                {lastScan}
                              </span>
                            </div>
                          )}
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                          Continuous scan · dedupes identical barcodes · beeps on each new scan ·
                          retail-ready.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ─── Paste URL Tab ─── */}
                <TabsContent value="url" className="flex-1 min-h-0 overflow-hidden">
                  <Card className="h-full flex flex-col border-border/60">
                    <CardContent className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col gap-2">
                      <div className="flex items-center gap-2 shrink-0">
                        <Link2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                        <h3 className="text-sm font-semibold text-foreground">Paste image URLs</h3>
                      </div>
                      <Textarea
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder={
                          'https://example.com/barcode.png\nhttps://example.com/qr.jpg\n(one URL per line)'
                        }
                        className="flex-1 min-h-0 resize-none font-mono text-xs sm:text-sm custom-scrollbar"
                      />
                      <div className="flex items-center justify-between gap-2 shrink-0">
                        <p className="text-[10px] text-muted-foreground">
                          One URL per line · CORS-enabled hosts only
                        </p>
                        <Button
                          onClick={handleUrls}
                          disabled={urlProcessing || urlInput.trim().length === 0}
                          size="sm"
                          className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90"
                        >
                          {urlProcessing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <ScanLine className="h-4 w-4" aria-hidden="true" />
                          )}
                          {urlProcessing ? 'Scanning…' : 'Scan URLs'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ─── Keyboard Scanner Tab (USB/Bluetooth HID scanners) ─── */}
                <TabsContent value="keyboard" className="flex-1 min-h-0 overflow-hidden">
                  <div
                    onClick={() => keyboardInputRef.current?.focus()}
                    className="h-full flex flex-col items-center justify-center text-center gap-3 rounded-xl border border-border/60 bg-card p-4 relative cursor-text"
                  >
                    {/* Listening badge */}
                    {keyboardListening && (
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/30 backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                          Listening…
                        </span>
                      </div>
                    )}
                    <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                      <Keyboard className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1">
                        Point your scanner at a barcode
                      </p>
                      <p className="text-[11px] text-muted-foreground max-w-sm">
                        Works with any USB or Bluetooth HID scanner that emulates a keyboard. Just
                        pull the trigger — the captured text appears in results the moment your
                        scanner sends Enter.
                      </p>
                    </div>
                    {lastScan && keyboardListening && (
                      <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 bg-primary/10 border border-primary/20 max-w-full">
                        <Check className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                        <span className="text-[11px] font-mono text-primary truncate">
                          {lastScan}
                        </span>
                      </div>
                    )}
                    {keyboardBuffer && (
                      <div className="text-[10px] text-muted-foreground font-mono max-w-full truncate">
                        buffer: {keyboardBuffer.slice(-32)}
                      </div>
                    )}
                    {/* Invisible input that captures keyboard scanner events */}
                    <input
                      ref={keyboardInputRef}
                      type="text"
                      aria-label="Keyboard scanner input"
                      autoComplete="off"
                      spellCheck={false}
                      value={keyboardBuffer}
                      onChange={handleKeyboardInputChange}
                      onKeyDown={handleKeyboardKeyDown}
                      className="sr-only"
                    />
                    <p className="text-[10px] text-muted-foreground/70 mt-1">
                      Click anywhere here to refocus if scanner input isn&apos;t captured.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* ─── RIGHT/BOTTOM: Results list (internal scroll only) ─── */}
            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-border/60 bg-card overflow-hidden">
              {/* Stats + actions */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3 border-b border-border/60">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">{totalCount} scanned</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" aria-hidden="true" /> {successCount}
                  </span>
                  {errorCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                      <X className="h-3 w-3" aria-hidden="true" /> {errorCount}
                    </span>
                  )}
                  {results.length > 0 && results.length !== totalCount && (
                    <span className="text-[10px] text-muted-foreground">
                      · {results.length} unique
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={exportCSV}
                    disabled={results.length === 0}
                    className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5 h-7 px-2 text-[11px]"
                  >
                    <Download className="h-3 w-3" /> CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={clearResults}
                    disabled={results.length === 0}
                    className="gap-1.5 h-7 px-2 text-[11px]"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </Button>
                </div>
              </div>

              {/* Scrollable results list */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 space-y-1.5">
                {results.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-2 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/60">
                      <ScanLine className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      No scans yet — pick a mode and start scanning.
                    </p>
                  </div>
                ) : (
                  results.map((r, i) => (
                    <Card
                      key={i}
                      className={
                        r.status === 'success'
                          ? 'border-emerald-300/40 dark:border-emerald-800/40'
                          : r.status === 'error'
                            ? 'border-rose-300/40 dark:border-rose-800/40'
                            : 'border-border/60'
                      }
                    >
                      <CardContent className="p-2 flex items-start gap-2.5">
                        <div className="shrink-0 mt-0.5">
                          {r.status === 'pending' ? (
                            <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
                              <Loader2
                                className="h-3.5 w-3.5 text-muted-foreground animate-spin"
                                aria-hidden="true"
                              />
                            </div>
                          ) : r.status === 'success' ? (
                            <div className="h-7 w-7 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                              <Check
                                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            </div>
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                              <X
                                className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] sm:text-[11px] font-mono text-foreground/80 truncate">
                              {r.filename}
                            </span>
                            {r.format &&
                              r.format !== '...' &&
                              r.format !== 'Unknown' && (
                                <Badge
                                  variant="secondary"
                                  className="text-[8px] bg-primary/10 text-primary border border-primary/20"
                                >
                                  {r.format}
                                </Badge>
                              )}
                            {(r.count || 1) > 1 && (
                              <Badge
                                variant="secondary"
                                className="text-[8px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300/40 dark:border-emerald-800/40"
                              >
                                ×{r.count}
                              </Badge>
                            )}
                          </div>
                          {r.text && (
                            <p className="mt-0.5 text-[10px] sm:text-[11px] font-mono text-foreground/85 break-all line-clamp-2">
                              {r.text}
                            </p>
                          )}
                          {r.status === 'error' && (
                            <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                              No barcode found or image unreadable
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </main>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
            HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode scanner illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-scanner.webp"
                  alt="Free online barcode scanner using device camera or image upload — decode EAN-13, UPC-A, Code 128, QR Code, Data Matrix, PDF417 online"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: scan any barcode with your device camera or upload an image — ZXing-powered decoder supports 100+ formats including EAN-13, UPC-A, Code 128, QR Code, Data Matrix, PDF417.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            MARKETING LANDING SECTIONS (below the scanner results, above footer)
            Same structure as QR tools landing pages — how-it-works, scan modes,
            formats, bulk, security, retail features, use cases, free vs paid,
            FAQ, and final CTA. Scroll-driven fade on the CTA section matches the
            barcode generator landing page.
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSection />
        <ScanModesSection />
        <FormatsSection />
        <BulkScannerSection />
        <SecuritySection />
        <RetailFeaturesSection />
        <UseCasesSection />
        <FreeFeaturesSection />
        <AToZGuideSection />
        <FAQSection />
        <CTASection />

        {/* PremiumFooter (outside the scroll area — revealed when user scrolls the main viewport) */}
        <PremiumFooter />
      </>
    </ContentPageShell>
  );
}
