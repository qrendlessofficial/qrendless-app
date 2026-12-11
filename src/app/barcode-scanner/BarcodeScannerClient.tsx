'use client';

import { IMAGE_MAX_FILE_BYTES } from '@/lib/image-size-guard';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { ZX_FORMAT_NAMES } from '@/lib/barcode-decode';
import { decodeScanImage, startCameraRescue } from '@/lib/scan-engine';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
  SwitchCamera,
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
import { StarButton } from '@/components/shared/GeneratorToolShell';
import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';
import { FeatureList, HowItWorksSteps, ToolFaq } from '@/components/shared/ToolLanding';

// F1.2: ZXing's BarcodeFormat is a numeric enum — String(enumValue) rendered
// "10" instead of a format name, and AZTEC (0) hit the falsy `||` → 'Unknown'.
// Values verified against node_modules/@zxing/library/esm/core/BarcodeFormat.js.
// (ZX_FORMAT_NAMES now lives in @/lib/barcode-decode — shared with the verifier
// so every tool reports identical format labels. The camera path below imports
// it from there.)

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
      <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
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
    <HowItWorksSteps
      id="how-it-works"
      title="Decode Any Barcode in 3 Steps"
      sub="Upload an image, point your camera, paste a URL, or fire a USB scanner — instant in-browser decode, then copy or export the results. The fastest free barcode scanner online."
      steps={MARKETING_HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
      band="muted"
    />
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
    <FeatureList
      title="Built for POS, Inventory & Cycle Counts"
      sub="Retail-grade features that match a dedicated handheld scanner: toggleable sound beep, duplicate counting, continuous scanning, USB / Bluetooth HID support, and CSV export that drops straight into your WMS."
      features={RETAIL_FEATURES}
      band="light"
    />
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

// ─── Section 9: FAQ ──────────────────────────────────────────────────────────

function FAQSection() {
  return (
    <ToolFaq
      title="Frequently Asked Questions"
      sub="Quick answers to the most common questions about this free online barcode decoder."
      faqs={FAQ_ITEMS}
      band="light"
    />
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
        <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold tracking-[-0.03em] text-white mb-2 sm:mb-3">
          Ready to Decode Your Barcodes?
        </h2>
        <p className="text-[11px] sm:text-sm text-white/85 mb-4 sm:mb-5 max-w-xl mx-auto leading-relaxed">
          Scan from camera, upload 100+ images, paste remote URLs, or fire a USB scanner — all 13+ barcode
          formats, retail duplicate counting, beep on scan, and CSV export.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-5 sm:mb-6">
          <a
            href="/barcode-generator/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
          >
            <Barcode className="h-4 w-4" /> Generate a Barcode
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </a>
          <a
            href="#how-it-works"
            className="inline-flex items-center min-h-[44px] sm:min-h-0 gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold transition-all active:scale-95"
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
  id: string;
  filename: string;
  format: string;
  text: string | null;
  status: 'success' | 'error' | 'pending';
  /** Number of accepted reads for grouped rows (camera / HID retail counting). */
  count: number;
  /** Timestamp of the latest read for this row (shown in the list + CSV). */
  at: number;
  /** Camera / keyboard rows group repeat reads into one ×N row (retail mode).
   *  Upload / URL / bulk rows are per-event — every file lands as its own row. */
  grouped?: boolean;
}

/** Rows kept in memory — invisible guard; rendering is capped separately. */
const MAX_KEPT_RESULTS = 2000;
/** Render cap for the results list — the rest stays one "show all" away. */
const RESULTS_RENDER_CAP = 150;
const SCAN_COOLDOWN_MS = 800;

export default function BarcodeScannerClient() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Camera mode state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  // BS-2 (mobile audit): rear camera is the scanning default; front camera is a
  // deliberate user choice. decodeFromVideoDevice(null) lets the browser pick
  // its default device (often the FRONT camera on phones) — wrong for scanning.
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [multiCamera, setMultiCamera] = useState(false);
  // BS-3 (mobile audit): torch/flashlight for low-light scanning — only shown
  // when the active video track actually supports it (Android Chrome; iOS Safari
  // does not expose torch and the button stays hidden there).
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [lastScan, setLastScan] = useState<string | null>(null);

  // URL mode state
  const [urlInput, setUrlInput] = useState('');
  const [urlProcessing, setUrlProcessing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // beep OFF by default — user can toggle on

  // Keyboard scanner state
  const [keyboardListening, setKeyboardListening] = useState(false);
  const [keyboardBuffer, setKeyboardBuffer] = useState('');

  // F1.1: track the active tab — leaving the Camera tab must stop the stream
  const [activeTab, setActiveTab] = useState('upload');

  // F1.8: per-row copy feedback, keyed by row text ('Copied' / failure note)
  const [copyFeedback, setCopyFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  // MOBILE UX (this audit): on phones the Results panel sits below the fold — the
  // input card alone is 30rem tall. Without feedback the user taps upload, the
  // decode succeeds, and the screen shows nothing changed. On <lg viewports we
  // smooth-scroll the Results card into view (debounced so a 100-file batch
  // scrolls once, not 100 times) and flash its ring so the eye lands on it.
  // Desktop is side-by-side — nothing to scroll.
  const resultsCardRef = useRef<HTMLDivElement>(null);
  const resultsFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultsScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevResultsLenRef = useRef(0);
  const [resultsFlash, setResultsFlash] = useState(false);

  useEffect(() => {
    const len = results.length;
    const prev = prevResultsLenRef.current;
    prevResultsLenRef.current = len;
    if (len <= prev) return; // cleared or shrunk — nothing new to reveal
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) return; // desktop: card always visible
    if (resultsScrollTimerRef.current) clearTimeout(resultsScrollTimerRef.current);
    resultsScrollTimerRef.current = setTimeout(() => {
      const card = resultsCardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight - 24) return; // already on screen — no jump
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setResultsFlash(true);
      if (resultsFlashTimerRef.current) clearTimeout(resultsFlashTimerRef.current);
      resultsFlashTimerRef.current = setTimeout(() => setResultsFlash(false), 1800);
    }, 350);
    return () => {
      if (resultsScrollTimerRef.current) clearTimeout(resultsScrollTimerRef.current);
    };
  }, [results.length]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<{ reset: () => void } | null>(null);
  const lastCameraTextRef = useRef<string | null>(null);
  const lastCameraTimeRef = useRef<number>(0);
  const cameraScanCountRef = useRef(0);
  const cameraRescueStopRef = useRef<(() => void) | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const keyboardInputRef = useRef<HTMLInputElement>(null);
  const keyboardBufferRef = useRef<string>('');
  const keyboardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardScanCountRef = useRef(0);
  const copyFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Result ids + a sound ref (the camera decode callback captures callbacks
  // once at start — a state-dependent beep closure went stale mid-session;
  // the ref keeps the beep toggle live without restarting the camera).
  const resultIdRef = useRef(0);
  const soundRef = useRef(false);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  // Concurrency guards — double-clicking upload/drop used to start a second
  // parallel decode loop over the same files (doubled rows + doubled CPU).
  const processingRef = useRef(false);
  const bulkBusyRef = useRef(false);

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
      if (copyFeedbackTimerRef.current) clearTimeout(copyFeedbackTimerRef.current);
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

  // ─── Result-row helpers ─────────────────────────────────────────────────
  const nextResultId = () => `r${++resultIdRef.current}`;

  /** Per-event row — every upload / URL / bulk decode lands as its own row
   *  so the bulk list always shows the FULL list (never collapsed away). */
  const addScanRow = useCallback(
    (entry: { filename: string; format: string; text: string | null; status: 'success' | 'error' }) => {
      setResults((prev) =>
        [
          {
            id: nextResultId(),
            filename: entry.filename,
            format: entry.format,
            text: entry.text,
            status: entry.status,
            count: 1,
            at: Date.now(),
          },
          ...prev,
        ].slice(0, MAX_KEPT_RESULTS),
      );
      if (entry.status === 'success' && entry.text) {
        setLastScan(entry.text);
        if (soundRef.current) playBeep();
      }
    },
    [playBeep],
  );

  // ─── Add or increment a scan result (camera / HID retail deduplication) ────
  // Repeat reads of the same code increment the ×N counter IN PLACE (the row
  // no longer jumps to the top on every read — order stays stable, and the
  // counter badge is now big and bold so continuous scanning is visible).
  const addScanResult = useCallback(
    (entry: { filename: string; format: string; text: string; status: 'success' }) => {
      setResults((prev) => {
        // Find existing entry with the same decoded text (retail duplicate counting)
        const idx = prev.findIndex(
          (r) => r.text === entry.text && r.status === 'success',
        );
        if (idx >= 0) {
          const updated = prev.map((r, i) =>
            i === idx
              ? {
                  ...r,
                  count: (r.count || 1) + 1,
                  format: entry.format || r.format,
                  filename: entry.filename,
                  at: Date.now(),
                }
              : r,
          );
          return updated.slice(0, MAX_KEPT_RESULTS);
        }
        return [
          {
            id: nextResultId(),
            filename: entry.filename,
            format: entry.format,
            text: entry.text,
            status: 'success' as const,
            count: 1,
            at: Date.now(),
            grouped: true,
          },
          ...prev,
        ].slice(0, MAX_KEPT_RESULTS);
      });
      setLastScan(entry.text);
      if (soundRef.current) playBeep();
    },
    [playBeep],
  );

  // ─── Image decode (file or fetched blob) ────────────────────────────────────
  const decodeImage = useCallback(
    async (file: File, label?: string): Promise<Omit<ScanResult, 'id' | 'at' | 'count'>> => {
      const result: Omit<ScanResult, 'id' | 'at' | 'count'> = {
        filename: label || file.name,
        format: 'Unknown',
        text: null,
        status: 'pending',
      };

      try {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.src = url;

        try {
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Image could not be loaded'));
          });

          // Decode ladder (shared lib): as-is -> quiet-zone rescue -> TRY_HARDER
          // -> PURE_BARCODE -> inverted, then the damage-rescue escalation
          // (contrast stretch, Otsu, inversion, upscale, rotation, second
          // engines) for worn, low-quality, and stylized codes.
          const hits = await decodeScanImage(img);
          if (hits.length > 0) {
            result.format = hits[0].format;
            result.text = hits[0].text;
            result.status = 'success';
          } else {
            result.status = 'error';
            result.text = 'No barcode found in this image';
          }
        } catch (e) {
          // F1.3: differentiate image-load failure from decode not-found
          result.status = 'error';
          result.text =
            e instanceof Error && e.message === 'Image could not be loaded'
              ? 'Image could not be loaded'
              : 'No barcode found in this image';
        } finally {
          // F1.4: release the blob URL on every path — failed decodes leaked it
          URL.revokeObjectURL(url);
        }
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
      if (processingRef.current) return; // one decode loop at a time
      const allFiles = Array.from(files);
      const fileArray = allFiles.filter((f) => f.type.startsWith('image/'));
      // F1.6: surface skipped non-image files instead of dropping them silently
      const skipped = allFiles.filter((f) => !f.type.startsWith('image/'));
      for (const f of skipped) {
        addScanRow({
          filename: f.name,
          format: '—',
          text: `Skipped — not an image${f.type ? ` (${f.type})` : ''}`,
          status: 'error',
        });
      }
      if (fileArray.length === 0) return;
      const rejected = fileArray.filter((f) => f.size > IMAGE_MAX_FILE_BYTES);
      for (const f of rejected) {
        addScanRow({ filename: f.name, format: '—', text: 'Image too large (over 50 MB) — use a smaller image.', status: 'error' });
      }
      const scannable = fileArray.filter((f) => f.size <= IMAGE_MAX_FILE_BYTES);
      if (scannable.length === 0) return;

      processingRef.current = true;
      setIsProcessing(true);
      // Process files one by one — each file lands as its own row (full bulk
      // list), and a small yield between files keeps the tab responsive.
      for (let i = 0; i < scannable.length; i++) {
        const result = await decodeImage(scannable[i]);
        addScanRow({ filename: result.filename, format: result.format, text: result.text, status: result.status === 'success' && result.text ? 'success' : 'error' });
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
      processingRef.current = false;
      setIsProcessing(false);
    },
    [decodeImage, addScanRow],
  );

  // ─── Bulk mode (5th tab): decode EVERY barcode in each uploaded image ───────
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const handleBulkFiles = useCallback(
    async (files: FileList | File[]) => {
      if (bulkBusyRef.current) return; // one bulk loop at a time
      const arr = Array.from(files).filter(
        (f) => f.type.startsWith('image/') && f.size <= IMAGE_MAX_FILE_BYTES,
      );
      if (arr.length === 0) return;
      bulkBusyRef.current = true;
      setBulkBusy(true);
      for (const f of arr) {
        let url: string | null = null;
        try {
          const img = new Image();
          url = URL.createObjectURL(f);
          img.src = url;
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Image could not be loaded'));
          });
          // multi: true → the region scan keeps going after the first hit,
          // so every barcode in a multi-code photo is captured.
          const hits = await decodeScanImage(img, { multi: true });
          if (hits.length === 0) {
            addScanRow({ filename: f.name, format: '—', text: 'No barcode found in this image', status: 'error' });
          } else {
            // Reverse iteration + top-insert keeps hit #1 at the top of the list.
            for (let idx = hits.length - 1; idx >= 0; idx--) {
              const h = hits[idx];
              addScanRow({
                filename: hits.length > 1 ? `${f.name} · ${idx + 1}/${hits.length}` : f.name,
                format: h.format,
                text: h.text,
                status: 'success',
              });
            }
          }
        } catch {
          addScanRow({ filename: f.name, format: '—', text: 'Image could not be loaded', status: 'error' });
        } finally {
          // F1.4: release the blob URL on every path — failed decodes leaked it
          if (url) URL.revokeObjectURL(url);
          // Yield between images — UI paints, spinner animates, no freeze.
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }
      bulkBusyRef.current = false;
      setBulkBusy(false);
    },
    [addScanRow],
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
        let res: Response;
        try {
          res = await fetch(url, { mode: 'cors' });
        } catch {
          // Network + CORS failures both surface as a generic TypeError here
          throw new Error('Fetch failed — the host is unreachable or blocks cross-origin (CORS) requests');
        }
        if (!res.ok) throw new Error(`Fetch failed (HTTP ${res.status})`);
        const blob = await res.blob();
        // F1.7: some CDNs serve images without an image/* MIME type (empty
        // string or application/octet-stream). Only reject clearly non-image
        // content types — the decoder fails gracefully per-row otherwise.
        const mime = blob.type.split(';')[0].trim().toLowerCase();
        if (/^(text\/|video\/|application\/(json|xml|xhtml\+xml|javascript|ecmascript|pdf|zip|gzip))/.test(mime)) {
          throw new Error(`Not an image — server returned Content-Type "${blob.type}"`);
        }
        const file = new File([blob], 'url-image', { type: blob.type });
        const decoded = await decodeImage(file, label);
        result.format = decoded.format;
        result.text = decoded.text;
        result.status = decoded.status;
      } catch (e) {
        // F1.5: keep the actual failure reason in the row instead of a generic one
        result.status = 'error';
        result.text = e instanceof Error && e.message ? e.message : 'URL fetch failed';
      }

      if (result.status === 'success' && result.text) {
        addScanRow({ filename: label, format: result.format, text: result.text, status: 'success' });
      } else {
        addScanRow({ filename: label, format: result.format, text: result.text, status: 'error' });
      }
      // Yield between URLs — the spinner and list stay live during batches.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    setUrlProcessing(false);
  }, [urlInput, decodeImage, addScanRow]);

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
      // Instant cadence: ZXing's default is 500 ms between decode attempts —
      // the #1 cause of "verry delay" scans. 90 ms ≈ 5x faster first hit.
      const reader = new BrowserMultiFormatReader(undefined, 90);
      readerRef.current = reader;
      lastCameraTextRef.current = null;
      lastCameraTimeRef.current = 0;
      cameraScanCountRef.current = 0;

      // BS-2: request the REAR camera explicitly (facingMode 'environment') at a
      // sane scan resolution instead of the browser-default device.
      await reader.decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        videoRef.current as HTMLVideoElement,
        (result: unknown, err: unknown) => {
          if (result && typeof result === 'object') {
            const r = result as {
              getText?: () => string;
              getBarcodeFormat?: () => unknown;
            };
            const text = r.getText?.() ?? null;
            // F1.2: map the numeric ZXing enum to a readable label
            const fmtRaw: unknown = r.getBarcodeFormat?.();
            const fmt =
              typeof fmtRaw === 'number' ? (ZX_FORMAT_NAMES[fmtRaw] ?? 'Unknown') : 'Unknown';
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
      setTorchOn(false);

      // Damage-rescue camera pass — catches worn / low-contrast / stylized
      // codes the live reader misses. Same ladder as the single QR scanner fix.
      cameraRescueStopRef.current?.();
      cameraRescueStopRef.current = startCameraRescue(
        () => videoRef.current as HTMLVideoElement | null,
        (hit) => {
          const now = Date.now();
          if (
            hit.text === lastCameraTextRef.current &&
            now - lastCameraTimeRef.current < SCAN_COOLDOWN_MS
          )
            return;
          lastCameraTextRef.current = hit.text;
          lastCameraTimeRef.current = now;
          cameraScanCountRef.current += 1;
          addScanResult({
            filename: `Camera #${cameraScanCountRef.current}`,
            format: hit.format,
            text: hit.text,
            status: 'success',
          });
        },
      );
      // BS-2/BS-3: after permission is granted, enumerate cameras (switch UI) and
      // probe the active track's torch capability.
      try {
        const stream = (videoRef.current as HTMLVideoElement | null)?.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks?.()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as { torch?: boolean } | undefined;
          setTorchSupported(Boolean(caps?.torch));
        } else {
          setTorchSupported(false);
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        setMultiCamera(devices.filter((d) => d.kind === 'videoinput').length > 1);
      } catch {
        setTorchSupported(false);
        setMultiCamera(false);
      }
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
  }, [addScanResult, facingMode]);

  // BS-2: flip front/rear camera — stop the current stream, restart with the
  // other facingMode. The <video> element is reused by ZXing.
  const switchCamera = useCallback(() => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    setTorchOn(false);
    setTorchSupported(false);
    // restart synchronously after the state flip
    cameraRescueStopRef.current?.();
    cameraRescueStopRef.current = null;
    try {
      readerRef.current?.reset();
    } catch {
      // ignore
    }
    readerRef.current = null;
    const video = videoRef.current;
    if (video?.srcObject) {
      const stream = video.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    setCameraActive(false);
    // startCamera reads facingMode from state — defer to next tick so the
    // flipped value is committed.
    setTimeout(() => { void startCameraRef.current?.(); }, 50);
  }, [facingMode]);

  // BS-3: toggle torch on the active video track (capability probed at start).
  const toggleTorch = useCallback(async () => {
    const video = videoRef.current;
    const track = (video?.srcObject as MediaStream | null)?.getVideoTracks?.()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }, [torchOn]);

  // Keep a live ref to startCamera so switchCamera can restart without stale
  // closures (startCamera depends on facingMode state).
  const startCameraRef = useRef<() => void | Promise<void> | undefined>(undefined);
  useEffect(() => {
    startCameraRef.current = startCamera;
  }, [startCamera]);

  const stopCamera = useCallback(() => {
    cameraRescueStopRef.current?.();
    cameraRescueStopRef.current = null;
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

  // F1.1: Radix Tabs unmount the inactive panel — switching away from the
  // Camera tab detached the <video> while the MediaStream and ZXing decode
  // loop kept running. Stop the camera whenever the active tab is not
  // 'camera'. (reader.reset() → stopStreams() stops the tracks even though
  // videoRef.current is already null after the panel unmounts.)
  useEffect(() => {
    if (activeTab !== 'camera' && cameraActive) {
      stopCamera();
    }
  }, [activeTab, cameraActive, stopCamera]);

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
    setShowAllResults(false);
  }, []);

  // F1.8: one-click copy of the decoded value. safeCopyToClipboard never
  // throws and reports real success (see src/lib/clipboard.ts).
  const handleCopyResult = useCallback(async (text: string | null) => {
    if (!text) return;
    const ok = await safeCopyToClipboard(text);
    setCopyFeedback({ text, ok });
    if (copyFeedbackTimerRef.current) clearTimeout(copyFeedbackTimerRef.current);
    copyFeedbackTimerRef.current = setTimeout(() => setCopyFeedback(null), ok ? 1600 : 3200);
  }, []);

  // ─── Results stats (live chips) + duplicate marking + render cap ───────────
  const [showAllResults, setShowAllResults] = useState(false);
  const successCount = results.filter((r) => r.status === 'success').length;
  const errorCount = results.filter((r) => r.status === 'error').length;
  const totalScans = results.reduce((sum, r) => sum + (r.count || 1), 0);
  const uniqueCount = useMemo(
    () =>
      new Set(
        results.filter((r) => r.status === 'success' && r.text).map((r) => r.text as string),
      ).size,
    [results],
  );
  // Per-event rows that repeat an earlier value get a small "dup" flag —
  // grouped (camera/HID) rows already show the ×N counter instead.
  const dupRowIds = useMemo(() => {
    const seen = new Set<string>();
    const marks = new Set<string>();
    for (const r of results) {
      if (r.status !== 'success' || !r.text) continue;
      if (seen.has(r.text)) marks.add(r.id);
      else seen.add(r.text);
    }
    return marks;
  }, [results]);
  const visibleResults = useMemo(
    () => (showAllResults ? results : results.slice(0, RESULTS_RENDER_CAP)),
    [results, showAllResults],
  );
  const fmtRowTime = (at: number) => {
    const d = new Date(at);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <ContentPageShell>
      <>
        {/* ═══════════════════════════════════════════════════════════════════
            PAGE WRAPPER (Blueprint Bench — normal document scroll)
            ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex min-h-dvh flex-col">
          {/* ═══════════════════════════════════════════════════════════════════
              HEADER (Blueprint Bench — logo icon + tagline + badges)
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="qre-grid">
            <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><ScanLine className="h-5 w-5" /></div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Barcode Scanner</h1>
                  </div>
                  <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Camera live scanning, 100+ image bulk upload, paste URL fetch-and-decode, and USB / Bluetooth keyboard scanner support — every workflow in one free tool.</p>
                </div>
                <div className="mt-1 flex shrink-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                  <StarButton />
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              TOOL SPLIT VIEW (Blueprint Bench): scanner (left) | results (right)
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="qre-grid scroll-mt-14" id="tool">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="w-full">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
                  {/* ─── LEFT: Scanner input + camera preview ─── */}
                  <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</div>
                      <div className="flex items-center gap-2">
                        {cameraActive && (
                          <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-emerald-500/90 border border-emerald-300/30">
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
                              : 'bg-muted/40 border-border'
                          }`}
                          title={soundEnabled ? 'Sound ON — click to mute' : 'Sound OFF — click to enable beep'}
                        >
                          {soundEnabled
                            ? <Volume2 className="h-3 w-3 text-white" aria-hidden="true" />
                            : <VolumeX className="h-3 w-3 text-muted-foreground" aria-hidden="true" />}
                          <span className={`text-[10px] font-semibold ${soundEnabled ? 'text-white' : 'text-muted-foreground'}`}>{soundEnabled ? 'Sound ON' : 'Sound OFF'}</span>
                        </button>
                      </div>
                    </div>
                    <Tabs
                      defaultValue="upload"
                      onValueChange={(v) => {
                        setActiveTab(v);
                        setKeyboardListening(v === 'keyboard');
                      }}
                      // BS-1 (mobile audit): 24rem collapsed the camera preview to
                      // ~139px tall — unusable viewfinder. 30rem on mobile gives a
                      // real scanner-sized viewport; desktop keeps 24rem.
                      className="flex flex-col gap-2 h-[30rem] sm:h-[24rem]"
                    >
                <TabsList className="grid grid-cols-5 h-auto w-full p-1 shrink-0">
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
                  <TabsTrigger
                    value="bulk"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>Bulk</span>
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
                            {/* BS-5: 10px floor for overlay badges (was 9px) */}
                            <span className="text-[10px] sm:text-[9px] font-bold text-white tracking-wide">LIVE</span>
                          </div>
                        )}

                        {/* Ready-to-scan indicator */}
                        {cameraActive && (
                          <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-full px-2 py-1 bg-emerald-500/90 backdrop-blur-sm border border-emerald-300/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                            <span className="text-[10px] sm:text-[9px] font-bold text-white tracking-wide">READY</span>
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="shrink-0 p-2 sm:p-3 border-t border-border/60 space-y-2">
                        {cameraError && (
                          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 space-y-2">
                            <div className="flex items-start gap-2">
                              <X
                                className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              {/* BS-5: 12px minimum on mobile for readable error text */}
                              <p className="text-xs sm:text-[11px] text-rose-700 dark:text-rose-300">
                                {cameraError}
                              </p>
                            </div>
                            {/* BS-4 (mobile audit): every error gives a next step.
                                Permission errors name the exact fix per platform;
                                every error offers the upload-image fallback so the
                                user is never stuck on a dead end. */}
                            <p className="text-[11px] leading-snug text-rose-700/80 dark:text-rose-300/80 pl-5">
                              {/denied|permission|Dismiss/i.test(cameraError)
                                ? 'How to fix: iOS — tap the aA icon in the address bar → Website Settings → Camera → Allow, then reload. Android/Chrome — tap the lock or camera icon left of the address bar → Permissions → Allow, then reload.'
                                : 'Check that no other app is using the camera, then try again — or scan a saved image instead.'}
                            </p>
                            <div className="pl-5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="min-h-[44px] sm:min-h-0 gap-1.5 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                                onClick={() => setActiveTab('upload')}
                              >
                                <Upload className="h-4 w-4" aria-hidden="true" />
                                Scan an image instead
                              </Button>
                            </div>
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
                            <div className="flex items-center gap-1.5">
                              <Button
                                onClick={stopCamera}
                                variant="destructive"
                                size="sm"
                                className="gap-1.5"
                              >
                                <Square className="h-4 w-4" aria-hidden="true" /> Stop
                              </Button>
                              {/* BS-2: switch front/rear camera — only when the device
                                  exposes more than one video input */}
                              {multiCamera && (
                                <Button
                                  onClick={switchCamera}
                                  variant="outline"
                                  size="sm"
                                  aria-label={`Switch to ${facingMode === 'environment' ? 'front' : 'rear'} camera`}
                                  className="min-h-[44px] sm:min-h-0 min-w-[44px] sm:min-w-0 px-0 sm:px-3"
                                >
                                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              )}
                              {/* BS-3: torch toggle — only when the track supports it */}
                              {torchSupported && (
                                <Button
                                  onClick={() => void toggleTorch()}
                                  variant={torchOn ? 'default' : 'outline'}
                                  size="sm"
                                  aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
                                  aria-pressed={torchOn}
                                  className="min-h-[44px] sm:min-h-0 min-w-[44px] sm:min-w-0 px-0 sm:px-3"
                                >
                                  <Zap className={`h-4 w-4 ${torchOn ? 'text-amber-400' : ''}`} aria-hidden="true" />
                                </Button>
                              )}
                            </div>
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

                        <p className="text-[11px] sm:text-[10px] text-muted-foreground">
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

                {/* ─── Bulk Tab (5th mode — decode EVERY barcode in every image) ─── */}
                <TabsContent value="bulk" className="flex-1 min-h-0 overflow-hidden">
                  <div
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      if (e.dataTransfer?.files?.length) void handleBulkFiles(e.dataTransfer.files);
                    }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => bulkInputRef.current?.click()}
                    className={`h-full flex flex-col items-center justify-center text-center cursor-pointer rounded-xl border-2 border-dashed p-4 transition-all ${
                      dragOver
                        ? 'border-primary bg-primary/10 scale-[1.01]'
                        : 'border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10'
                    }`}
                  >
                    <input
                      ref={bulkInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => e.target.files && handleBulkFiles(e.target.files)}
                    />
                    <div className="mx-auto mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                      {bulkBusy ? (
                        <Loader2
                          className="h-6 w-6 sm:h-7 sm:w-7 text-primary animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Layers className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">
                      {bulkBusy ? 'Scanning every barcode…' : 'Drop images — scan ALL barcodes in each'}
                    </p>
                    <p className="text-[11px] text-muted-foreground max-w-xs">
                      Bulk mode decodes every barcode found per image, including multi-code photos. 100+ images supported.
                    </p>
                  </div>
                </TabsContent>
                    </Tabs>
                  </div>

                  {/* ─── RIGHT: Scan results / decoded output ─── */}
                  <div
                    ref={resultsCardRef}
                    className={`flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6 transition-all duration-500 ${
                      resultsFlash ? 'ring-2 ring-primary/70 shadow-lg shadow-primary/10' : ''
                    }`}
                  >
                    <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Results</div>
                    {/* Screen-reader announcement when scans land (aria-live) */}
                    <div aria-live="polite" className="sr-only">
                      {successCount > 0
                        ? `${successCount} barcode${successCount === 1 ? '' : 's'} decoded`
                        : ''}
                    </div>
                    {/* Stats + actions */}
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2.5 sm:pb-3 border-b border-border/60">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">{totalScans} scanned</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" aria-hidden="true" /> {successCount}
                  </span>
                  {errorCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                      <X className="h-3 w-3" aria-hidden="true" /> {errorCount}
                    </span>
                  )}
                  {uniqueCount > 0 && (
                    <span className="text-[10px] text-muted-foreground">
                      · {uniqueCount} unique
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

              {/* Scrollable results list — full list, render-capped with a
                  "show all" toggle; every scan event stays its own row. */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar max-h-[24rem] p-2 space-y-1.5">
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
                  <>
                    {results.length > RESULTS_RENDER_CAP && !showAllResults && (
                      <button
                        type="button"
                        onClick={() => setShowAllResults(true)}
                        className="w-full min-h-[44px] sm:min-h-7 rounded-md border border-primary/30 bg-primary/5 text-[11px] font-bold text-primary hover:bg-primary/10 transition-colors"
                      >
                        Showing {RESULTS_RENDER_CAP} of {results.length} — show all
                      </button>
                    )}
                    {visibleResults.map((r) => (
                      <Card
                        key={r.id}
                        className={
                          r.status === 'success'
                            ? 'border-emerald-300/40 dark:border-emerald-800/40'
                            : r.status === 'error'
                              ? 'border-rose-300/40 dark:border-rose-800/40'
                              : 'border-border/60'
                        }
                      >
                        <CardContent className="p-2.5 flex items-start gap-2.5">
                          <div className="shrink-0 mt-0.5">
                            {r.status === 'pending' ? (
                              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                <Loader2
                                  className="h-4 w-4 text-muted-foreground animate-spin"
                                  aria-hidden="true"
                                />
                              </div>
                            ) : r.status === 'success' ? (
                              <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                                <Check
                                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                  aria-hidden="true"
                                />
                              </div>
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                                <X
                                  className="h-4 w-4 text-rose-600 dark:text-rose-400"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="text-[10px] sm:text-[11px] font-mono text-muted-foreground truncate max-w-[10rem] sm:max-w-[12rem]"
                                title={r.filename}
                              >
                                {r.filename}
                              </span>
                              {r.format &&
                                r.format !== '...' &&
                                r.format !== 'Unknown' && (
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20"
                                  >
                                    {r.format}
                                  </Badge>
                                )}
                              {(r.count || 1) > 1 && (
                                <Badge
                                  className="text-[11px] font-bold px-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300/50 dark:border-emerald-800/60"
                                >
                                  ×{r.count} scans
                                </Badge>
                              )}
                              {!r.grouped && dupRowIds.has(r.id) && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] font-mono px-1.5 text-amber-600 dark:text-amber-400 border-amber-300/50 dark:border-amber-800/60"
                                >
                                  dup
                                </Badge>
                              )}
                              {r.at > 0 && (
                                <span className="ml-auto font-mono text-[9px] text-muted-foreground/60 shrink-0">
                                  {fmtRowTime(r.at)}
                                </span>
                              )}
                            </div>
                            {r.status === 'success' && r.text && (
                              <p className="mt-1 text-sm sm:text-[15px] font-bold font-mono text-foreground break-all leading-snug">
                                {r.text}
                              </p>
                            )}
                            {r.status === 'error' && (
                              <p className="mt-1 text-xs font-semibold text-muted-foreground/80">
                                {r.text || 'No barcode found or image unreadable'}
                              </p>
                            )}
                            {copyFeedback?.text === r.text && !copyFeedback.ok && (
                              <p className="mt-0.5 text-[10px] text-rose-600 dark:text-rose-400">
                                Copy failed — select the text manually.
                              </p>
                            )}
                          </div>
                          {r.text && (
                            <button
                              type="button"
                              onClick={() => void handleCopyResult(r.text)}
                              className="shrink-0 mt-0.5 flex items-center justify-center rounded-md border border-border/60 bg-muted/40 px-1.5 py-1 min-w-[44px] min-h-[32px] sm:min-w-0 sm:min-h-0 hover:bg-muted transition-colors"
                              aria-label="Copy decoded value to clipboard"
                              title="Copy decoded value"
                            >
                              {copyFeedback?.text === r.text && copyFeedback.ok ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                    {results.length > RESULTS_RENDER_CAP && showAllResults && (
                      <button
                        type="button"
                        onClick={() => setShowAllResults(false)}
                        className="w-full min-h-[44px] sm:min-h-7 rounded-md border border-border/60 bg-muted/40 text-[11px] font-bold text-muted-foreground hover:bg-muted transition-colors"
                      >
                        Collapse list
                      </button>
                    )}
                  </>
                )}
              </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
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
        <FreeFeaturesSection />
        <RelatedBarcodeTools currentHref="/barcode-scanner/" />
        <FAQSection />
        <CTASection />

        {/* PremiumFooter (outside the scroll area — revealed when user scrolls the main viewport) */}
        <PremiumFooter />
      </>
    </ContentPageShell>
  );
}
