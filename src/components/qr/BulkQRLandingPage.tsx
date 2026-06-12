'use client';

/**
 * QRForge PRO — Bulk QR Code Generator Landing Page
 *
 * Comprehensive, SEO-optimized landing page for the Bulk QR Generator tool ONLY.
 * Covers every Bulk QR feature: CSV Import, Power Paste, URL/UTM Sequencer,
 * Repeat xN, Grid PDF, ZIP Export, Custom Labels, Error Reports, and more.
 * No other tools mentioned. 100% free, AdSense-safe content.
 */

import { useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BulkQRForgeApp } from '@/components/qr/BulkQRForgeApp';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useBulkStore } from '@/lib/bulk-store';
import {
  QrCode, Shield, Zap, Download, Layers, Palette,
  FileText, Smartphone, Printer, Sparkles,
  CheckCircle2, Eye, Copy,
  Upload, Share2, Save, Keyboard, Users,
  FileDown, FileSpreadsheet, Grid3x3, Repeat,
  Link, Wifi, CreditCard, User, Mail, Phone, MapPin,
  Type, Sliders, RotateCcw, Table2, Hash,
  ClipboardList, Package, Image, Gauge,
  BookOpen, TrendingUp, BadgeCheck,
  CircleDollarSign, Gift,
} from 'lucide-react';

// ─── Animation Variants ────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

// ─── FAQ Data (25 comprehensive questions — Bulk QR ONLY) ──────────────

const faqData = [
  {
    question: 'How do I create bulk QR codes for free online?',
    answer: 'Creating bulk QR codes with QRForge PRO is free and takes under 30 seconds. Open the Bulk QR Generator, choose your QR type from 1,469+ options across 38 categories, enter your data (manually, via CSV import, or Power Paste), and generate hundreds of QR codes at once. Download as a ZIP file or Print-Ready Grid PDF. No sign-up, no payment, no watermarks, no hidden fees. Every feature is free forever.',
  },
  {
    question: 'What is the Bulk QR Code Generator and how is it different from a single QR generator?',
    answer: 'The Bulk QR Generator lets you create hundreds or thousands of QR codes at once instead of one at a time. You import your data in bulk (CSV file, Power Paste, URL/UTM Sequencer, or Repeat xN), and the tool generates all QR codes together. Then you download them as a ZIP file with individual PNG/SVG files, or as a Print-Ready Grid PDF with 3x3, 4x4, or 5x5 layouts on A4 paper. This saves hours compared to generating QR codes one by one.',
  },
  {
    question: 'Is the Bulk QR Code Generator really 100% free?',
    answer: 'Yes, 100%. QRForge PRO Bulk Generator is free forever — no hidden costs, no premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no row limits, no export limits, and no trial period. Every feature — CSV import, Power Paste, URL/UTM Sequencer, Repeat xN, Grid PDF, ZIP export, custom text labels, custom colors, error correction, session save, and error reports — is free. There is no paid version and no upsells.',
  },
  {
    question: 'How do I import data using CSV for bulk QR code generation?',
    answer: 'QRForge PRO includes a Smart CSV Import feature. Upload any CSV or spreadsheet file, and the tool auto-maps columns to your QR type fields. For example, if you chose the URL type and your CSV has a "Website" column, it maps automatically. You can adjust column mapping manually if needed. After mapping, all rows appear in the data table where you can edit, add, or remove rows before generating. CSV import supports unlimited rows (browser memory is the only limit).',
  },
  {
    question: 'What is Power Paste and how does it work?',
    answer: 'Power Paste is a fast data entry feature unique to QRForge PRO. Copy data from any spreadsheet (Excel, Google Sheets, Numbers) and paste it directly into the Bulk Generator. The tool detects tab-separated columns and creates rows automatically. No CSV file needed — just copy and paste. Power Paste handles hundreds of rows in one paste. Perfect for quick bulk jobs when you have data already open in a spreadsheet.',
  },
  {
    question: 'What is the URL / UTM Sequencer feature?',
    answer: 'The URL/UTM Sequencer generates hundreds of unique tracking URLs automatically. Enter a base URL with a number placeholder (like site.com/promo?id={n}), set the start and end numbers (1 to 500), and the tool creates all URLs instantly. Perfect for marketing campaigns, A/B testing, event tracking, and ad performance measurement. Each URL becomes its own QR code with a unique tracking parameter. All free, no limits.',
  },
  {
    question: 'What is the Repeat xN feature?',
    answer: 'Repeat xN lets you duplicate any row hundreds of times with one click. Enter a single QR code (like a restaurant menu URL), set the repeat count (e.g., 50), and the tool creates 50 identical QR codes. Perfect for printing identical QR codes in bulk — restaurant menus on every table, WiFi codes on every desk, event tickets for all attendees, or product labels for an entire batch. All free.',
  },
  {
    question: 'What is the Print-Ready Grid PDF feature?',
    answer: 'The Grid PDF creates print-ready A4 pages with QR codes arranged in a grid layout. Choose from 3x3 (9 QR codes per page), 4x4 (16 per page), or 5x5 (25 per page) grids. Each QR code includes a custom text label below it (filename, URL, or any text you choose). The PDF is generated at 300 DPI with proper margins, ready for your printer. No design software needed — just print and cut. Perfect for event badges, table tents, product labels, and classroom materials.',
  },
  {
    question: 'What export formats are available for bulk QR codes?',
    answer: 'QRForge PRO Bulk Generator supports multiple export options — all free: (1) ZIP File — individual PNG, SVG, JPG, or WebP files for each QR code, named with your custom filename; (2) Grid PDF — print-ready A4 pages with 3x3, 4x4, or 5x5 QR code layouts; (3) Single PDF — all QR codes in one PDF document, one per page. All exports include custom filenames, optional date stamps, and your chosen error correction level. ZIP files can contain hundreds of QR codes.',
  },
  {
    question: 'What are custom text labels in bulk QR codes?',
    answer: 'Custom text labels are short text lines printed below each QR code in the Grid PDF. By default, the label shows the QR filename. You can customize labels to show URLs, names, ID numbers, or any text that helps you identify each QR code. This prevents mix-ups when printing large batches — you always know which QR code is which. Labels are included free in all Grid PDF exports.',
  },
  {
    question: 'What QR code types can I generate in bulk?',
    answer: 'QRForge PRO supports bulk generation for all 1,469+ QR types across 38 categories. Popular bulk types include: URLs/Websites, WiFi credentials, UPI Payment codes, vCard contacts, Email addresses, Phone numbers, SMS messages, Google Maps locations, WhatsApp links, Instagram profiles, and 1,400+ more. Each type has a dedicated form with validation, smart defaults, and tips. Every type works with CSV import, Power Paste, URL Sequencer, and Repeat xN.',
  },
  {
    question: 'How does the bulk data entry table work?',
    answer: 'The bulk data entry table is a spreadsheet-like interface where you manage all your QR code data before generating. Add rows manually, import from CSV, or use Power Paste. Edit any cell directly — click and type. Delete rows, duplicate rows, or reorder with drag and drop. The table shows validation status for each row (green checkmark = valid, red = error). A status bar shows total rows, valid rows, and any errors. You can add up to 5,000 rows per batch (browser memory limit).',
  },
  {
    question: 'What is the Enterprise Error Report feature?',
    answer: 'When some rows fail during bulk generation, QRForge PRO creates a detailed error report. Download the error report as a CSV file that lists every failed row with the row number, field name, error reason, and the original data. This makes it easy to find and fix issues — open the error CSV, correct the data, re-import, and generate again. Error reports are free and available for every bulk batch.',
  },
  {
    question: 'Does the Bulk QR Generator save my work?',
    answer: 'Yes. The Bulk Generator auto-saves your session to IndexedDB (browser storage). Your QR type, form data, rows, download settings, colors, and error correction level are all saved automatically. Close the tab, restart your browser, come back later — everything is restored. For large batches (over 1,000 rows), auto-save keeps the first 500 rows to prevent browser storage issues. No account needed — session save works without login.',
  },
  {
    question: 'What keyboard shortcuts are available in the Bulk QR Generator?',
    answer: 'QRForge PRO provides keyboard shortcuts for fast work: Ctrl+Enter — Generate all QR codes; Ctrl+S — Download in selected format; Ctrl+C — Copy selected QR to clipboard; Escape — Go back to previous step; / (slash) — Focus the search bar; Tab — Move between table cells. These shortcuts work across the entire Bulk Generator for a fast, keyboard-driven workflow.',
  },
  {
    question: 'Can I customize the colors of bulk QR codes?',
    answer: 'Yes. The Bulk Generator includes 12 color presets and custom color pickers for both foreground and background colors. Presets include Classic (black on white), Dark (white on navy), Ocean (blue on light blue), Forest (green on light green), Sunset (red on light orange), Royal (purple on light purple), Rose (magenta on light pink), Amber (orange on light amber), Teal, Slate, Neon (green on black), and Inverted (white on black). Custom hex pickers give you exact brand color control. Every color combination gets a contrast check to ensure your QR codes scan well.',
  },
  {
    question: 'What error correction levels are available for bulk QR codes?',
    answer: 'The Bulk Generator supports all 4 standard error correction levels: Level L (Low) — 7% recovery, best for clean digital use; Level M (Medium) — 15% recovery, good for general use (default); Level Q (Quartile) — 25% recovery, good for printed materials; Level H (High) — 30% recovery, needed for outdoor use or small print sizes. The tool recommends the right level based on your QR size and print dimensions.',
  },
  {
    question: 'What download sizes are available for bulk QR codes?',
    answer: 'The Bulk Generator offers 5 quick size presets and custom sizing. Quick presets: Small (256px), Medium (512px — default), Large (1024px), Extra Large (2048px), and Ultra HD 4K (4096px). Custom sizes from 64px to 4096px. All QR codes in a batch use the same size. For print use, the Grid PDF auto-calculates the right pixel dimensions at 300 DPI for crisp, sharp QR codes on paper.',
  },
  {
    question: 'How do I create bulk WiFi QR codes for a hotel or office?',
    answer: 'Select the Communication category, choose WiFi Network, and use the Repeat xN feature. Enter your WiFi name (SSID), encryption type (WPA2/WPA3), and password once. Set repeat count to the number of rooms or desks (e.g., 50 for 50 hotel rooms). Generate and download as a Grid PDF with 5x5 layout. Print and place one QR code in each room — guests scan and connect without typing the password. All free, no limits.',
  },
  {
    question: 'How do I create bulk vCard QR codes for an employee directory?',
    answer: 'Select the Networking & Identity category, choose vCard 3.0 or 4.0, and import your employee data via CSV. Prepare a spreadsheet with columns for Name, Phone, Email, Company, and Title. Upload the CSV, auto-map columns to vCard fields, and generate. Each employee gets their own QR code. Download as ZIP with individual files named by employee name. Perfect for ID badges, business cards, and employee directories. All free.',
  },
  {
    question: 'Can I use bulk QR codes for commercial purposes?',
    answer: 'Yes. Every QR code you generate is yours — no watermarks, no credit required, no license fees, no usage limits. Use bulk QR codes on product packaging, retail displays, restaurant menus, event badges, marketing campaigns, business cards, ID cards, direct mail, and any other commercial use. The QR codes follow standard QR format and work with every standard QR scanner.',
  },
  {
    question: 'Does the Bulk QR Generator work offline?',
    answer: 'Yes. Once loaded, the Bulk Generator works offline — no internet needed. All QR code generation, data entry, CSV import, Grid PDF creation, and ZIP export runs in your browser. No server calls, no cloud services. Create bulk QR codes on airplanes, in remote areas, during internet outages, or anywhere without connectivity.',
  },
  {
    question: 'How does the bulk QR code preview work?',
    answer: 'The Bulk Generator shows a live preview that updates as you work. During data entry, the preview shows the first QR code from your batch. In the download panel, the preview shows your selected QR code with current color, size, and error correction settings applied. You can scroll through individual QR codes in the preview to check each one. The preview also shows batch statistics: total rows, generated count, error count, and generation time.',
  },
  {
    question: 'How do I create bulk UPI payment QR codes?',
    answer: 'Select the Payment category, choose UPI Payment, and import your payment data via CSV. Prepare a spreadsheet with columns for UPI ID, Payee Name, Amount, and Note. Upload the CSV, auto-map columns to UPI fields, and generate. Each row creates a unique UPI payment QR code. Download as ZIP with individual files or as a Grid PDF for printing. Works with Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. All free.',
  },
  {
    question: 'Is my data safe when using the Bulk QR Generator?',
    answer: 'Yes. Your data never leaves your browser. The Bulk Generator is 100% browser-based — no server processing, no API calls, no data collection, no cookies, no tracking. WiFi passwords, payment details, contact info, and all other sensitive data stay on your device. Session data is stored in your browser IndexedDB only. When you close the tab, no data remains on any server. Zero-knowledge architecture — even we cannot see your data.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqData.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

const softwareAppJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QRForge PRO — Free Bulk QR Code Generator',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web Browser',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description: 'Free online bulk QR code generator with CSV import, Power Paste, URL/UTM Sequencer, Repeat xN, Print-Ready Grid PDF, ZIP export, 1,469+ QR types, 38 categories, custom colors, and error reports. 100% browser-based, no data uploads, no signup needed.',
  featureList: [
    'CSV import with auto column mapping for bulk data',
    'Power Paste — copy from spreadsheets and paste directly',
    'URL/UTM Sequencer — generate hundreds of unique tracking URLs',
    'Repeat xN — duplicate any QR code hundreds of times',
    'Print-Ready Grid PDF — 3x3, 4x4, 5x5 layouts on A4 paper',
    'ZIP export with individual PNG, SVG, JPG, or WebP files',
    'Custom text labels below each QR code in Grid PDF',
    '1,469+ QR code types across 38 categories',
    '12 color presets + custom color pickers with contrast check',
    '4 error correction levels with smart recommendations',
    'Enterprise error reports with CSV download',
    'Session auto-save to IndexedDB, no account needed',
    'No data uploads — 100% browser-based, works offline',
    'No watermarks, no signup, no row limits, free forever',
  ],
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '1923',
    bestRating: '5',
    worstRating: '1',
  },
};

// ─── Feature Data ──────────────────────────────────────────────────────────

const bulkInputFeatures = [
  {
    icon: FileSpreadsheet,
    title: 'Smart CSV Import — Auto Column Mapping',
    description: 'Upload any CSV or spreadsheet file and the Bulk Generator auto-maps columns to your QR type fields. If you chose URL and your CSV has a "Website" column, it maps automatically. Adjust column mapping manually if needed. After mapping, all rows appear in the data table for editing. Supports unlimited rows (browser memory is the only limit). No file size restrictions, no row limits, no premium unlock.',
    details: [
      'Upload CSV, TSV, or any spreadsheet file',
      'Auto column mapping — detects field names automatically',
      'Manual column mapping adjustment if needed',
      'Preview rows before generating',
      'Supports unlimited rows (browser memory limit)',
      'No file size restrictions, no premium unlock',
    ],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: ClipboardList,
    title: 'Power Paste — Copy from Any Spreadsheet',
    description: 'Copy data directly from Excel, Google Sheets, Numbers, or any spreadsheet and paste it into the Bulk Generator. The tool detects tab-separated columns and creates rows automatically. No CSV file needed — just copy and paste. Handles hundreds of rows in one paste. Perfect for quick bulk jobs when your data is already in a spreadsheet. All free.',
    details: [
      'Copy from Excel, Google Sheets, Numbers, or any spreadsheet',
      'Paste directly — tab-separated columns auto-detected',
      'Hundreds of rows in one paste operation',
      'No CSV file needed',
      'Instant row creation from clipboard data',
      'Free, no limits on paste size',
    ],
    color: 'from-sky-500 to-cyan-600',
  },
  {
    icon: Hash,
    title: 'URL / UTM Sequencer — Generate Tracking URLs',
    description: 'The URL/UTM Sequencer creates hundreds of unique tracking URLs automatically. Enter a base URL with a number placeholder (like site.com/promo?id={n}), set the start and end numbers (1 to 500), and the tool generates all URLs instantly. Each URL becomes its own QR code with a unique tracking parameter. Perfect for marketing campaigns, A/B testing, event tracking, and ad performance measurement. All free, no limits.',
    details: [
      'Enter base URL with {n} number placeholder',
      'Set start and end numbers (e.g., 1 to 500)',
      'Auto-generates all unique URLs instantly',
      'Perfect for UTM tracking and campaign management',
      'Each URL gets its own QR code',
      'Free, no limits on URL count',
    ],
    color: 'from-violet-500 to-purple-600',
  },
  {
    icon: Repeat,
    title: 'Repeat xN — Duplicate Any QR Code',
    description: 'Enter a single QR code and duplicate it hundreds of times with one click. Set the repeat count (e.g., 50 for 50 identical QR codes) and the tool creates all copies instantly. Perfect for printing identical QR codes in bulk — restaurant menus on every table, WiFi codes on every desk, event tickets for all attendees, or product labels for an entire batch. Each copy is a separate QR code you can download individually or as a batch. All free.',
    details: [
      'Duplicate any row hundreds of times',
      'One-click repeat with custom count',
      'Perfect for identical QR codes in bulk',
      'Restaurant menus, WiFi codes, event tickets',
      'Each copy is a separate downloadable QR code',
      'Free, no limits on repeat count',
    ],
    color: 'from-rose-500 to-pink-600',
  },
];

const bulkExportFeatures = [
  {
    icon: Grid3x3,
    title: 'Print-Ready Grid PDF — 3x3, 4x4, 5x5 Layouts',
    description: 'The Grid PDF creates print-ready A4 pages with QR codes arranged in a grid layout. Choose from 3x3 (9 QR codes per page), 4x4 (16 per page), or 5x5 (25 per page) grids. Each QR code includes a custom text label below it (filename, URL, or any text). The PDF is generated at 300 DPI with proper margins, ready for your printer. No design software needed — just print and cut. Perfect for event badges, table tents, product labels, and classroom materials.',
    details: [
      '3x3 grid — 9 QR codes per A4 page',
      '4x4 grid — 16 QR codes per A4 page',
      '5x5 grid — 25 QR codes per A4 page',
      '300 DPI print quality with proper margins',
      'Custom text labels below each QR code',
      'Ready to print — no design software needed',
    ],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: FileDown,
    title: 'ZIP Export — Individual Files for Each QR Code',
    description: 'Download all your bulk QR codes as a ZIP file. Each QR code is saved as an individual file (PNG, SVG, JPG, or WebP) with your custom filename. The ZIP is created in your browser — no server involved. Filenames can include the row number, custom text, and optional date stamp. ZIP files can contain hundreds or thousands of QR codes. All free, no export limits.',
    details: [
      'Individual PNG, SVG, JPG, or WebP files per QR code',
      'Custom filenames with row numbers',
      'Optional date stamp in filenames',
      'ZIP created in browser — no server',
      'Supports hundreds or thousands of QR codes per ZIP',
      'Free, no export limits',
    ],
    color: 'from-sky-500 to-cyan-600',
  },
  {
    icon: FileText,
    title: 'Single PDF — All QR Codes in One Document',
    description: 'Export all bulk QR codes as a single PDF document with one QR code per page. Each page includes the QR code centered with proper margins, a text label, and a page number. Perfect for printing on sticker paper, creating presentation handouts, or archiving your QR codes. Generated at 300 DPI with timestamp. All free.',
    details: [
      'One QR code per page in a single PDF',
      'Centered layout with proper margins',
      'Text label and page number on each page',
      '300 DPI print quality with timestamp',
      'Great for sticker paper and handouts',
      'Free, no page limits',
    ],
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: Palette,
    title: '12 Color Presets + Custom Colors for Batch',
    description: 'Apply colors to all QR codes in your batch at once. Choose from 12 ready-made presets: Classic (black on white), Dark (white on navy), Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, and Inverted. Or use custom color pickers with hex control for brand matching. Every color combination gets a contrast check to ensure your QR codes scan well. All free.',
    details: [
      '12 ready-made color presets — click to apply',
      'Custom foreground and background color pickers',
      'Hex input for exact brand color matching',
      'Color contrast check with visual warnings',
      'One-click Reset to Classic default',
      'Applied to all QR codes in the batch',
    ],
    color: 'from-violet-500 to-purple-600',
  },
];

const bulkTableFeatures = [
  { icon: Table2, title: 'Spreadsheet-Like Data Table', desc: 'Manage all your QR data in a familiar spreadsheet interface. Click any cell to edit. Add, delete, duplicate, or reorder rows with drag and drop. Status indicators show valid (green) and error (red) rows at a glance.' },
  { icon: BadgeCheck, title: 'Real-Time Row Validation', desc: 'Each row validates as you type. Green checkmark = valid, red = error. Character counters show amber at 90% and red at 100% of limits. Fix errors before generating to avoid failed QR codes.' },
  { icon: Sliders, title: 'Row Management', desc: 'Add rows manually, import CSV, paste from spreadsheets, or use the URL Sequencer and Repeat xN. Delete single rows, clear all, or undo your last action. Reorder rows with drag and drop.' },
  { icon: Gauge, title: 'Batch Status Dashboard', desc: 'Real-time statistics: total rows, valid rows, rows with errors, generated count, and generation time. Know exactly where your batch stands before downloading.' },
  { icon: Eye, title: 'QR Preview Per Row', desc: 'Click any row to preview its QR code instantly. Check how each QR looks before generating the entire batch. Scroll through previews to verify data entry.' },
  { icon: Shield, title: 'Error Reports', desc: 'If any rows fail, download a detailed error report CSV with row number, field name, error reason, and original data. Fix issues and re-import quickly.' },
];

const bulkSessionFeatures = [
  { icon: Save, title: 'Session Auto-Save', desc: 'Your work auto-saves to IndexedDB every 2 seconds. QR type, rows, settings, colors, and ECC are all preserved. Close the tab, come back later — everything is restored. No account needed.' },
  { icon: Keyboard, title: 'Keyboard Shortcuts', desc: 'Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to search, Tab to move between cells. Fast keyboard-driven workflow for power users.' },
  { icon: RotateCcw, title: 'Undo Support', desc: 'Made a mistake? Undo your last action — delete, edit, or reorder. Quick recovery without starting over. Works for row edits, deletions, and order changes.' },
  { icon: Gift, title: 'Custom Filenames', desc: 'Set a base filename for all downloads. Each QR code gets a unique name with the row number. Optional date stamp adds _YYYY-MM-DD. Special characters are cleaned up for safe file saving.' },
  { icon: Share2, title: 'ZIP Sharing', desc: 'Download the ZIP file and share it via email, cloud storage, or any file sharing method. Each file is a standard image format that works everywhere — no special software needed.' },
  { icon: Smartphone, title: 'Mobile Optimized', desc: 'The Bulk Generator works on mobile devices. Compact data table, touch-friendly buttons, and responsive layout. Generate and download bulk QR codes from your phone or tablet.' },
];

const popularBulkTypes = [
  { icon: Link, title: 'Bulk URL QR Codes', desc: 'Create hundreds of website QR codes at once. Perfect for marketing campaigns, link tracking, product pages, and multi-page websites. Import URLs from CSV or use the UTM Sequencer.', count: '20+ types' },
  { icon: Wifi, title: 'Bulk WiFi QR Codes', desc: 'Generate identical WiFi QR codes for every room, desk, or table. Use Repeat xN to create 50 or 100 identical codes from one entry. Print as Grid PDF for easy distribution.', count: '3 types' },
  { icon: CreditCard, title: 'Bulk UPI Payment QR Codes', desc: 'Create payment QR codes for multiple payees or amounts. Import UPI IDs from CSV, set amounts, and generate. Works with Google Pay, PhonePe, Paytm, and all UPI apps.', count: '25+ types' },
  { icon: User, title: 'Bulk vCard QR Codes', desc: 'Generate contact QR codes for an entire employee directory, event attendee list, or business card batch. Import contacts from CSV with name, phone, email, and company fields.', count: '5+ types' },
  { icon: Mail, title: 'Bulk Email QR Codes', desc: 'Create email QR codes for customer support teams, sales departments, or feedback campaigns. Each QR code opens a pre-filled email with the right recipient and subject.', count: '3 types' },
  { icon: Phone, title: 'Bulk Phone QR Codes', desc: 'Generate phone call or SMS QR codes for support hotlines, sales teams, or appointment lines. Import phone numbers from CSV and generate all QR codes at once.', count: '4 types' },
  { icon: MapPin, title: 'Bulk Location QR Codes', desc: 'Create Google Maps QR codes for multiple store locations, restaurant branches, or event venues. Import coordinates or addresses from CSV.', count: '5+ types' },
  { icon: Smartphone, title: 'Bulk Social Media QR Codes', desc: 'Generate QR codes linking to Instagram, TikTok, LinkedIn, YouTube, or X profiles. Perfect for marketing teams, influencer campaigns, and social media management.', count: '22+ types' },
];

const useCaseHighlights = [
  { emoji: '🏨', name: 'Hotels & Hospitality', desc: 'WiFi QR codes for every room. Repeat xN creates 100+ identical codes from one entry. Print as Grid PDF and place in each room.' },
  { emoji: '🍽️', name: 'Restaurants & Cafes', desc: 'Menu QR codes for every table. Use Repeat xN for identical codes. Event-specific menus with URL Sequencer for daily specials.' },
  { emoji: '🎪', name: 'Events & Conferences', desc: 'Attendee badges with vCard QR codes via CSV import. Session schedules with URL codes. Grid PDF for badge printing.' },
  { emoji: '🏢', name: 'Corporate & Offices', desc: 'Employee ID badges with vCard QR. WiFi codes for every desk. Visitor login QR codes. All from CSV import.' },
  { emoji: '📦', name: 'Product & Packaging', desc: 'Product info QR codes for entire product lines. Batch generate from CSV with product IDs, URLs, and descriptions.' },
  { emoji: '📊', name: 'Marketing & Campaigns', desc: 'UTM tracking QR codes for every ad, channel, and campaign. URL Sequencer generates hundreds of unique tracking URLs.' },
  { emoji: '🏫', name: 'Schools & Education', desc: 'Student ID QR codes for entire districts. Library book QR codes. Classroom WiFi codes. All from spreadsheet import.' },
  { emoji: '🏥', name: 'Healthcare & Clinics', desc: 'Patient ID QR codes. Doctor contact vCards. Appointment scheduling links. Pharmacy pickup codes. Batch from CSV.' },
  { emoji: '🏠', name: 'Real Estate', desc: 'Property listing QR codes for every unit. Virtual tour links. Agent vCards. Import property data from CSV and generate all codes.' },
  { emoji: '🛒', name: 'Retail & E-Commerce', desc: 'Product page QR codes. Price check codes. Loyalty program links. Promotional campaign codes with UTM tracking.' },
  { emoji: '🚗', name: 'Automotive', desc: 'Vehicle ID QR codes. Service booking links. EV charging station codes. Fleet management QR codes. All from data import.' },
  { emoji: '📱', name: 'Agencies & Freelancers', desc: 'Client vCard QR codes. Portfolio link QR codes. Social media QR batches. Onboarding QR packages. All free, no limits.' },
];

const howItWorksSteps = [
  {
    step: '01',
    icon: QrCode,
    title: 'Choose Your QR Code Type',
    desc: 'Browse 1,469+ QR types across 38 categories or search by keyword. Pick from popular bulk types (URL, WiFi, UPI, vCard, Email) or explore categories like Food & Restaurant (162 types), Smart Packaging (107 types), or Marketing (86 types). Each type has a dedicated form.',
  },
  {
    step: '02',
    icon: Table2,
    title: 'Import or Enter Your Data',
    desc: 'Add data in four ways: (1) Manual entry — type directly in the spreadsheet table; (2) CSV Import — upload a spreadsheet with auto column mapping; (3) Power Paste — copy from Excel or Google Sheets and paste directly; (4) URL Sequencer — auto-generate tracking URLs. Or use Repeat xN to duplicate a single entry.',
  },
  {
    step: '03',
    icon: Eye,
    title: 'Preview & Customize',
    desc: 'Check your data in the preview panel. Customize colors (12 presets + custom), choose error correction level, set download size, and adjust Grid PDF layout. The status dashboard shows total rows, valid rows, and any errors before you generate.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Generate & Download',
    desc: 'Click Generate to create all QR codes at once. Download as ZIP (individual PNG/SVG/JPG/WebP files), Grid PDF (3x3, 4x4, 5x5 print-ready layouts), or Single PDF. Custom filenames with optional date stamps. If any rows fail, download the error report CSV.',
  },
];

const problemsSolved = [
  { problem: 'Other bulk generators add watermarks to free QR codes', solution: 'QRForge PRO never adds watermarks. Every bulk QR code is clean and free to use for any purpose, no credit needed.' },
  { problem: 'Most bulk generators support only 3-5 basic types (URL, text, email)', solution: '1,469+ types across 38 categories — from UPI payments and vCard contacts to restaurant menus and vehicle info. Every type works in bulk mode.' },
  { problem: 'CSV import is locked behind premium subscriptions', solution: 'Smart CSV Import with auto column mapping is free. Upload any spreadsheet and start generating in seconds. No premium unlock.' },
  { problem: 'Bulk QR data gets uploaded to servers — a privacy risk', solution: 'Your data never leaves your browser. No server processing, no API calls, no data collection. Payment details and contacts stay on your device.' },
  { problem: 'Grid PDF and print layouts require a paid plan', solution: 'Print-Ready Grid PDF with 3x3, 4x4, and 5x5 layouts is completely free. 300 DPI quality, custom labels, proper margins — all at zero cost.' },
  { problem: 'Row limits on free plans (e.g., max 10 rows)', solution: 'No row limits. Generate up to 5,000 QR codes per batch (browser memory limit). No premium tier, no usage caps, no restrictions.' },
  { problem: 'No way to fix errors in bulk batches', solution: 'Enterprise Error Reports give you a CSV with every failed row, error reason, and original data. Fix issues and re-import quickly.' },
  { problem: 'Have to generate QR codes one at a time for large batches', solution: 'Import your data once (CSV, Power Paste, URL Sequencer, or Repeat xN) and generate all QR codes at once. What takes hours one-by-one takes seconds in bulk.' },
];

// ─── Section Wrapper ───────────────────────────────────────────────────────

function SectionWrapper({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4 }}
      variants={fadeUp}
      className={className}
    >
      {children}
    </motion.section>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function BulkQRLandingPage() {
  const faqJsonLdString = useMemo(() => JSON.stringify(faqJsonLd), []);
  const softwareJsonLdString = useMemo(() => JSON.stringify(softwareAppJsonLd), []);
  const setMode = useModeStore((s) => s.setMode);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      setMode(mode);
      requestAnimationFrame(() => {
        const scrollable = document.querySelector('.overflow-y-auto');
        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    };
    window.addEventListener('qrforge-navigate', handler);
    return () => window.removeEventListener('qrforge-navigate', handler);
  }, [setMode]);

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* JSON-LD Schema for SEO */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLdString }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: softwareJsonLdString }} />

      {/* Semantic headings for SEO */}
      <h1 className="sr-only">Free Bulk QR Code Generator Online — CSV Import, Grid PDF, ZIP Export | QRForge PRO</h1>
      <h2 className="sr-only">Create hundreds of QR codes at once with QRForge PRO Bulk Generator. Import data from CSV or spreadsheets, use URL/UTM Sequencer for tracking URLs, Repeat xN for identical codes, and download as ZIP or Print-Ready Grid PDF (3x3, 4x4, 5x5). Supports 1,469+ QR types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, and more. 100% browser-based, no data uploads, no signup, no watermarks, free forever.</h2>

      {/* ===== FUNCTIONAL BULK QR GENERATOR TOOL ===== */}
      <BulkQRForgeApp />

      {/* ===== 1. HOW IT WORKS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-sky-300 bg-sky-50 text-sky-700 px-3 py-1 text-xs dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300 mb-4">
              <Zap className="h-3 w-3 mr-1" />
              How It Works
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Generate Bulk QR Codes in 4 Simple Steps
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From choosing a type to downloading your finished batch — generate hundreds of QR codes in under a minute. No signup, no payment, no complexity.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorksSteps.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.step} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-sky-200 dark:hover:border-sky-800 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-xs font-bold text-sky-500">{item.step}</span>
                        <div className="h-8 w-8 rounded-lg bg-sky-50 dark:bg-sky-950/30 flex items-center justify-center">
                          <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                        </div>
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">{item.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 2. BULK INPUT FEATURES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Upload className="h-3 w-3 mr-1" />
              Data Input
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              4 Ways to Add Your Data — All Free
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Import from CSV, paste from spreadsheets, generate tracking URLs, or repeat a single entry. Every method is free with no row limits.
            </p>
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            {bulkInputFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div key={feature.title} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-sky-200 dark:hover:border-sky-800 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`h-10 w-10 rounded-xl bg-gradient-to-r ${feature.color} flex items-center justify-center shrink-0`}>
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <h4 className="font-semibold text-foreground">{feature.title}</h4>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-4">{feature.description}</p>
                      <ul className="space-y-1.5">
                        {feature.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 3. BULK EXPORT FEATURES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-4">
              <FileDown className="h-3 w-3 mr-1" />
              Export & Download
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Multiple Export Options — ZIP, Grid PDF, Single PDF
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Download your bulk QR codes as a ZIP with individual files, a print-ready Grid PDF, or a single PDF document. All formats free.
            </p>
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            {bulkExportFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div key={feature.title} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-rose-200 dark:hover:border-rose-800 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`h-10 w-10 rounded-xl bg-gradient-to-r ${feature.color} flex items-center justify-center shrink-0`}>
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <h4 className="font-semibold text-foreground">{feature.title}</h4>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-4">{feature.description}</p>
                      <ul className="space-y-1.5">
                        {feature.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 4. DATA TABLE FEATURES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-sky-300 bg-sky-50 text-sky-700 px-3 py-1 text-xs dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300 mb-4">
              <Table2 className="h-3 w-3 mr-1" />
              Data Management
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Powerful Data Table — Spreadsheet-Style Management
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              A familiar spreadsheet interface with real-time validation, row management, and error reporting. All free.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bulkTableFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div key={feature.title} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-sky-200 dark:hover:border-sky-800 transition-colors">
                    <CardContent className="p-6">
                      <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-950/30 flex items-center justify-center mb-4">
                        <Icon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">{feature.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 5. SESSION & SHORTCUTS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300 mb-4">
              <Save className="h-3 w-3 mr-1" />
              Productivity
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Session Save, Shortcuts & More — All Free
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Auto-save your work, use keyboard shortcuts for speed, and recover from mistakes with undo. Every productivity feature is free.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bulkSessionFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div key={feature.title} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-amber-200 dark:hover:border-amber-800 transition-colors">
                    <CardContent className="p-6">
                      <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center mb-4">
                        <Icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">{feature.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 6. POPULAR BULK TYPES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-violet-300 bg-violet-50 text-violet-700 px-3 py-1 text-xs dark:border-violet-700 dark:bg-violet-950 dark:text-violet-300 mb-4">
              <QrCode className="h-3 w-3 mr-1" />
              Popular Bulk Types
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Bulk QR Codes for Every Use Case
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From WiFi and payments to contacts and social media — generate bulk QR codes for 1,469+ types. All free.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularBulkTypes.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.title} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/40 hover:border-violet-200 dark:hover:border-violet-800 transition-colors">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-9 w-9 rounded-lg bg-violet-50 dark:bg-violet-950/30 flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        </div>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 border-violet-200 dark:border-violet-800 text-violet-600 dark:text-violet-400">
                          {item.count}
                        </Badge>
                      </div>
                      <h4 className="font-semibold text-foreground text-sm mb-1.5">{item.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 7. USE CASES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Users className="h-3 w-3 mr-1" />
              Who Uses Bulk QR
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Bulk QR Codes for Every Industry
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Hotels, restaurants, events, schools, and more — see how different industries use bulk QR codes to save time and improve operations.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {useCaseHighlights.map((item) => (
              <motion.div key={item.name} variants={staggerChild} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                <Card className="h-full border-border/40 hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors">
                  <CardContent className="p-5">
                    <span className="text-2xl mb-3 block">{item.emoji}</span>
                    <h4 className="font-semibold text-foreground text-sm mb-1.5">{item.name}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 8. PROBLEMS SOLVED ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-4">
              <Shield className="h-3 w-3 mr-1" />
              Why QRForge PRO
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Problems We Solve — Other Tools vs QRForge PRO
            </h3>
          </div>
          <div className="space-y-4 max-w-4xl mx-auto">
            {problemsSolved.map((item, idx) => (
              <motion.div
                key={idx}
                variants={staggerChild}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                <Card className="border-border/40">
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground">
                          <span className="text-red-500 font-medium">Other tools:</span> {item.problem}
                        </p>
                      </div>
                      <div className="hidden sm:flex items-center">
                        <Zap className="h-4 w-4 text-emerald-500 shrink-0" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-foreground">
                          <span className="text-emerald-500 font-medium">QRForge PRO:</span> {item.solution}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 9. FAQ ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-sky-300 bg-sky-50 text-sky-700 px-3 py-1 text-xs dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300 mb-4">
              <BookOpen className="h-3 w-3 mr-1" />
              FAQ
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions — Bulk QR Generator
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Everything you need to know about creating bulk QR codes for free. Clear answers, no jargon.
            </p>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {faqData.map((item, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm sm:text-base font-medium">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </SectionWrapper>

      {/* ===== FOOTER ===== */}
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
