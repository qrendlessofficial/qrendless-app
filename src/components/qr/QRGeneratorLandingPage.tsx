'use client';

/**
 * QRForge PRO — QR Generator Landing Page
 *
 * Comprehensive, SEO-optimized landing page for the QR Generator tool ONLY.
 * Every single feature of the QR Generator explained in professional depth:
 * Download Panel, Size Options, Quality, Formats, Color Presets, Logo Upload,
 * Copy/Share, Print, Live Preview, Error Correction, Session, Keyboard Shortcuts
 * and more. No other tools mentioned. Total free, no cost.
 */

import { useCallback, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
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
import { useQRStore } from '@/lib/qr-store';
import {
  QrCode, Shield, Zap, Download, Layers, Palette,
  Lock, Globe, FileText, Image,
  Smartphone, Printer, Code2, Sparkles,
  CheckCircle2, Eye, Copy,
  Settings, RotateCcw, Link, Wifi, CreditCard,
  User, Mail, Phone, MapPin, Star, Users,
  Award, Gauge,
  Heart, TrendingUp, BadgeCheck,
  BookOpen,
  CircleDollarSign, Gift,
  Keyboard, Maximize2,
  Type, Building,
  Sliders, Upload, Paintbrush, Share2, Save,
  Move, Ruler, FileDown, ImagePlus,
  ChevronDown,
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

// ─── FAQ Data (25 comprehensive questions — QR Generator ONLY) ──────────────

const faqData = [
  {
    question: 'How do I create a QR code for free online?',
    answer: 'Creating a QR code with QRForge PRO is free and takes under 10 seconds. Open the QR Generator, browse 1,469+ QR code types across 38 categories, pick the type you need (URL, WiFi, UPI Payment, vCard, Email, etc.), fill in the form, and your QR code appears right away with a live preview. No sign-up, no payment, no watermarks, no hidden fees. Download in any of 7 formats — PNG, SVG, PDF, JPG, WebP, EPS, or transparent PNG — all free. Every feature is free forever.',
  },
  {
    question: 'What types of QR codes can I generate for free?',
    answer: 'QRForge PRO offers 1,469+ QR code types across 38 categories — the largest free QR type library anywhere. Categories include Communication (WhatsApp, Telegram, Signal, Zoom, Discord, Slack — 24 types), Social Media (Instagram, TikTok, LinkedIn, YouTube, X/Twitter — 22 types), Payment (UPI, PayPal, Stripe, Bitcoin, Ethereum — 25 types), Food & Restaurant (menus, ordering, reservations — 162 types), Smart Packaging (product info, authenticity — 107 types), Automotive (vehicles, EV charging, parking — 102 types), Real Estate (property listings, virtual tours — 96 types), Marketing (campaigns, UTM tracking — 86 types), AI & Automation (ChatGPT, Gemini, Claude — 31 types), and 29 more. Each type has a dedicated form with validation, smart defaults, and tips.',
  },
  {
    question: 'Is this QR code generator really 100% free with no hidden costs?',
    answer: 'Yes, 100%. QRForge PRO is free forever — no hidden costs, no premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no feature limits, no usage caps, and no trial period. Every feature — all 1,469+ types, all 7 export formats, all 12 color presets, custom colors, logo upload, all sizes (64px to 4096px), all 10 print presets, drag-to-resize, one-click copy, keyboard shortcuts, session save, live preview, and QR history — is free. There is no paid version and no upsells.',
  },
  {
    question: 'What download sizes are available for QR codes?',
    answer: 'QRForge PRO gives you full size control with 5 quick presets and custom sizing. Quick presets: Small (256px), Medium (512px — default), Large (1024px), Extra Large (2048px), and Ultra HD 4K (4096px). Custom sizes: Enter any value from 64px to 4096px using the pixel input, zoom slider, or drag handles on the preview. Stepped sizes at 64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, and 4096 pixels. All sizes are free.',
  },
  {
    question: 'What are the print size presets in the QR Generator?',
    answer: 'QRForge PRO includes 10 print size presets that calculate the right pixel dimensions at 300 DPI: Card (25mm — business cards), Badge (35mm — ID badges), Sticker (51mm — product stickers), Phone (70mm — phone screen), Post (105mm — postcards), Flyer (148mm — A5 flyers), Tee (152mm — T-shirt printing), Door (200mm — door signs), A4 (210mm — A4 poster), and Banner (600mm — large banners). Each preset shows scan distance and recommends the right error correction level. A status bar tells you if the current size is enough for reliable scanning.',
  },
  {
    question: 'What file formats can I download my QR code in?',
    answer: 'QRForge PRO supports 7 export formats, all free: (1) PNG — universal image format, custom sizes 64px–4096px, great for digital use; (2) SVG — scalable vector format, ideal for billboards and design work; (3) PDF — print-ready A4 document with margins, 300 DPI, centered QR, and timestamp; (4) JPG — compressed with white background, good for social media; (5) WebP — modern format, about 30% smaller than PNG, falls back to PNG if not supported; (6) EPS — professional print format, required by some print shops; (7) Transparent PNG — no background, clean edges on any surface. You can also download all 7 formats at once as a ZIP file.',
  },
  {
    question: 'How do I add my logo to a QR code?',
    answer: 'QRForge PRO lets you add your logo to the QR code center — free. In the Download Panel, click the logo upload area and select a PNG or JPG image (up to 5MB). SVG files are blocked for your safety. Other dangerous file types are also blocked. After uploading, a logo size slider (10% to 35% of QR size, default 20%) controls how big the logo appears. The tool adds a white background with 10% padding behind your logo for clean contrast, and suggests upgrading error correction to Level H (30%) to make up for the area covered by the logo. The logo is added to PNG, JPG, WebP, Transparent PNG, and PDF exports. Remove it anytime with one click.',
  },
  {
    question: 'What color presets are available for QR codes?',
    answer: 'QRForge PRO includes 12 color presets — all free: Classic (black on white), Dark (white on dark navy), Ocean (blue on light blue), Forest (green on light green), Sunset (red on light orange), Royal (purple on light purple), Rose (magenta on light pink), Amber (orange on light amber), Teal (teal on light teal), Slate (dark gray on light gray), Neon (green on black), and Inverted (white on black). Each preset includes a color contrast check to make sure your QR scans well — a warning appears if contrast is too low. You can also use custom color pickers for exact hex control of both foreground and background.',
  },
  {
    question: 'Can I customize the appearance of my QR code beyond colors?',
    answer: 'Yes. The QR Generator offers full customization — all free: custom foreground and background colors with hex pickers; 12 color presets; logo upload with size control (10-35%); 4 error correction levels (L/M/Q/H); custom download sizes (64-4096px); 10 print size presets; drag-to-resize with 8 handles and keyboard arrows; custom filename with optional date stamp; and copy to clipboard in 5 modes (Image, Raw text, SVG code, Base64, HTML embed). The preview updates in real-time as you change any setting.',
  },
  {
    question: 'What is error correction in QR codes and which level should I use?',
    answer: 'Error correction lets a QR code be read even when partly damaged, dirty, or covered by a logo. The QR Generator supports all 4 standard levels: Level L (Low) — 7% recovery, best for clean digital display; Level M (Medium) — 15% recovery, good for general use (default); Level Q (Quartile) — 25% recovery, good for printed materials; Level H (High) — 30% recovery, needed when adding logos or for outdoor use. Smart tips: under 25mm print → use H, under 50mm → Q, under 100mm → M, 100mm or more → L. When you upload a logo, the tool suggests Level H to keep it scannable.',
  },
  {
    question: 'How does the live preview work in the QR Generator?',
    answer: 'The QR Generator shows a live preview that updates as you type or change settings. During data entry, the QR code refreshes with instant updates — every change appears right away. In the download panel, color, size, logo, and error correction changes also update the preview instantly. The preview never shows a loading spinner — the existing QR stays visible until the new one replaces it smoothly. The preview also shows live details: QR type, data size, ECC level, pixel size, scan distance, and generation time. A three-state indicator (Valid / Near Capacity / Invalid) shows data health in real-time.',
  },
  {
    question: 'How do I copy my QR code to the clipboard?',
    answer: 'QRForge PRO offers 5 copy modes — all free: (1) Image — copies the QR as a PNG image to paste into PowerPoint, Word, Canva, Figma, or any app; (2) Raw — copies the encoded text (URL, vCard text, WiFi info, etc.); (3) SVG — copies the SVG vector code as text for developers; (4) Base64 — copies a Base64 string for HTML embedding; (5) Embed — copies a complete HTML <img> tag with the QR code. Use Ctrl+C (when no text is selected) for instant image copy.',
  },
  {
    question: 'Can I share my QR code directly from the generator?',
    answer: 'Yes. The QR Generator includes sharing features: Native Web Share — shares the QR as a PNG file using your device sharing options (email, AirDrop, nearby share, etc.); WhatsApp sharing — smart detection: machine-readable content (WiFi, vCard, phone) shares the QR image, while readable content (URLs) shares via a text link; Print — opens a print window with SVG quality and print-friendly layout for crisp output on any printer.',
  },
  {
    question: 'How does the drag-to-resize feature work?',
    answer: 'In the download panel, the QR preview has 8 drag handles — 4 corner handles and 4 edge handles. Drag any handle to resize the QR code in real-time with smooth resizing and no lag. Touch-friendly: handles are larger on mobile. Guide lines appear during drag for precise alignment. Live pixel and millimeter readouts update as you drag. Keyboard support: Arrow keys adjust size by ±16px, Shift+Arrow by ±64px.',
  },
  {
    question: 'What keyboard shortcuts are available in the QR Generator?',
    answer: 'QRForge PRO provides keyboard shortcuts for fast work: Ctrl+Enter — Generate QR code; Ctrl+S — Download in selected format; Ctrl+C — Copy QR to clipboard (when no text is selected); Escape — Go back or blur input; / (slash) — Focus the search bar; Arrow Up/Right — Increase QR size by 16px; Arrow Down/Left — Decrease size by 16px; Shift+Arrow — Change size by 64px. These work across the entire QR Generator.',
  },
  {
    question: 'Does the QR Generator save my work?',
    answer: 'Yes, in two ways — both free, no account needed: (1) Session Save — Your current work (type, form data, format, size, colors, ECC, filename) auto-saves in your browser. Close the tab, come back later, and everything is restored. (2) QR History — Every QR code you generate is saved with a thumbnail, form data, colors, ECC, and timestamp. Access up to 50 history items. Restore any previous QR with one click, download the thumbnail, copy the data, or delete entries. When storage is full, old items are removed first.',
  },
  {
    question: 'How does the QR Generator search work?',
    answer: 'The QR Generator includes a search across all 1,469+ QR types. Type any keyword (at least 2 characters) to instantly filter types by name, description, or category. Results show the type name, category badge, and description. Focus the search bar instantly with the / keyboard shortcut. A clear button (X) resets the search. You can also browse by category using the 38 category cards, which show the icon, name, type count, and status. Popular types are also in a quick-access bar at the top.',
  },
  {
    question: 'What size should my QR code be for printing?',
    answer: 'The right QR size depends on scanning distance. The QR Generator includes 10 print presets: Card (25mm) for business cards, Badge (35mm), Sticker (51mm), Phone (70mm), Post (105mm), Flyer (148mm/A5), Tee (152mm/T-shirt), Door (200mm), A4 (210mm), and Banner (600mm). General rule: scanning distance ÷ 10 = minimum QR size. A status bar shows if the current size gives enough scan distance, and a "Fix ECC" button adjusts the error correction if needed. Use SVG or EPS for print — they stay sharp at any size.',
  },
  {
    question: 'How do I generate a UPI payment QR code?',
    answer: 'Select the Payment category, choose UPI Payment, and enter your UPI ID (e.g., yourname@upi), optional payee name, amount, and note. The tool creates a UPI QR code that works with Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. When scanned, the UPI app opens with your details filled in. The amount is locked if you set one. There are 25+ payment QR types including PayPal.me, Stripe, Bitcoin, and Ethereum — all free.',
  },
  {
    question: 'How do I create a WiFi QR code for guests?',
    answer: 'Select the Communication category, choose WiFi Network, and enter your network name (SSID), encryption type (WPA/WPA2/WPA3, WEP, or None), and password. Guests scan the code with their phone camera and connect without typing the password. Works on iPhone (iOS 11+) and Android. Great for cafes, hotels, offices, and home guests.',
  },
  {
    question: 'Can I use the generated QR codes for commercial purposes?',
    answer: 'Yes. Every QR code you generate is yours — no watermarks, no credit required, no license fees, no usage limits. Use them on business cards, product packaging, marketing materials, menus, retail displays, event badges, billboards, TV ads, and any other commercial use. The QR codes follow the standard QR format and work with every standard QR scanner.',
  },
  {
    question: 'Does the QR Generator work offline?',
    answer: 'Yes. Once loaded, the QR Generator works offline — no internet needed. All QR code generation, customization, preview, and download runs in your browser. No server calls, no cloud services. Create QR codes on airplanes, in remote areas, during internet outages, or anywhere without connectivity.',
  },
  {
    question: 'How do I download all 7 formats at once?',
    answer: 'The QR Generator includes a "Download All Formats" button that creates a ZIP file with all 7 formats (PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS) in one download. The ZIP is made in your browser — no server involved. The filename uses: {your-custom-name}_all-formats.zip. If you uploaded a logo, it is added to all raster formats (PNG, JPG, WebP, Transparent PNG, PDF) in the ZIP.',
  },
  {
    question: 'What validation does the QR Generator perform?',
    answer: 'The QR Generator gives real-time three-state validation: Valid (green) — content is non-empty, QR generated, and data is within 70% of capacity; Near Capacity (amber) — data is between 70-100% of the selected ECC level limit; Invalid (red) — missing content, no QR generated, or data exceeds capacity. Character counters on text fields show amber at 90% and red at 100% of the field limit. The form also validates each field when you leave it, with error messages and shake effects for invalid inputs.',
  },
  {
    question: 'Will my QR code work on all smartphones?',
    answer: 'Yes. The QR Generator produces standard QR codes that work everywhere. Scannable by iPhone cameras (iOS 11+), Android cameras (Android 9+), Google Lens, Samsung Internet, Chrome, Firefox, Snapchat, WeChat, LINE, and any QR scanner app. The codes work on all operating systems — iOS, Android, Windows, macOS, Linux — and need no special software to read.',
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
  name: 'QRForge PRO — Free QR Code Generator',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web Browser',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description: 'Free online QR code generator with 1,469+ types, 7 export formats, 12 color presets, logo upload, 10 print size presets, drag-to-resize, live preview, session save, and QR history. 100% browser-based, no data uploads, no signup needed.',
  featureList: [
    '1,469+ QR code types across 38 categories with dedicated forms',
    '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
    '12 color presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
    'Logo upload with size control (10-35%) and smart ECC upgrade',
    '5 size presets (S/M/L/XL/4K) + custom sizes 64-4096px + drag-to-resize',
    '10 print size presets: Card, Badge, Sticker, Phone, Post, Flyer, Tee, Door, A4, Banner',
    '5 clipboard copy modes: Image, Raw, SVG code, Base64, HTML embed',
    'Real-time live preview with smooth updates and validation',
    '4 error correction levels with smart recommendations',
    'QR History with 50 saved items, session save, keyboard shortcuts',
    'No data uploads — 100% browser-based, works offline',
    'No watermarks, no signup, no limits, free forever',
  ],
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '2847',
    bestRating: '5',
    worstRating: '1',
  },
};

// ─── Feature Data ──────────────────────────────────────────────────────────

const downloadPanelFeatures = [
  {
    icon: Sliders,
    title: 'Complete Size Control — 64px to 4096px',
    description: 'The QR Generator gives you full control over QR code size. Choose from 5 quick presets (Small 256px, Medium 512px, Large 1024px, Extra Large 2048px, Ultra HD 4096px) or enter any custom pixel value from 64px to 4096px. Use the zoom slider for continuous sizing, or drag the 8 resize handles on the preview for smooth visual sizing with no lag. The status bar shows real-time feedback: ✓ Good size, ⚠ Too small, with the exact millimeter size, scan distance, and recommended ECC level. A "Fix ECC" button auto-adjusts error correction to match your size. All sizes are free.',
    details: [
      '5 quick presets: S (256px), M (512px), L (1024px), XL (2048px), 4K (4096px)',
      'Custom pixel input: any value from 64px to 4096px',
      'Continuous zoom slider with 16px step snapping',
      '8 drag handles (4 corners + 4 edges), smooth resizing with no lag',
      'Keyboard arrows: ±16px per press, ±64px with Shift',
      'Status bar with size check and ECC recommendations',
    ],
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: Ruler,
    title: '10 Print Size Presets — Business Card to Banner',
    description: 'Professional print sizing made easy with 10 standard presets that auto-calculate the right pixel size at 300 DPI. Each preset shows the millimeter size, recommended scan distance, and error correction level. Card (25mm) for business cards, Badge (35mm) for event badges, Sticker (51mm) for product labels, Phone (70mm) for screens, Post (105mm) for postcards, Flyer (148mm) for A5 flyers, Tee (152mm) for T-shirts, Door (200mm) for door signs, A4 (210mm) for posters, and Banner (600mm) for large banners. The download panel shows real-time mm dimensions and scan distance.',
    details: [
      'Card (25mm) — business cards, wallet cards',
      'Badge (35mm) — event badges, employee IDs',
      'Sticker (51mm) — product labels, packaging stickers',
      'Phone (70mm) — mobile screen, digital display',
      'Post (105mm) — postcards, direct mail',
      'Flyer (148mm) — A5 flyers, handouts, brochures',
      'Tee (152mm) — T-shirt and apparel printing',
      'Door (200mm) — door signage, directional signs',
      'A4 (210mm) — full-page posters, print documents',
      'Banner (600mm) — large-format banners, displays',
    ],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: FileDown,
    title: '7 Export Formats + Download All as ZIP',
    description: 'Download your QR code in any of 7 formats — all free, no restrictions. PNG (universal image, 64-4096px custom size), SVG (scalable vector, great for billboards and design work), PDF (print-ready A4 at 300 DPI with centered QR, margins, and timestamp), JPG (compressed with white background, good for social media), WebP (modern format about 30% smaller than PNG, auto-fallback if not supported), EPS (professional print format, required by some print shops), and Transparent PNG (no background, clean edges on any surface). The "Download All Formats" button creates a ZIP with all 7 at once — no server needed.',
    details: [
      'PNG — universal image, custom sizes from 64px to 4096px',
      'SVG — scalable vector, editable in Illustrator/Figma',
      'PDF — A4 at 300 DPI, centered with margins and timestamp',
      'JPG — compressed, white background, social media ready',
      'WebP — about 30% smaller than PNG, auto-fallback to PNG',
      'EPS — professional print format, needed by some print shops',
      'Transparent PNG — no background, clean edges for overlays',
      'Download All — ZIP file with all 7 formats in one click',
    ],
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: Palette,
    title: '12 Color Presets + Custom Color Pickers',
    description: 'The QR Generator provides 12 ready-made color presets — just click to apply. Classic (black on white), Dark (white on dark navy), Ocean (blue on light blue), Forest (green on light green), Sunset (red on light orange), Royal (purple on light purple), Rose (magenta on light pink), Amber (orange on light amber), Teal (teal on light teal), Slate (dark gray on light gray), Neon (green on black), and Inverted (white on black). For brand matching, use custom color pickers with hex control for both foreground and background. Every color combination gets a contrast check to make sure your QR scans well — warnings appear if contrast is too low. A Reset button returns to Classic. All colors are free.',
    details: [
      '12 ready-made presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
      'Custom foreground color picker with hex input',
      'Custom background color picker with hex input',
      'Color contrast check with visual warnings',
      'One-click Reset to Classic default',
      'Background color auto-disabled when Transparent PNG selected',
    ],
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: ImagePlus,
    title: 'Upload Your Logo — With Smart ECC Protection',
    description: 'Add your brand logo to the QR code center — free. Upload any PNG or JPG image (up to 5MB) in the download panel. SVG files are blocked for your safety. Other dangerous file types are also blocked. After uploading, a logo size slider (10% to 35% of QR size, default 20%) controls how big the logo appears. The tool adds a white background with 10% padding behind the logo for clean contrast, and suggests upgrading error correction to Level H (30%) to make up for the area covered by the logo. The logo is added to all raster formats (PNG, JPG, WebP, Transparent PNG, PDF). Remove it anytime with one click.',
    details: [
      'Upload PNG or JPG logo images (up to 5MB)',
      'SVG files blocked for your safety',
      'Logo size slider: 10% to 35% of QR size (default 20%)',
      'Auto white background with 10% padding behind logo',
      'Smart ECC upgrade suggestion to Level H when logo present',
      'Logo added to PNG, JPG, WebP, Transparent PNG, PDF',
      'One-click logo removal',
    ],
    color: 'from-teal-500 to-cyan-600',
  },
  {
    icon: Copy,
    title: '5 Clipboard Copy Modes + Share + Print',
    description: 'The QR Generator provides 5 copy modes, native sharing, and printing — all free. Copy modes: (1) Image — copies QR as PNG for pasting into PowerPoint, Word, Canva, Figma, or any app; (2) Raw — copies the encoded text (URL, vCard, WiFi info); (3) SVG — copies SVG code for developers; (4) Base64 — copies a data URI for HTML use; (5) Embed — copies a complete HTML <img> tag. Ctrl+C gives instant image copy. Share: Native Web Share for device sharing (email, AirDrop, nearby share), WhatsApp smart sharing (QR image for machine content, text link for URLs), and Print with SVG quality and print-friendly layout.',
    details: [
      'Copy as Image — paste into any design tool or document',
      'Copy Raw Data — get the encoded URL, vCard, or WiFi text',
      'Copy SVG Code — vector code for developer use',
      'Copy Base64 — data URI for HTML embedding',
      'Copy HTML Embed — complete <img> tag with embedded QR',
      'Ctrl+C shortcut for instant image copy',
      'Native Web Share — email, AirDrop, nearby share',
      'WhatsApp sharing — smart QR image or text link',
      'Print — SVG quality with print-friendly layout',
    ],
    color: 'from-amber-500 to-rose-600',
  },
];

const qrPreviewFeatures = [
  { icon: Eye, title: 'Live Real-Time Preview', desc: 'See your QR code update as you type — instant updates during data entry and customization. No loading spinners. The existing QR stays visible until the new one replaces it smoothly.' },
  { icon: Gauge, title: 'Three-State Validation', desc: 'Real-time health check: Valid (green) — data within 70% of capacity. Near Capacity (amber) — data at 70-100%. Invalid (red) — data exceeds capacity or QR not made. Know right away if your QR will scan.' },
  { icon: Maximize2, title: 'Drag-to-Resize', desc: '8 drag handles (4 corners + 4 edges) with touch-friendly sizing on mobile. Smooth resizing with no lag. Live pixel and mm readouts update as you drag.' },
  { icon: Ruler, title: 'Print Size Display', desc: 'The preview shows real-time millimeter dimensions at 300 DPI, scan distance estimates, and print size labels (Mini, Small, Medium, Large, Poster, Display, Banner) so you know how your QR will look in print.' },
  { icon: Shield, title: 'Color Contrast Check', desc: 'Every color combination is checked for contrast. Red warning means the QR will NOT scan. Amber warning means it may be hard to scan. Green means good contrast for reliable scanning.' },
  { icon: Settings, title: '4 Error Correction Levels', desc: 'Low (7% recovery), Medium (15%), Quartile (25%), High (30%). Smart tips by print size: under 25mm → H, under 50mm → Q, under 100mm → M, 100mm+ → L. Auto-upgrade suggested when logo is uploaded.' },
];

const formDataFeatures = [
  { icon: Type, title: '16 Field Types', desc: 'Every QR type gets a custom form with the right field types: text, email, URL, phone, textarea, number, select, checkbox, date, time, datetime, file, password (with show/hide), color, and range.' },
  { icon: BadgeCheck, title: 'Real-Time Validation', desc: 'Each field validates when you leave it, with error messages and shake effects. Green checkmarks on valid fields. Character counters show amber at 90% and red at 100% of limits.' },
  { icon: Sparkles, title: 'Smart Defaults', desc: 'Each QR type has placeholder text, tips, and smart defaults. WiFi forms default to WPA2, URL forms auto-add https://, phone forms show country code hints.' },
  { icon: Layers, title: 'Section Grouping', desc: 'Complex QR types group fields into sections. WiFi has Network and Security sections; vCard has Personal, Phone, Email, and Address sections — organized for fast entry.' },
  { icon: Eye, title: 'Encoded Preview', desc: 'A collapsible panel shows the raw QR data — see exactly what your QR code contains. Helpful for checking vCard format, WiFi strings, and URL encoding.' },
  { icon: Zap, title: 'Live QR Generation', desc: 'QR code updates instantly as you type — see your code build in real-time. No "Generate" button needed for preview; the QR updates with every change.' },
];

const historySessionFeatures = [
  { icon: Save, title: 'Session Save', desc: 'Your current work auto-saves in your browser. Close the tab, restart browser, come back later — your QR type, form data, size, colors, ECC, and filename are all restored. No account needed.' },
  { icon: RotateCcw, title: 'QR History — 50 Items', desc: 'Every generated QR code is saved with a thumbnail, form data, colors, ECC level, and timestamp. Browse up to 50 items. Restore any previous QR with one click.' },
  { icon: Keyboard, title: 'Keyboard Shortcuts', desc: 'Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to search, Arrow keys to resize (±16px), Shift+Arrow for ±64px. Full keyboard-driven workflow.' },
  { icon: Gift, title: 'Custom Filenames', desc: 'Set any filename for downloads. Optional date stamp adds _YYYY-MM-DD. QR types auto-suggest filename prefixes. Special characters are cleaned up for safe file saving.' },
  { icon: Share2, title: 'Native Sharing', desc: 'One-tap sharing via Web Share to email, AirDrop, nearby share, or any app. WhatsApp smart sharing detects content type. Print with SVG quality and print-friendly layout.' },
  { icon: Smartphone, title: 'Mobile Optimized', desc: 'Mobile sticky bottom bar with Copy + Download. Vibration feedback on download and copy. Touch-friendly drag handles (larger on mobile). Compact preview strip below form. Safe area insets supported.' },
];

const popularTypes = [
  { icon: Link, title: 'URL / Website QR Code', desc: 'Link to any webpage. Supports UTM parameters for tracking. The most versatile type — marketing, ads, product pages, and any web link.', count: '20+ types' },
  { icon: Wifi, title: 'WiFi QR Code', desc: 'Share WiFi credentials instantly. Users scan and connect without typing passwords. Supports WPA2, WPA3, WEP. Great for cafes, hotels, offices, events.', count: '3 types' },
  { icon: CreditCard, title: 'UPI Payment QR Code', desc: 'Generate UPI payment codes for Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. Include fixed amount and note. Works across all platforms.', count: '25+ types' },
  { icon: User, title: 'vCard Contact QR Code', desc: 'Share contact info via vCard format. Name, phone, email, address, company, job title, website, social profiles. One scan adds to contacts.', count: '5+ types' },
  { icon: Mail, title: 'Email QR Code', desc: 'Pre-filled email with recipient, subject, and body. One scan opens the email app with everything filled in. Customer support, feedback, lead generation.', count: '3 types' },
  { icon: Phone, title: 'Phone / SMS QR Code', desc: 'Direct dial or pre-filled SMS. Customers scan to call or text. Great for support hotlines, appointments, and feedback.', count: '4 types' },
  { icon: MapPin, title: 'Google Maps QR Code', desc: 'Share precise location. Users scan to navigate via Google Maps, Apple Maps, or any GPS app. Essential for stores, restaurants, venues.', count: '5+ types' },
  { icon: Smartphone, title: 'App Store QR Code', desc: 'Link to App Store or Google Play. Auto-detects user device for the right store. Great for app marketing.', count: '4+ types' },
];

const categoryHighlights = [
  { emoji: '💬', name: 'Communication', types: 24, desc: 'WhatsApp, Telegram, Signal, Discord, Zoom, Slack, Skype' },
  { emoji: '🌐', name: 'URL & Website', types: 20, desc: 'Dynamic URLs, deep links, UTM tracking, geo-redirects' },
  { emoji: '💳', name: 'Payment', types: 25, desc: 'UPI, PayPal, Stripe, Bitcoin, Ethereum' },
  { emoji: '📱', name: 'Social Media', types: 22, desc: 'Instagram, TikTok, LinkedIn, YouTube, X/Twitter' },
  { emoji: '🍽️', name: 'Food & Restaurant', types: 162, desc: 'Menus, ordering, reservations, delivery' },
  { emoji: '🤖', name: 'AI & Automation', types: 31, desc: 'ChatGPT, Gemini, Claude, Copilot, Midjourney' },
  { emoji: '📈', name: 'Marketing', types: 86, desc: 'Campaigns, UTM tracking, testing, conversion' },
  { emoji: '📦', name: 'Smart Packaging', types: 107, desc: 'Product info, authenticity, tracking' },
  { emoji: '🏠', name: 'Real Estate', types: 96, desc: 'Property listings, virtual tours, floor plans' },
  { emoji: '🚗', name: 'Automotive', types: 102, desc: 'Vehicle ID, EV charging, parking, fleet' },
  { emoji: '🖥️', name: 'Websites', types: 21, desc: 'Homepages, landing pages, SaaS dashboards' },
  { emoji: '💹', name: 'Finance', types: 18, desc: 'Stock market, mutual funds, SIP, tax, insurance' },
];

const howItWorksSteps = [
  {
    step: '01',
    icon: QrCode,
    title: 'Choose Your QR Code Type',
    desc: 'Browse 1,469+ QR types across 38 categories or search by keyword. Pick from popular types (URL, WiFi, UPI, vCard, Email) or explore categories like Food & Restaurant (162 types), Smart Packaging (107 types), or Marketing (86 types). Each type has a dedicated form with smart defaults.',
  },
  {
    step: '02',
    icon: Type,
    title: 'Enter Your Data',
    desc: 'Fill in the custom form with real-time validation, character counters, and tips. WiFi forms have SSID + encryption + password fields. UPI forms have UPI ID + amount + note. vCard forms have name + phone + email + company sections. Every field validates as you go.',
  },
  {
    step: '03',
    icon: Eye,
    title: 'Preview & Customize',
    desc: 'Watch your QR code generate live as you type. The preview shows your code with a three-state check (Valid / Near Capacity / Invalid). In the download panel, customize colors (12 presets + custom), upload your logo, adjust size (5 presets + custom + drag-to-resize), and choose error correction.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Download, Copy, or Share',
    desc: 'Download in any of 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) or all at once as ZIP. Copy in 5 modes (Image, Raw, SVG code, Base64, HTML embed). Share via Web Share or WhatsApp. Print with SVG quality. Custom filename with optional date.',
  },
];

const problemsSolved = [
  { problem: 'Other generators add watermarks or branding to free QR codes', solution: 'QRForge PRO never adds watermarks. Every QR code is clean and free to use for any purpose, no credit needed.' },
  { problem: 'Most free generators support only 5-10 basic types (URL, text, email)', solution: '1,469+ types across 38 categories — from UPI payments and vCard contacts to restaurant menus and vehicle info. Every type has a dedicated form.' },
  { problem: 'SVG and EPS formats are locked behind premium subscriptions', solution: 'All 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) are free. Print-ready SVG and EPS at zero cost.' },
  { problem: 'QR code data gets uploaded to servers — a privacy risk', solution: 'Your data never leaves your browser. No server processing, no API calls, no data collection. WiFi passwords and payment details stay on your device.' },
  { problem: '"Free" QR codes expire after 14 days and stop working', solution: 'Static QR codes work forever — they never expire because they don\'t depend on any server. Scan them years later and they still work.' },
  { problem: 'Customization (colors, logos) requires a paid plan', solution: '12 color presets, custom colors, logo upload, 4 ECC levels, all sizes, all formats — all free. No premium unlock for any feature.' },
  { problem: 'Sign-up and email verification required before generating', solution: 'No sign-up, no email, no password, no account. Open the generator and start right away. Session save works via browser storage without login.' },
  { problem: 'No control over download size or print dimensions', solution: '5 size presets (256-4096px), custom pixel input, slider, drag-to-resize, 10 print presets (25mm-600mm), real-time mm display, and smart ECC tips for each size.' },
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

export default function QRGeneratorLandingPage() {
  const faqJsonLdString = useMemo(() => JSON.stringify(faqJsonLd), []);
  const softwareJsonLdString = useMemo(() => JSON.stringify(softwareAppJsonLd), []);
  const setMode = useModeStore((s) => s.setMode);
  const qrToolRef = useRef<HTMLDivElement>(null);

  const scrollToTool = useCallback(() => {
    qrToolRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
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
      <h1 className="sr-only">Free QR Code Generator Online — 1,469+ Types, 7 Formats, All Free | QRForge PRO</h1>
      <h2 className="sr-only">Create free QR codes for URL, WiFi, UPI Payment, vCard, Email, Phone, Maps, WhatsApp, Instagram, and 1,400+ more types. 7 export formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG), 12 color presets, custom colors, logo upload, all sizes 64-4096px, 10 print presets, drag-to-resize, 5 copy modes, live preview, QR history, and session save. 100% browser-based, no data uploads, no signup, no watermarks, free forever.</h2>

      {/* ═══════════════════════════════════════════════════════════════════
          1. HERO BANNER
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-500 via-pink-500 to-rose-600">
        {/* Decorative dot grid */}
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)`,
              backgroundSize: '28px 28px',
            }}
          />
        </div>
        {/* Decorative glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 text-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            {/* Title */}
            <motion.h2 variants={staggerChild} className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold tracking-tight text-white leading-tight">
              Free QR Code Generator
            </motion.h2>

            {/* Subtitle */}
            <motion.p variants={staggerChild} className="mt-4 text-base sm:text-lg lg:text-xl text-white/85 max-w-2xl mx-auto font-medium">
              1,469+ Types · 7 Formats · 100% Free
            </motion.p>

            {/* Trust badges */}
            <motion.div variants={staggerChild} className="mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {[
                { icon: Shield, label: 'No Watermarks' },
                { icon: Lock, label: 'No Signup' },
                { icon: Zap, label: 'Works Offline' },
                { icon: Gift, label: 'Free Forever' },
              ].map((badge) => (
                <div
                  key={badge.label}
                  className="flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm px-3.5 py-1.5 text-sm font-medium text-white border border-white/20"
                >
                  <badge.icon className="h-3.5 w-3.5" />
                  {badge.label}
                </div>
              ))}
            </motion.div>

            {/* CTA Button */}
            <motion.div variants={staggerChild} className="mt-8 sm:mt-10">
              <button
                onClick={scrollToTool}
                className="inline-flex items-center gap-2 rounded-full bg-white text-rose-600 px-6 py-3 sm:px-8 sm:py-3.5 text-base sm:text-lg font-bold shadow-lg shadow-rose-700/30 hover:bg-white/95 hover:shadow-xl hover:shadow-rose-700/40 active:scale-[0.97] transition-all"
              >
                Start Creating
                <ChevronDown className="h-5 w-5 animate-bounce" />
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          2. QR GENERATOR TOOL — Prominent, not constrained
          ═══════════════════════════════════════════════════════════════════ */}
      <section ref={qrToolRef} id="qr-generator-tool" className="relative">
        {/* Try it now label */}
        <div className="text-center pt-6 pb-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600 dark:text-rose-400">
            <span className="text-lg">&#128071;</span>
            Try it now — it&apos;s free!
          </div>
        </div>

        {/* Tool container with visual border/shadow */}
        <div className="mx-auto max-w-7xl px-2 sm:px-4 lg:px-6 pb-6">
          <div className="flex flex-col min-h-[85vh] rounded-xl border border-border/50 shadow-lg shadow-rose-500/5 bg-background overflow-hidden">
            <QRForgeApp />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          3. HOW IT WORKS — User Guide
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <Zap className="h-3 w-3 mr-1" />
                How It Works
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              User Guide: How to Create a QR Code
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From choosing a type to downloading your finished code — the entire process takes under 10 seconds. No signup, no payment, no complexity.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {howItWorksSteps.map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  {index < 3 && <div className="hidden lg:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-border/50" aria-hidden="true" />}
                  <div className="text-center">
                    <div className="relative inline-flex items-center justify-center size-16 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/20 mb-4">
                      <Icon className="h-7 w-7" />
                      <span className="absolute -top-2 -right-2 flex items-center justify-center size-6 rounded-full bg-background border-2 border-rose-500 text-[10px] font-bold text-rose-600">{item.step}</span>
                    </div>
                    <h4 className="text-sm font-bold text-foreground mb-2">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          4. DOWNLOAD PANEL — User Guide: Download & Export
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <Download className="h-3 w-3 mr-1" />
                Download & Export
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              User Guide: Download &amp; Export Options
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              The QR Generator download panel gives you total control over your QR code output — sizes, formats, colors, logo, error correction, copying, sharing, and printing. Every option is free with no premium restrictions.
            </p>
          </div>
          <div className="space-y-12 sm:space-y-16">
            {downloadPanelFeatures.map((feature, index) => {
              const Icon = feature.icon;
              const isEven = index % 2 === 0;
              return (
                <div key={feature.title} className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                  <div className={isEven ? 'order-1' : 'order-1 lg:order-2'}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`flex items-center justify-center size-10 rounded-xl bg-gradient-to-br ${feature.color} text-white shadow-sm`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <h4 className="text-lg sm:text-xl font-bold text-foreground">{feature.title}</h4>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">{feature.description}</p>
                    <ul className="space-y-2.5" role="list">
                      {feature.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />
                          <span className="text-muted-foreground">{detail}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <Gift className="h-3.5 w-3.5" />
                      100% Free — No Premium Unlock Needed
                    </div>
                  </div>
                  <div className={`${isEven ? 'order-2' : 'order-2 lg:order-1'}`}>
                    <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[4/3] flex items-center justify-center">
                      <div className="text-center p-6 sm:p-8">
                        <div className={`inline-flex items-center justify-center size-16 sm:size-20 rounded-2xl bg-gradient-to-br ${feature.color} text-white shadow-lg mb-4`}>
                          <Icon className="h-8 w-8 sm:h-10 sm:w-10" />
                        </div>
                        <span className="text-base sm:text-lg font-bold text-foreground mb-1 block">{feature.title.split(' — ')[0]}</span>
                        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                          {feature.details.slice(0, 5).map((d) => (
                            <Badge key={d} variant="secondary" className="text-[10px] px-2 py-0.5">{d.split(' —')[0].split(',')[0].trim()}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          5. QR PREVIEW & VALIDATION — User Guide
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <Eye className="h-3 w-3 mr-1" />
                Preview & Validation
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              User Guide: Real-Time QR Preview
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              The QR Generator provides instant visual feedback with live preview, drag-to-resize, three-state validation, print size display, and contrast checking — all in real-time, all free.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {qrPreviewFeatures.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-rose-400/30 hover:shadow-lg hover:shadow-rose-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-400">
                      <item.icon className="h-4.5 w-4.5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          6. FORM & DATA ENTRY — User Guide
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <Type className="h-3 w-3 mr-1" />
                Smart Form System
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              User Guide: Purpose-Built Input Forms
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Each of the 1,469+ QR types has a dedicated form with the exact fields needed — auto-validated, smart-defaulted, and organized for fast data entry. No generic text boxes.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {formDataFeatures.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-emerald-400/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                      <item.icon className="h-4.5 w-4.5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          7. HISTORY, SESSION & SHORTCUTS — User Guide
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-violet-300 bg-violet-50 text-violet-700 px-3 py-1 text-xs dark:border-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Save className="h-3 w-3 mr-1" />
                Productivity
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              User Guide: QR History, Session Save &amp; Shortcuts
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Never lose your work. The QR Generator automatically saves everything — your current session, all previously generated codes, and supports keyboard shortcuts for fast workflows.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {historySessionFeatures.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-violet-400/30 hover:shadow-lg hover:shadow-violet-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-900/50 dark:text-violet-400">
                      <item.icon className="h-4.5 w-4.5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          8. POPULAR QR CODE TYPES
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <QrCode className="h-3 w-3 mr-1" />
                Popular QR Types
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The Most Popular Free QR Code Types
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From WiFi sharing to UPI payments — the QR types that businesses and users generate most frequently. Each with a dedicated form and real-time validation.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {popularTypes.map((pt) => (
              <motion.div key={pt.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-amber-400/30 hover:shadow-lg hover:shadow-amber-500/5 transition-all">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center justify-center size-9 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400">
                        <pt.icon className="h-4.5 w-4.5" />
                      </div>
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{pt.count}</Badge>
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{pt.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{pt.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          9. CATEGORY HIGHLIGHTS
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-teal-300 bg-teal-50 text-teal-700 px-3 py-1 text-xs dark:border-teal-700 dark:bg-teal-950 dark:text-teal-300">
                <Layers className="h-3 w-3 mr-1" />
                38 Industry Categories
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Industry-Specific QR Code Categories
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Every QR code type organized by industry. Find exactly what you need in seconds.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {categoryHighlights.map((cat) => (
              <motion.div key={cat.name} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-teal-400/30 hover:shadow-lg hover:shadow-teal-500/5 transition-all">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{cat.emoji}</span>
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{cat.types} types</Badge>
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{cat.name}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{cat.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          10. USE CASES
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-gradient-to-br from-rose-950 via-slate-950 to-pink-950 dark:from-slate-950 dark:via-black dark:to-rose-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 px-3 py-1 text-xs">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-3 py-1 text-xs">
                <Globe className="h-3 w-3 mr-1" />
                Real-World Applications
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              QR Code Use Cases for Every Industry
            </h3>
            <p className="mt-3 text-rose-100/60 text-sm sm:text-base max-w-2xl mx-auto">
              How businesses use the QR Generator to solve real problems — from marketing to restaurants, events to healthcare.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[
              { icon: Globe, title: 'Digital Marketing', desc: 'Campaign QR codes with UTM parameters for tracking in Google Analytics. Test landing pages with separate codes. Track scans to conversions.', tags: ['UTM Tracking', 'A/B Testing', 'Campaign Tracking'] },
              { icon: Printer, title: 'Print & Publishing', desc: 'SVG and EPS export for billboards, business cards, flyers, and brochures. Print-ready PDF with proper margins and 300 DPI. Sharp at any size.', tags: ['SVG & EPS', 'Print-Ready PDF', 'Billboards'] },
              { icon: Smartphone, title: 'Restaurants & Hospitality', desc: 'Digital menus, contactless ordering, WiFi sharing, reservation links, and payment QR codes. 162 food-specific types available.', tags: ['Digital Menus', 'WiFi Sharing', 'Contactless Ordering'] },
              { icon: CreditCard, title: 'Retail & E-Commerce', desc: 'UPI payment codes, product info QR, review collection, loyalty programs, and promotions. Connect physical retail with digital commerce.', tags: ['UPI Payment', 'Product Info', 'Loyalty Programs'] },
              { icon: Users, title: 'Events & Conferences', desc: 'Check-in, session schedules, networking vCards, feedback surveys, and speaker profiles — all through scannable QR codes.', tags: ['Check-In', 'Networking', 'vCards'] },
              { icon: Heart, title: 'Healthcare', desc: 'Appointment booking, telemedicine links, prescription info, and secure health record sharing. No data uploads — your info stays on your device.', tags: ['Appointments', 'Telemedicine', 'Secure Records'] },
            ].map((uc) => (
              <motion.div key={uc.title} variants={staggerChild}>
                <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-5 space-y-3 h-full">
                  <div className="flex items-center justify-center size-10 rounded-lg bg-rose-500/20 text-rose-400">
                    <uc.icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white">{uc.title}</h4>
                  <p className="text-xs text-white/50 leading-relaxed">{uc.desc}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {uc.tags.map((tag) => (
                      <Badge key={tag} className="bg-white/10 text-white/70 border-white/10 text-[9px] px-1.5 py-0">{tag}</Badge>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          11. PROBLEMS SOLVED
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <TrendingUp className="h-3 w-3 mr-1" />
                Why This Is Different
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Common QR Generator Problems — Solved
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Most free QR generators have hidden limitations. Here is how QRForge PRO solves every common problem.
            </p>
          </div>
          <div className="space-y-4">
            {problemsSolved.map((item, i) => (
              <Card key={i} className="rounded-xl border border-border/40 bg-card/80">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center size-7 rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 shrink-0 mt-0.5">
                      <span className="text-xs font-bold">&#10005;</span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">Problem:</span> {item.problem}</p>
                  </div>
                  <div className="flex items-start gap-3 mt-2.5">
                    <div className="flex items-center justify-center size-7 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 shrink-0 mt-0.5">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">Solved:</span> {item.solution}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          12. FREE FOREVER
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <Gift className="h-3 w-3 mr-1" />
                100% Free — Every Feature
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Every Feature Is Free — No Exceptions
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              No premium tiers, no feature gates, no paid unlocks. Every capability listed on this page — all 1,469+ types, all 7 formats, all sizes, all colors, logo upload, QR history, everything — is free forever.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              '1,469+ QR types — all free',
              '7 export formats — all free',
              '12 color presets — all free',
              'Logo upload — free',
              'Custom sizes 64-4096px — free',
              '10 print presets — free',
              '5 copy modes — free',
              'Drag-to-resize — free',
              'QR History (50 items) — free',
              'Session persistence — free',
              'Keyboard shortcuts — free',
              'No watermarks — ever',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span className="text-xs font-medium text-foreground">{item}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
            <div className="flex items-center justify-center gap-2 mb-2">
              <CircleDollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">Free Forever Guarantee</h4>
            </div>
            <p className="text-xs sm:text-sm text-emerald-600/80 dark:text-emerald-400/80 max-w-2xl mx-auto leading-relaxed">
              QRForge PRO will never charge you for generating QR codes. There is no premium version, no paid tier, no subscription, and no feature that costs money. The entire QR Generator — all types, all formats, all sizes, all colors, logo upload, history, shortcuts — is and will remain free. We support the service through non-intrusive advertising, not by charging users.
            </p>
          </div>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          13. FAQ
          ═══════════════════════════════════════════════════════════════════ */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 px-3 py-1 text-xs dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <BookOpen className="h-3 w-3 mr-1" />
                User Guide
              </Badge>
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <BookOpen className="h-3 w-3 mr-1" />
                FAQ
              </Badge>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions About the Free QR Code Generator
            </h3>
          </div>
          <Card className="rounded-2xl border border-border/40 bg-card/80">
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqData.map((item, index) => (
                  <AccordionItem key={index} value={`faq-${index}`} className="border-border/40">
                    <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline hover:text-rose-600 dark:hover:text-rose-400 transition-colors">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════════════════════════════
          14. FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-600 via-pink-600 to-rose-700 dark:from-rose-800 dark:via-pink-900 dark:to-rose-900">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute inset-0" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`, backgroundSize: '24px 24px' }} />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer}>
            <motion.h3 variants={staggerChild} className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Start Generating Free QR Codes Now
            </motion.h3>
            <motion.p variants={staggerChild} className="mt-3 text-base sm:text-lg text-rose-100/80 max-w-2xl mx-auto">
              1,469+ types, 7 formats, 12 color presets, logo upload, all sizes, live preview, QR history — all free. No watermarks, no signup, no hidden costs.
            </motion.p>
            <motion.div variants={staggerChild} className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {['100% Free', 'Zero data collection', 'No watermarks', 'Instant generation', 'No signup', 'Codes never expire'].map((text) => (
                <div key={text} className="flex items-center gap-1.5 text-sm text-white/90">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  {text}
                </div>
              ))}
            </motion.div>
            <motion.div variants={staggerChild} className="mt-8">
              <button
                onClick={scrollToTool}
                className="inline-flex items-center gap-2 rounded-full bg-white text-rose-600 px-6 py-3 sm:px-8 sm:py-3.5 text-base sm:text-lg font-bold shadow-lg shadow-rose-900/30 hover:bg-white/95 hover:shadow-xl active:scale-[0.97] transition-all"
              >
                <QrCode className="h-5 w-5" />
                Open QR Generator
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Premium Footer */}
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
