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

import { useCallback, useMemo, useEffect } from 'react';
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
    answer: 'Creating a QR code with QRForge PRO is completely free and takes under 10 seconds. Visit the QR Generator, browse 1,469+ QR code types organized across 38 categories, select the type you need (URL, WiFi, UPI Payment, vCard, Email, etc.), fill in the dedicated input form with your data, and your QR code is generated instantly with a live preview. No sign-up, no payment, no watermarks, no hidden charges. Download your QR code in any of 7 formats — PNG, SVG, PDF, JPG, WebP, EPS, or transparent PNG — all at zero cost. Every single feature in the QR Generator is free forever.',
  },
  {
    question: 'What types of QR codes can I generate for free?',
    answer: 'QRForge PRO supports 1,469+ QR code types across 38 categories — the largest free QR code type library available anywhere. Categories include Communication (WhatsApp, Telegram, Signal, Zoom, Discord, Slack — 24 types), Social Media (Instagram, TikTok, LinkedIn, YouTube, X/Twitter — 22 types), Payment (UPI, PayPal, Stripe, Bitcoin, Ethereum — 25 types), Food & Restaurant (menus, ordering, reservations — 162 types), Smart Packaging (product info, authenticity, supply chain — 107 types), Automotive (vehicles, EV charging, parking — 102 types), Real Estate (property listings, virtual tours — 96 types), Marketing & Analytics (campaigns, UTM tracking — 86 types), AI & Automation (ChatGPT, Gemini, Claude — 31 types), and 29 more industry-specific categories. Each type has a dedicated input form with auto-validation, smart defaults, and helper text.',
  },
  {
    question: 'Is this QR code generator really 100% free with no hidden costs?',
    answer: 'Yes, absolutely and unconditionally. QRForge PRO is free forever — no hidden costs, no premium tiers, no subscription fees, no credit card required, no sign-up needed, no watermarks on generated codes, no feature limitations, no usage caps, and no "free trial" expiration. Every feature in the QR Generator — all 1,469+ types, all 7 export formats, all 12 color presets, custom color pickers, logo upload, all size options (64px to 4096px), all 10 print size presets, drag-to-resize, one-click copy, keyboard shortcuts, session persistence, live preview, and QR history — is available at absolutely zero cost. There is no paid version. There are no upsells.',
  },
  {
    question: 'What download sizes are available for QR codes?',
    answer: 'QRForge PRO offers complete size control with 5 quick presets and custom sizing. Quick size presets: Small (256px), Medium (512px — default), Large (1024px), Extra Large (2048px), and Ultra HD 4K (4096px). Custom sizes: Enter any value from 64px to 4096px using the direct pixel input field, the zoom slider, or the drag-to-resize handles on the QR preview. Stepped sizes are available at 64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, and 4096 pixels. All sizes are free — there are no premium size restrictions.',
  },
  {
    question: 'What are the print size presets in the QR Generator?',
    answer: 'QRForge PRO includes 10 professional print size presets that automatically calculate the correct pixel dimensions at 300 DPI: Card (25mm — business cards), Badge (35mm — ID badges), Sticker (51mm — product stickers), Phone (70mm — phone screen display), Post (105mm — postcards), Flyer (148mm — A5 flyers), Tee (152mm — T-shirt printing), Door (200mm — door signage), A4 (210mm — A4 poster), and Banner (600mm — large banners). Each preset shows the scan distance and recommends the appropriate error correction level. A smart status bar indicates if the current size is sufficient for reliable scanning.',
  },
  {
    question: 'What file formats can I download my QR code in?',
    answer: 'QRForge PRO supports 7 professional export formats, all completely free: (1) PNG — universal raster format with custom sizes 64px–4096px, perfect for digital use; (2) SVG — infinitely scalable vector format, ideal for billboards and professional design; (3) PDF — print-ready A4 document with proper margins, 300 DPI render, centered QR code, and timestamp footer; (4) JPG — compressed format with white background forced, quality 0.92, optimized for social media sharing; (5) WebP — modern format 30% smaller than PNG, quality 0.9, auto-fallback to PNG if unsupported; (6) EPS — professional PostScript Level 2 format with proper BoundingBox, required by professional print shops; (7) Transparent PNG — no background, anti-aliased alpha blending for clean overlays on any surface. You can also download all 7 formats at once as a ZIP file.',
  },
  {
    question: 'How do I add my logo to a QR code?',
    answer: 'QRForge PRO lets you upload your logo directly into the QR code — completely free. In the Download Panel, click the logo upload area and select any PNG or JPG image file (up to 5MB). SVG files are rejected for security (script injection prevention). After uploading, a logo size slider (10% to 35% of QR size, default 20%) lets you control how large the logo appears. The system automatically adds a white background with 10% padding behind your logo for scannability, and recommends upgrading error correction to Level H (30%) to compensate for the data modules covered by the logo. The logo is composited into PNG, JPG, WebP, Transparent PNG, and PDF exports. You can remove the logo at any time with the remove button.',
  },
  {
    question: 'What color presets are available for QR codes?',
    answer: 'QRForge PRO includes 12 professionally designed color presets — all free: Classic (black on white), Dark (white on dark navy), Ocean (blue on light blue), Forest (green on light green), Sunset (red on light orange), Royal (purple on light purple), Rose (magenta on light pink), Amber (orange on light amber), Teal (teal on light teal), Slate (dark gray on light gray), Neon (green on black), and Inverted (white on black). Each preset includes WCAG contrast ratio validation — if the contrast is too low (< 3:1), a warning appears indicating the QR may be difficult to scan. You can also use custom color pickers for precise hex control of both foreground and background colors.',
  },
  {
    question: 'Can I customize the appearance of my QR code beyond colors?',
    answer: 'Yes. The QR Generator offers full customization — all free: custom foreground and background colors with hex pickers; 12 ready-made color presets; logo/image upload with size control (10-35%); 4 error correction levels (L/M/Q/H); custom download sizes (64-4096px); 10 print size presets; drag-to-resize with 8 handles and keyboard arrows; custom filename with optional date stamp; and copy to clipboard in 5 modes (Image, Raw text, SVG code, Base64 data URI, HTML embed code). The QR preview updates in real-time as you change any setting, so you see exactly what you will download.',
  },
  {
    question: 'What is error correction in QR codes and which level should I use?',
    answer: 'Error correction allows a QR code to be read even when partially damaged, obscured, or covered by a logo. The QR Generator supports all 4 ISO/IEC 18004 standard levels: Level L (Low) — 7% data recovery, best for clean digital display; Level M (Medium) — 15% recovery, good balance for general use (default); Level Q (Quartile) — 25% recovery, suitable for printed materials; Level H (High) — 30% recovery, essential when embedding logos or for outdoor use. Smart ECC recommendations: <25mm print → H, <50mm → Q, <100mm → M, ≥100mm → L. When you upload a logo, the system automatically suggests Level H to ensure scannability.',
  },
  {
    question: 'How does the live preview work in the QR Generator?',
    answer: 'The QR Generator provides a real-time live preview that updates as you type or change any setting. During data entry, the QR code regenerates with 200ms debounce — every keystroke refreshes the preview within a fraction of a second. In the download panel, color changes, size adjustments, logo uploads, and error correction changes trigger regeneration with 150ms debounce. The preview never shows a loading spinner during updates — the existing QR remains visible until the new one seamlessly replaces it (silent regeneration). The preview also shows live metadata: QR type, module count, data size, ECC level, export pixel size, scan distance, and generation time. A three-state validation indicator (Valid / Near Capacity / Invalid) shows data health in real-time.',
  },
  {
    question: 'How do I copy my QR code to the clipboard?',
    answer: 'QRForge PRO offers 5 clipboard copy modes — all free: (1) Image — copies the QR code as a PNG image that you can paste directly into PowerPoint, Word, Canva, Figma, Google Docs, or any design tool; (2) Raw — copies the raw encoded text/data (URL string, vCard text, WiFi credentials, etc.); (3) SVG — copies the SVG vector code as text, useful for developers embedding QR codes in web pages; (4) Base64 — copies a Base64 data URI string for direct HTML embedding; (5) Embed — copies a complete HTML <img> tag with the QR code embedded. Use the keyboard shortcut Ctrl+C (when no text is selected) for instant image copy.',
  },
  {
    question: 'Can I share my QR code directly from the generator?',
    answer: 'Yes. The QR Generator includes built-in sharing features: Native Web Share API — shares the QR code as a PNG file attachment using your device native sharing sheet (email, AirDrop, nearby share, etc.); WhatsApp sharing — smart detection: machine-readable content (WiFi, vCard, tel:) shares the QR image via Web Share, while human-readable content (URLs) shares via wa.me text link; Print — opens a print window with SVG vector quality and print-optimized CSS for crisp output on any printer, with auto-print and auto-close for convenience.',
  },
  {
    question: 'How does the drag-to-resize feature work?',
    answer: 'In the download panel, the QR code preview has 8 drag handles — 4 corner handles (larger, 10-14px) and 4 edge handles (smaller, 8-12px). Drag any handle to resize the QR code in real-time at 60fps using requestAnimationFrame with direct DOM mutation (zero React re-renders during drag for smooth performance). Touch-friendly: handles are larger on mobile devices (14px corners, 12px edges). Crosshair guide lines appear during drag for precise alignment. Live pixel and millimeter readouts update in real-time. Keyboard support: Arrow keys adjust size by ±16px, Shift+Arrow by ±64px.',
  },
  {
    question: 'What keyboard shortcuts are available in the QR Generator?',
    answer: 'QRForge PRO provides power-user keyboard shortcuts for fast workflow: Ctrl+Enter — Generate QR code from any step; Ctrl+S — Download QR code in the selected format; Ctrl+C — Copy QR code to clipboard (when no text is selected); Escape — Go back to previous step or blur input; / (slash) — Focus the search input to quickly find QR types; Arrow Up/Right — Increase QR size by 16px; Arrow Down/Left — Decrease QR size by 16px; Shift+Arrow — Increase/decrease size by 64px. These shortcuts work across the entire QR Generator workflow for maximum efficiency.',
  },
  {
    question: 'Does the QR Generator save my work?',
    answer: 'Yes, in two ways — both free and requiring no account: (1) Session Persistence — Your current work (selected type, form data, download format, size, colors, ECC level, filename) is automatically saved to sessionStorage with 300ms debounce. Close the tab, come back later, and everything is restored exactly where you left off. (2) QR History — Every QR code you generate is saved to localStorage with a thumbnail (128×128px), form data, colors, ECC, and timestamp. Access up to 50 history items from the history panel. Restore any previous QR code to the editor with one click, download the thumbnail, copy the encoded data, or delete entries. When storage is full, the system auto-trims the oldest items.',
  },
  {
    question: 'How does the QR Generator search work?',
    answer: 'The QR Generator includes a powerful search that works across all 1,469+ QR types. Type any keyword (minimum 2 characters) in the search bar to instantly filter types by name, description, or category. Search results show the matching type name, category badge, and description. The search bar can be focused instantly with the / keyboard shortcut. A clear button (X) resets the search. You can also browse types by category using the 38 category cards, which show the category icon, name, type count, and active/coming-soon status. Popular types are accessible via a horizontal scrollable quick-access bar at the top.',
  },
  {
    question: 'What size should my QR code be for printing?',
    answer: 'The ideal QR code size depends on scanning distance. The QR Generator includes 10 print presets: Card (25mm) for business cards, Badge (35mm), Sticker (51mm), Phone (70mm), Post (105mm), Flyer (148mm/A5), Tee (152mm/T-shirt), Door (200mm), A4 (210mm), and Banner (600mm). General rule: scanning distance ÷ 10 = minimum QR size. A smart status bar in the download panel shows if the current size provides sufficient scan distance, and a "Fix ECC" button auto-adjusts the error correction level if needed. Always use SVG or EPS format for print — they scale infinitely without pixelation.',
  },
  {
    question: 'How do I generate a UPI payment QR code?',
    answer: 'Select the Payment category, choose UPI Payment, and enter your UPI ID (e.g., yourname@upi), optional payee name, transaction amount, and note. The generator creates a UPI-deep-link QR code compatible with Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. When scanned, the UPI app opens with your details pre-filled. The amount is locked if specified. There are 25+ payment QR types including PayPal.me, Stripe, Bitcoin, and Ethereum — all free.',
  },
  {
    question: 'How do I create a WiFi QR code for guests?',
    answer: 'Select the Communication category, choose WiFi Network, and enter your SSID (network name), encryption type (WPA/WPA2/WPA3, WEP, or None), and password. Guests scan the code with their smartphone camera and auto-connect without typing the password. Works on iPhone (iOS 11+) and Android. Perfect for cafes, hotels, offices, and home guests.',
  },
  {
    question: 'Can I use the generated QR codes for commercial purposes?',
    answer: 'Yes, absolutely. Every QR code generated is yours — no watermarks, no attribution requirements, no licensing fees, no usage restrictions. Use them on business cards, product packaging, marketing materials, restaurant menus, retail displays, event badges, billboards, TV commercials, and any other commercial application. The QR codes follow the ISO/IEC 18004 open standard and work with every standard QR scanner worldwide.',
  },
  {
    question: 'Does the QR Generator work offline?',
    answer: 'Yes. Once loaded, the QR Generator works completely offline — no internet needed. All QR code generation, customization, preview, and download functions run in your browser using client-side JavaScript. No API calls, no server round-trips, no cloud dependencies. Create QR codes on airplanes, in remote locations, during internet outages, or anywhere without connectivity.',
  },
  {
    question: 'How do I download all 7 formats at once?',
    answer: 'The QR Generator includes a "Download All Formats" button that creates a ZIP file containing all 7 export formats (PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS) in a single download. The ZIP file is generated client-side using JSZip — no server involved. The filename follows the pattern: {your-custom-name}_all-formats.zip. If you uploaded a logo, it is composited into all raster formats (PNG, JPG, WebP, Transparent PNG, PDF) within the ZIP.',
  },
  {
    question: 'What validation does the QR Generator perform?',
    answer: 'The QR Generator provides real-time three-state validation: Valid (green) — content is non-empty, QR generated, and data is within 70% of ECC capacity; Near Capacity (amber) — data is between 70-100% of the selected ECC level capacity limit (L: 2,953 bytes, M: 2,331 bytes, Q: 1,663 bytes, H: 1,273 bytes); Invalid (red) — missing content, no QR generated, or data exceeds capacity. Character counters on text fields show amber at 90% and red at 100% of the field limit. The form also performs per-field validation on blur with animated error messages and shake effects for invalid inputs.',
  },
  {
    question: 'Will my QR code work on all smartphones?',
    answer: 'Yes. The QR Generator produces ISO/IEC 18004 standard-compliant QR codes that work universally. Scannable by iPhone cameras (iOS 11+), Android cameras (Android 9+), Google Lens, Samsung Internet, Chrome, Firefox, Snapchat, WeChat, LINE, and any dedicated QR scanner app. The codes work across all operating systems — iOS, Android, Windows, macOS, Linux — and require no special software to read.',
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
  description: 'Free online QR code generator with 1,469+ types, 7 export formats, 12 color presets, logo upload, 10 print size presets, drag-to-resize, live preview, session persistence, and QR history. 100% browser-based, zero data uploads, no signup required.',
  featureList: [
    '1,469+ QR code types across 38 categories with dedicated input forms',
    '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
    '12 color presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
    'Logo upload with size control (10-35%) and auto ECC upgrade',
    '5 size presets (S/M/L/XL/4K) + custom sizes 64-4096px + drag-to-resize',
    '10 print size presets: Card, Badge, Sticker, Phone, Post, Flyer, Tee, Door, A4, Banner',
    '5 clipboard copy modes: Image, Raw, SVG code, Base64, HTML embed',
    'Real-time live preview with silent regeneration and validation',
    '4 error correction levels with smart ECC recommendations',
    'QR History with 50 saved items, session persistence, keyboard shortcuts',
    'Zero-upload privacy — 100% client-side processing, works offline',
    'No watermarks, no signup, no limits, completely free forever',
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
    description: 'The QR Generator gives you total control over your QR code dimensions with multiple sizing methods. Choose from 5 quick size presets (Small 256px, Medium 512px, Large 1024px, Extra Large 2048px, Ultra HD 4096px) or enter any custom pixel value from 64px to 4096px directly. Use the zoom slider for continuous sizing, or drag the 8 resize handles on the QR preview for visual sizing at 60fps. The smart status bar shows real-time feedback: ✓ Good size, ⚠ Too small, with the exact millimeter dimension, scan distance, and recommended ECC level. A "Fix ECC" button automatically adjusts the error correction to match your chosen size. All sizes are free — no premium restrictions on resolution.',
    details: [
      '5 quick presets: S (256px), M (512px), L (1024px), XL (2048px), 4K (4096px)',
      'Custom pixel input: any value from 64px to 4096px',
      'Continuous zoom slider with 16px step snapping',
      '8 drag-to-resize handles (4 corners + 4 edges) at 60fps',
      'Keyboard arrows: ±16px per press, ±64px with Shift',
      'Smart status bar with size validation and ECC recommendations',
    ],
    color: 'from-indigo-500 to-indigo-600',
  },
  {
    icon: Ruler,
    title: '10 Print Size Presets — Business Card to Banner',
    description: 'Professional print sizing made effortless with 10 industry-standard presets that automatically calculate the correct pixel dimensions at 300 DPI. Each preset shows the exact millimeter size, recommended scan distance, and appropriate error correction level. Card (25mm) for business cards and wallet cards, Badge (35mm) for event and employee badges, Sticker (51mm) for product labels and packaging stickers, Phone (70mm) for mobile screen display, Post (105mm) for postcards and direct mail, Flyer (148mm) for A5 flyers and handouts, Tee (152mm) for T-shirt and apparel printing, Door (200mm) for door signage and directional signs, A4 (210mm) for full-page posters, and Banner (600mm) for large-format banners and displays. The download panel shows real-time mm dimensions and scan distance calculations.',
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
    description: 'Download your QR code in any of 7 professional formats — all completely free, no format restrictions, no premium unlocks. PNG (universal raster, 64-4096px custom size), SVG (infinitely scalable vector for billboards and professional design), PDF (print-ready A4 document at 300 DPI with centered QR, proper margins, and timestamp footer), JPG (compressed with white background forced, quality 0.92, optimized for social media), WebP (modern format 30% smaller than PNG, quality 0.9, auto-fallback to PNG if browser doesn\'t support), EPS (PostScript Level 2 with proper BoundingBox for professional print shops), and Transparent PNG (anti-aliased alpha blending for clean overlays on any surface). The "Download All Formats" button creates a ZIP file with all 7 formats at once using client-side JSZip — no server involved.',
    details: [
      'PNG — universal raster, custom sizes from 64px to 4096px',
      'SVG — infinitely scalable vector, editable in Illustrator/Figma',
      'PDF — A4 at 300 DPI, centered with margins and timestamp footer',
      'JPG — compressed (quality 0.92), white BG, social media optimized',
      'WebP — 30% smaller than PNG (quality 0.9), auto-fallback to PNG',
      'EPS — PostScript Level 2, required by professional print shops',
      'Transparent PNG — alpha-blended, no background for overlays',
      'Download All — ZIP file with all 7 formats in one click',
    ],
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: Palette,
    title: '12 Color Presets + Custom Color Pickers',
    description: 'The QR Generator provides 12 professionally designed color presets that work instantly — just click to apply. Classic (black on white), Dark (white on dark navy), Ocean (blue on light blue), Forest (green on light green), Sunset (red on light orange), Royal (purple on light purple), Rose (magenta on light pink), Amber (orange on light amber), Teal (teal on light teal), Slate (dark gray on light gray), Neon (green on black), and Inverted (white on black). For precise brand matching, use the custom color pickers with full hex control for both foreground and background. Every color combination is validated against WCAG contrast ratio standards — warnings appear if contrast is too low (< 3:1 amber warning, < 2:1 red warning "QR will NOT scan"). A Reset button instantly reverts to the Classic preset. All colors are free with no premium color restrictions.',
    details: [
      '12 ready-made presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
      'Custom foreground color picker with precise hex input',
      'Custom background color picker with precise hex input',
      'WCAG contrast ratio validation with visual warnings',
      'One-click Reset to Classic default colors',
      'Background color auto-disabled when Transparent PNG selected',
    ],
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: ImagePlus,
    title: 'Upload Your Logo — With Smart ECC Protection',
    description: 'Add your brand logo directly into the QR code center — completely free. Upload any PNG or JPG image (up to 5MB) using the logo upload area in the download panel. Security protections: SVG files are rejected (script injection prevention), dangerous file extensions (.exe, .bat, .sh, .js, .html) are blocked, and MIME type validation ensures only safe image files are processed. After uploading, a logo size slider (10% to 35% of QR size, default 20%) gives you precise control over how large the logo appears. The system automatically adds a white background with 10% padding behind the logo for clean contrast, and recommends upgrading error correction to Level H (30% recovery) to compensate for data modules covered by the logo area. The logo is composited into all raster formats (PNG, JPG, WebP, Transparent PNG, PDF). Remove the logo anytime with one click.',
    details: [
      'Upload PNG or JPG logo images (up to 5MB)',
      'SVG files rejected for security (script injection prevention)',
      'Logo size slider: 10% to 35% of QR size (default 20%)',
      'Auto white background with 10% padding behind logo',
      'Auto ECC upgrade recommendation to Level H when logo present',
      'Logo composited into PNG, JPG, WebP, Transparent PNG, PDF',
      'One-click logo removal',
    ],
    color: 'from-sky-500 to-cyan-600',
  },
  {
    icon: Copy,
    title: '5 Clipboard Copy Modes + Share + Print',
    description: 'The QR Generator provides 5 clipboard copy modes, native sharing, and professional printing — all free. Copy modes: (1) Image — copies QR as PNG image for pasting into PowerPoint, Word, Canva, Figma, or any app; (2) Raw — copies the encoded text data (URL string, vCard text, WiFi credentials); (3) SVG — copies SVG vector code as text for developer use; (4) Base64 — copies Base64 data URI for HTML embedding; (5) Embed — copies complete HTML <img> tag. Keyboard shortcut Ctrl+C provides instant image copy. Share features: Native Web Share API for device sharing (email, AirDrop, nearby share), WhatsApp smart sharing (QR image for machine-readable content, text link for URLs), and Print with SVG vector quality, print-optimized CSS, auto-print and auto-close.',
    details: [
      'Copy as Image — paste into any design tool or document',
      'Copy Raw Data — get the encoded URL, vCard, or WiFi string',
      'Copy SVG Code — vector code for developer embedding',
      'Copy Base64 — data URI for direct HTML embedding',
      'Copy HTML Embed — complete <img> tag with embedded QR',
      'Ctrl+C keyboard shortcut for instant image copy',
      'Native Web Share API — email, AirDrop, nearby share',
      'WhatsApp sharing — smart QR image or text link detection',
      'Print — SVG quality with print CSS, auto-print, auto-close',
    ],
    color: 'from-violet-500 to-purple-600',
  },
];

const qrPreviewFeatures = [
  { icon: Eye, title: 'Live Real-Time Preview', desc: 'See your QR code update as you type — 200ms debounce during data entry, 150ms during customization. No loading spinners, seamless silent regeneration. The existing QR stays visible until the new one replaces it instantly.' },
  { icon: Gauge, title: 'Three-State Validation', desc: 'Real-time health indicator: Valid (green) — data within 70% of ECC capacity. Near Capacity (amber) — data at 70-100%. Invalid (red) — data exceeds capacity or QR not generated. Know instantly if your QR will scan reliably.' },
  { icon: Maximize2, title: 'Drag-to-Resize at 60fps', desc: '8 drag handles (4 corners + 4 edges) with touch-friendly sizing on mobile. 60fps performance using requestAnimationFrame and direct DOM mutation. Live pixel and mm readouts update in real-time during drag.' },
  { icon: Ruler, title: 'Print Size Display', desc: 'The preview shows real-time millimeter dimensions calculated at 300 DPI, scan distance estimates, and print category labels (Mini, Small, Medium, Large, Poster, Display, Banner) so you know exactly how your QR will look in print.' },
  { icon: Shield, title: 'WCAG Contrast Validation', desc: 'Every color combination is tested against WCAG contrast ratio standards. Red warning (< 2:1) means the QR will NOT scan. Amber warning (< 3:1) means it may be difficult. Green means reliable scanning.' },
  { icon: Settings, title: '4 Error Correction Levels', desc: 'Low (7% recovery), Medium (15%), Quartile (25%), High (30%). Smart recommendations based on print size: <25mm → H, <50mm → Q, <100mm → M, ≥100mm → L. Auto-upgrade suggested when logo is uploaded.' },
];

const formDataFeatures = [
  { icon: Type, title: '16 Field Types', desc: 'Every QR type gets a purpose-built form with field types: text, email, URL, tel, textarea, number, select, checkbox, date, time, datetime-local, file, password (with show/hide), color, and range.' },
  { icon: BadgeCheck, title: 'Real-Time Validation', desc: 'Per-field validation on blur with animated error messages and shake effects. Green checkmarks on valid fields. Character counters with amber at 90% and red at 100% of field limits.' },
  { icon: Sparkles, title: 'Smart Defaults', desc: 'Each QR type comes with placeholder text, helper tips, and smart defaults pre-filled. WiFi forms default to WPA2, URL forms auto-add https://, phone forms show country code hints.' },
  { icon: Layers, title: 'Section Grouping', desc: 'Complex QR types group fields into visual sections with dividers. WiFi has Network and Security sections; vCard has Personal, Phone, Email, and Address sections — organized for fast data entry.' },
  { icon: Eye, title: 'Encoded Preview', desc: 'Collapsible panel shows the raw QR-encoded data — see exactly what your QR code contains. Useful for debugging vCard formatting, WiFi strings, and URL parameter encoding.' },
  { icon: Zap, title: 'Live QR Generation', desc: 'QR code regenerates with 200ms debounce as you type — see your code build in real-time. No "Generate" button needed for preview; the QR updates live with every keystroke.' },
];

const historySessionFeatures = [
  { icon: Save, title: 'Session Persistence', desc: 'Your current work auto-saves to sessionStorage (300ms debounce). Close the tab, restart browser, come back tomorrow — your QR type, form data, size, colors, ECC, and filename are all restored. No account needed.' },
  { icon: RotateCcw, title: 'QR History — 50 Items', desc: 'Every generated QR code is saved to localStorage with thumbnail (128×128px), form data, colors, ECC level, and timestamp. Browse up to 50 history items. Restore any previous QR to the editor with one click.' },
  { icon: Keyboard, title: 'Keyboard Shortcuts', desc: 'Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to search, Arrow keys to resize (±16px), Shift+Arrow for ±64px. Full keyboard-driven workflow.' },
  { icon: Gift, title: 'Custom Filenames', desc: 'Set any custom filename for your downloads. Optional date stamp appends _YYYY-MM-DD. Type definitions auto-suggest filename prefixes. Special characters are sanitized for safe file saving.' },
  { icon: Share2, title: 'Native Sharing', desc: 'One-tap sharing via Web Share API to email, AirDrop, nearby share, or any installed app. WhatsApp smart sharing detects content type. Print with SVG vector quality and print-optimized CSS.' },
  { icon: Smartphone, title: 'Mobile Optimized', desc: 'Mobile sticky bottom bar with Copy + Download. Haptic feedback on download (10ms) and copy (5ms). Touch-friendly drag handles (larger on mobile). Compact preview strip below form. Safe area insets supported.' },
];

const popularTypes = [
  { icon: Link, title: 'URL / Website QR Code', desc: 'Link to any webpage with UTM parameter support for campaign tracking. The most versatile type — marketing, advertising, product pages, and any web destination.', count: '20+ types' },
  { icon: Wifi, title: 'WiFi QR Code', desc: 'Share WiFi credentials instantly. Users scan and auto-connect without typing passwords. Supports WPA2, WPA3, WEP. Perfect for cafes, hotels, offices, events.', count: '3 types' },
  { icon: CreditCard, title: 'UPI Payment QR Code', desc: 'Generate UPI payment codes for Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. Include fixed amount and note. Works instantly across all platforms.', count: '25+ types' },
  { icon: User, title: 'vCard Contact QR Code', desc: 'Share contact info via standard vCard format. Full name, phone, email, address, company, job title, website, social profiles. One scan adds to phone contacts.', count: '5+ types' },
  { icon: Mail, title: 'Email QR Code', desc: 'Pre-filled email with recipient, subject, and body. One scan opens the email composer with everything filled in. Customer support, feedback, lead generation.', count: '3 types' },
  { icon: Phone, title: 'Phone / SMS QR Code', desc: 'Direct dial or pre-filled SMS messages. Customers scan to call or text. Perfect for support hotlines, appointment booking, feedback collection.', count: '4 types' },
  { icon: MapPin, title: 'Google Maps QR Code', desc: 'Share precise coordinates. Users scan to navigate via Google Maps, Apple Maps, or any GPS app. Essential for stores, restaurants, venues.', count: '5+ types' },
  { icon: Smartphone, title: 'App Store QR Code', desc: 'Link to App Store or Google Play listings. Auto-detects user platform for correct store redirect. Ideal for app marketing campaigns.', count: '4+ types' },
];

const categoryHighlights = [
  { emoji: '💬', name: 'Communication', types: 24, desc: 'WhatsApp, Telegram, Signal, Discord, Zoom, Slack, Skype' },
  { emoji: '🌐', name: 'URL & Website', types: 20, desc: 'Dynamic URLs, deep links, UTM tracking, geo-redirects' },
  { emoji: '💳', name: 'Payment', types: 25, desc: 'UPI, PayPal, Stripe, Bitcoin, Ethereum' },
  { emoji: '📱', name: 'Social Media', types: 22, desc: 'Instagram, TikTok, LinkedIn, YouTube, X/Twitter' },
  { emoji: '🍽️', name: 'Food & Restaurant', types: 162, desc: 'Menus, ordering, reservations, delivery' },
  { emoji: '🤖', name: 'AI & Automation', types: 31, desc: 'ChatGPT, Gemini, Claude, Copilot, Midjourney' },
  { emoji: '📈', name: 'Marketing', types: 86, desc: 'Campaigns, UTM tracking, A/B testing, conversion' },
  { emoji: '📦', name: 'Smart Packaging', types: 107, desc: 'Product info, authenticity, supply chain' },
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
    desc: 'Browse 1,469+ QR types across 38 categories or search by keyword. Select from popular types (URL, WiFi, UPI, vCard, Email) or explore industry-specific categories like Food & Restaurant (162 types), Smart Packaging (107 types), or Marketing (86 types). Each type has a dedicated form with smart defaults.',
  },
  {
    step: '02',
    icon: Type,
    title: 'Enter Your Data',
    desc: 'Fill in the purpose-built form with real-time field validation, character counters, and helper text. WiFi forms have SSID + encryption + password fields. UPI forms have UPI ID + amount + note fields. vCard forms have name + phone + email + company sections. Every field validates instantly on blur.',
  },
  {
    step: '03',
    icon: Eye,
    title: 'Preview & Customize',
    desc: 'Watch your QR code generate in real-time as you type (200ms debounce). The live preview shows your code with three-state validation (Valid / Near Capacity / Invalid). In the download panel, customize colors (12 presets + custom), upload your logo, adjust size (5 presets + custom + drag-to-resize), and choose error correction level.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Download, Copy, or Share',
    desc: 'Download in any of 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) or all at once as ZIP. Copy to clipboard in 5 modes (Image, Raw, SVG code, Base64, HTML embed). Share via Web Share API or WhatsApp. Print with SVG vector quality. Custom filename with optional date stamp.',
  },
];

const problemsSolved = [
  { problem: 'Other generators add watermarks or branding to free QR codes', solution: 'QRForge PRO never adds watermarks. Every QR code is clean, professional, and commercially usable with no attribution required.' },
  { problem: 'Most free generators support only 5-10 basic types (URL, text, email)', solution: '1,469+ types across 38 categories — from UPI payments and vCard contacts to restaurant menus and automotive diagnostics. Every type has a dedicated form.' },
  { problem: 'SVG and EPS formats are locked behind premium subscriptions', solution: 'All 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) are completely free. Print-ready SVG and EPS at zero cost.' },
  { problem: 'QR code data gets uploaded to servers — a privacy risk', solution: 'Zero-Upload Privacy: your data never leaves your browser. No server processing, no API calls, no data collection. WiFi passwords and payment details stay on your device.' },
  { problem: '"Free" QR codes expire after 14 days and stop working', solution: 'Static QR codes work forever — they never expire because they don\'t depend on any server or redirect service. Scan them years from now and they still work.' },
  { problem: 'Customization (colors, logos) requires a paid plan', solution: '12 color presets, custom color pickers, logo upload, 4 ECC levels, all sizes, all formats — completely free. No premium unlock for any feature.' },
  { problem: 'Sign-up and email verification required before generating', solution: 'No sign-up, no email, no password, no account. Visit the generator and start immediately. Session persistence works via browser storage without login.' },
  { problem: 'No control over download size or print dimensions', solution: '5 size presets (256-4096px), custom pixel input, continuous slider, drag-to-resize, 10 print presets (25mm-600mm), real-time mm display, and smart ECC recommendations for each size.' },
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
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* JSON-LD Schema for SEO */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLdString }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: softwareJsonLdString }} />

      {/* Semantic headings for SEO */}
      <h1 className="sr-only">Free QR Code Generator Online — 1,469+ Types, 7 Formats, 12 Color Presets, Logo Upload, All Sizes | QRForge PRO</h1>
      <h2 className="sr-only">Create free QR codes for URL, WiFi, UPI Payment, vCard, Email, Phone, Google Maps, WhatsApp, Instagram, and 1,400+ more types. Complete download panel with 7 export formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG), 12 color presets, custom color pickers, logo upload with smart ECC, 5 size presets + custom 64-4096px, 10 print size presets, drag-to-resize, 5 clipboard copy modes, live preview, QR history, and session persistence. 100% browser-based, zero data uploads, no signup, no watermarks, completely free forever.</h2>

      {/* ===== FUNCTIONAL QR GENERATOR TOOL ===== */}
      <div className="flex-1 min-h-0 flex flex-col">
        <QRForgeApp />
      </div>

      {/* ===== 1. HOW IT WORKS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Zap className="h-3 w-3 mr-1" />
              How It Works
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Generate Your Free QR Code in 4 Simple Steps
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
                    <div className="relative inline-flex items-center justify-center size-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 mb-4">
                      <Icon className="h-7 w-7" />
                      <span className="absolute -top-2 -right-2 flex items-center justify-center size-6 rounded-full bg-background border-2 border-emerald-500 text-[10px] font-bold text-emerald-600">{item.step}</span>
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

      {/* ===== 2. DOWNLOAD PANEL FEATURES (Main Deep Dive) ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Download className="h-3 w-3 mr-1" />
              Download Panel — Total Control
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Complete Download Panel — Every Option Explained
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

      {/* ===== 3. QR PREVIEW & VALIDATION ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Eye className="h-3 w-3 mr-1" />
              Live Preview & Validation
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Real-Time QR Code Preview — See Before You Download
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              The QR Generator provides instant visual feedback with live preview, drag-to-resize, three-state validation, print size display, and contrast checking — all in real-time, all free.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {qrPreviewFeatures.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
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

      {/* ===== 4. FORM & DATA ENTRY ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Type className="h-3 w-3 mr-1" />
              Smart Form System
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Purpose-Built Input Forms for Every QR Type
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Each of the 1,469+ QR types has a dedicated form with the exact fields needed — auto-validated, smart-defaulted, and organized for fast data entry. No generic text boxes.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {formDataFeatures.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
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

      {/* ===== 5. HISTORY, SESSION & SHORTCUTS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-violet-300 bg-violet-50 text-violet-700 px-3 py-1 text-xs dark:border-violet-700 dark:bg-violet-950 dark:text-violet-300 mb-4">
              <Save className="h-3 w-3 mr-1" />
              Productivity Features
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              QR History, Session Persistence & Keyboard Shortcuts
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

      {/* ===== 6. POPULAR QR CODE TYPES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <QrCode className="h-3 w-3 mr-1" />
              Popular QR Types
            </Badge>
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
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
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

      {/* ===== 7. CATEGORY HIGHLIGHTS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Layers className="h-3 w-3 mr-1" />
              38 Industry Categories
            </Badge>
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
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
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

      {/* ===== 8. USE CASES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950 dark:from-slate-950 dark:via-black dark:to-indigo-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 px-3 py-1 text-xs mb-4">
              <Globe className="h-3 w-3 mr-1" />
              Real-World Applications
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              QR Code Use Cases for Every Industry
            </h3>
            <p className="mt-3 text-indigo-100/60 text-sm sm:text-base max-w-2xl mx-auto">
              How businesses use the QR Generator to solve real problems — from marketing to restaurants, events to healthcare.
            </p>
          </div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[
              { icon: Globe, title: 'Digital Marketing', desc: 'Campaign QR codes with UTM parameters for precise Google Analytics attribution. A/B test landing pages with separate codes. Track scan-to-conversion funnels.', tags: ['UTM Tracking', 'A/B Testing', 'Campaign Attribution'] },
              { icon: Printer, title: 'Print & Publishing', desc: 'SVG and EPS export for billboards, business cards, flyers, and brochures. Print-ready PDF with proper margins and 300 DPI rendering. Zero pixelation at any size.', tags: ['SVG & EPS', 'Print-Ready PDF', 'Billboards'] },
              { icon: Smartphone, title: 'Restaurants & Hospitality', desc: 'Digital menus, contactless ordering, WiFi sharing, reservation links, and payment QR codes. 162 food-specific types in the Food & Restaurant category.', tags: ['Digital Menus', 'WiFi Sharing', 'Contactless Ordering'] },
              { icon: CreditCard, title: 'Retail & E-Commerce', desc: 'UPI payment codes, product info QR, review collection, loyalty programs, and promotional offers. Bridge physical retail with digital commerce.', tags: ['UPI Payment', 'Product Info', 'Loyalty Programs'] },
              { icon: Users, title: 'Events & Conferences', desc: 'Attendee check-in, session schedules, networking vCards, feedback surveys, and speaker profiles — all through scannable QR codes.', tags: ['Check-In', 'Networking', 'vCards'] },
              { icon: Heart, title: 'Healthcare', desc: 'Appointment booking, telemedicine links, prescription info, and encrypted health record sharing. HIPAA-conscious zero-upload privacy.', tags: ['Appointments', 'Telemedicine', 'Encrypted Records'] },
            ].map((uc) => (
              <motion.div key={uc.title} variants={staggerChild}>
                <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-5 space-y-3 h-full">
                  <div className="flex items-center justify-center size-10 rounded-lg bg-indigo-500/20 text-indigo-400">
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

      {/* ===== 9. PROBLEMS SOLVED ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300 mb-4">
              <TrendingUp className="h-3 w-3 mr-1" />
              Why This Is Different
            </Badge>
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
                      <span className="text-xs font-bold">✕</span>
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

      {/* ===== 10. FREE FOREVER ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Gift className="h-3 w-3 mr-1" />
              100% Free — Every Feature
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Every Feature of the QR Generator Is Free — No Exceptions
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
              QRForge PRO will never charge you for generating QR codes. There is no premium version, no paid tier, no subscription plan, and no feature that costs money. The entire QR Generator — all types, all formats, all sizes, all colors, logo upload, history, shortcuts — is and will remain completely free. We sustain the service through non-intrusive advertising, not by charging users.
            </p>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 11. FAQ ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <BookOpen className="h-3 w-3 mr-1" />
              FAQ
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions About the Free QR Code Generator
            </h3>
          </div>
          <Card className="rounded-2xl border border-border/40 bg-card/80">
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqData.map((item, index) => (
                  <AccordionItem key={index} value={`faq-${index}`} className="border-border/40">
                    <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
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

      {/* ===== 12. FINAL CTA ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 dark:from-indigo-800 dark:via-indigo-900 dark:to-violet-900">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute inset-0" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`, backgroundSize: '24px 24px' }} />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer}>
            <motion.h3 variants={staggerChild} className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Start Generating Free QR Codes Now
            </motion.h3>
            <motion.p variants={staggerChild} className="mt-3 text-base sm:text-lg text-indigo-100/80 max-w-2xl mx-auto">
              1,469+ types, 7 formats, 12 color presets, logo upload, all sizes, live preview, QR history — completely free. No watermarks, no signup, no hidden costs.
            </motion.p>
            <motion.div variants={staggerChild} className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {['100% Free', 'Zero data collection', 'No watermarks', 'Instant generation', 'No signup', 'Codes never expire'].map((text, i) => (
                <div key={text} className="flex items-center gap-1.5 text-sm text-white/90">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  {text}
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      <PremiumFooter />
    </div>
  );
}
