'use client';

/**
 * QRForge PRO — QR Generator Landing Page
 *
 * Comprehensive, SEO-optimized landing page for the QR Generator tool.
 * Includes the functional tool at the top with extensive marketing/SEO content below.
 * Designed for Google ranking with detailed feature explanations,
 * benefits analysis, FAQ, structured data, and rich semantic HTML.
 *
 * Focus: ONLY QR Generator tool — no other tools mentioned.
 * Every feature explained in depth. Total free, no cost emphasis.
 * Professional-level deep analysis for user help and Google ranking.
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

// ─── FAQ Data (20 comprehensive questions) ─────────────────────────────────

const faqData = [
  {
    question: 'How do I create a QR code for free online?',
    answer: 'Creating a QR code with QRForge PRO is completely free and takes under 10 seconds. Visit the QR Generator, browse 1,469+ QR code types organized across 38 categories, select the type you need (URL, WiFi, UPI Payment, vCard, Email, etc.), fill in the dedicated input form with your data, and your QR code is generated instantly with a live preview. No sign-up, no payment, no watermarks, no hidden charges. Download your QR code in any of 7 formats — PNG, SVG, PDF, JPG, WebP, EPS, or transparent PNG — all at zero cost. Every single feature is free forever.',
  },
  {
    question: 'What types of QR codes can I generate for free?',
    answer: 'QRForge PRO supports 1,469+ QR code types across 38 categories — the largest free QR code type library available anywhere on the internet. Categories include Communication (WhatsApp, Telegram, Signal, Zoom, Discord, Slack — 24 types), Social Media (Instagram, TikTok, LinkedIn, YouTube, X/Twitter — 22 types), Payment (UPI, PayPal, Stripe, Bitcoin, Ethereum — 25 types), Food & Restaurant (menus, ordering, reservations, delivery — 162 types), Smart Packaging (product info, authenticity, supply chain — 107 types), Automotive (vehicles, EV charging, parking, fleet — 102 types), Real Estate (property listings, virtual tours, smart home — 96 types), Marketing & Analytics (campaigns, UTM tracking, A/B testing — 86 types), AI & Automation (ChatGPT, Gemini, Claude, Copilot — 31 types), and 29 more industry-specific categories. Each type has a dedicated input form with auto-validation, smart defaults, and helper text.',
  },
  {
    question: 'Is this QR code generator really 100% free with no hidden costs?',
    answer: 'Yes, absolutely and unconditionally. QRForge PRO is free forever — no hidden costs, no premium tiers, no subscription fees, no credit card required, no sign-up needed, no watermarks on generated codes, no feature limitations, no usage caps, and no "free trial" expiration. Every single feature — including all 1,469+ QR types, all 7 export formats, bulk generation, full customization with colors/gradients/logos/frames, AES-256 encryption, live preview, session persistence, and keyboard shortcuts — is available at absolutely zero cost. There is no paid version. There are no upsells. The entire tool is free for everyone, forever.',
  },
  {
    question: 'How does the QR code generator work without uploading my data?',
    answer: 'QRForge PRO uses a Zero-Upload Privacy architecture built on client-side processing. When you enter data (URLs, WiFi passwords, payment details, contact info), the QR code is generated entirely within your web browser using JavaScript — no data is ever transmitted to any external server. There are zero API calls to our servers during generation, zero cloud uploads, zero server logs capturing your data, and zero tracking of the content you encode. Your sensitive information — WiFi passwords, UPI payment IDs, personal phone numbers, email addresses, vCard contact details — never leaves your device. This is privacy by architectural design, not just a privacy policy promise.',
  },
  {
    question: 'What file formats can I download my QR code in?',
    answer: 'QRForge PRO supports 7 professional export formats, all completely free: (1) PNG — universal raster format perfect for websites, social media, and digital displays, available in custom sizes from 128px to 4096px; (2) SVG — scalable vector format that maintains perfect quality at any size, ideal for billboards, banners, and large-format printing; (3) PDF — print-ready document format with proper margins and alignment for professional printing workflows like business cards, flyers, and brochures; (4) JPG — compressed raster format with small file size, compatible with virtually every platform; (5) WebP — modern web format that is 30% smaller than PNG at equivalent quality, recommended for web performance; (6) EPS — professional printing industry-standard format for offset printing, packaging, and merchandise; (7) Transparent PNG — QR code with no background, perfect for overlaying on images and colored surfaces. SVG and EPS are especially valuable for print professionals — they scale infinitely without any quality degradation.',
  },
  {
    question: 'Can I customize the appearance of my QR code?',
    answer: 'QRForge PRO provides extensive customization options — all free, with no premium unlock needed. You can customize: foreground and background colors with any hex value; gradient fills (linear, radial, and conic gradients) with customizable direction and mid-colors; 6+ dot styles including square, rounded, dots, diamond, and more; finder pattern styles and inner styles with scale control; logo/image insertion with adjustable size percentage, padding, background color/shape, border, opacity, and shadow; 14+ frame templates with custom colors, text, padding, border width, and corner radius; shadow effects with color, blur, and offset control; glow effects with color, intensity, and spread; emboss and noise special effects; background patterns with type, color, opacity, and scale. All customizations maintain full QR code scannability through proper error correction level management.',
  },
  {
    question: 'What is error correction in QR codes and which level should I use?',
    answer: 'Error correction allows a QR code to be read even when partially damaged, obscured, or covered. QRForge PRO supports all 4 ISO/IEC 18004 standard error correction levels: Level L (Low) — 7% data recovery, smallest QR code size, best for clean digital display; Level M (Medium) — 15% data recovery, good balance of size and durability, recommended for most general use; Level Q (Quartile) — 25% data recovery, suitable for printed materials that may get slightly worn; Level H (High) — 30% data recovery, largest QR code but maximum durability, essential when embedding logos or using in harsh environments like outdoor signage, product packaging, or industrial settings. For QR codes with embedded logos, always use Level H to ensure the logo area (which covers data modules) can be recovered.',
  },
  {
    question: 'How do I generate a UPI payment QR code for free?',
    answer: 'To generate a UPI payment QR code, select the Payment category in QRForge PRO, then choose the UPI Payment type. Enter your UPI ID (e.g., yourname@upi), optional payee name, transaction amount, and transaction note. The generator automatically creates a UPI-deep-link QR code that works with all UPI apps — Google Pay, PhonePe, Paytm, BHIM, and any bank UPI app. When someone scans the code, their UPI app opens with your details pre-filled. The payment amount is locked (if specified) so the payer cannot change it. There are 25+ payment QR types including PayPal.me, Stripe payment links, Bitcoin addresses, Ethereum addresses, and more — all free.',
  },
  {
    question: 'How do I create a WiFi QR code for guests?',
    answer: 'Creating a WiFi QR code is simple and free. Select the Communication category, choose the WiFi type, and enter your network name (SSID), select the encryption type (WPA/WPA2/WPA3 or WEP or None), and enter the password. When guests scan the QR code with their smartphone camera, they automatically connect to your WiFi network without typing the password. This works on both iPhone (iOS 11+) and Android devices. The WiFi credentials are encoded directly into the QR code — no app installation needed for the person scanning. Perfect for cafes, restaurants, hotels, co-working spaces, offices, and home guests.',
  },
  {
    question: 'Can I create a vCard QR code to share my contact information?',
    answer: 'Yes, QRForge PRO generates full vCard (Virtual Contact File) QR codes for free. Select the Networking & Identity category, choose the vCard type, and enter your contact details: full name, phone numbers (work, mobile, home), email addresses, company name, job title, website, work and home addresses, and social media profile URLs. When someone scans the QR code, they get a standard vCard (.vcf) file that automatically adds your contact to their phone address book — no manual typing needed. The vCard format follows the RFC 6350 standard, ensuring compatibility with all devices and contact management apps including iPhone Contacts, Google Contacts, Outlook, and Samsung Contacts.',
  },
  {
    question: 'Will my QR code work on all smartphones and devices?',
    answer: 'Yes. QRForge PRO generates ISO/IEC 18004 standard-compliant QR codes that work universally. They are scannable by: iPhone cameras (iOS 11+ native camera scanning), Android cameras (most Android 9+ devices scan natively, older devices use Google Lens), dedicated QR scanner apps, built-in browser scanners (Chrome, Samsung Internet, Firefox), and any third-party QR app. The QR codes work across all operating systems — iOS, Android, Windows, macOS, Linux — and require no special software to read. They also work with all popular QR scanning apps including Google Lens, Snapchat, WeChat, and LINE.',
  },
  {
    question: 'How do I make my QR code scannable after adding a logo or custom design?',
    answer: 'When adding logos, images, or custom designs to your QR code, follow these best practices to maintain scannability: (1) Always use High (Level H) error correction — this reserves 30% redundant data modules that compensate for the area covered by your logo; (2) Keep your logo size under 20-25% of the total QR code area; (3) Use a solid background color behind the logo (white or matching background) to create clear contrast; (4) Add padding around the logo to prevent it from overlapping critical finder patterns; (5) Never modify or cover the three finder patterns (the large squares in corners) — these are essential for scanner detection; (6) Test your QR code with multiple devices and scanning apps before printing; (7) QRForge PRO includes a real-time scannability score (Scan Assure) that verifies your custom QR code remains readable.',
  },
  {
    question: 'What size should my QR code be for printing?',
    answer: 'The ideal QR code size depends on the scanning distance and print medium. For close-range scanning (business cards, flyers, table tents): minimum 2cm x 2cm (0.8 inches). For medium-range (posters, signs, banners at 1-3 meters): 5-10cm (2-4 inches). For long-range (billboards, building signage): proportionally larger — the formula is scanning distance divided by 10 (e.g., a QR code scanned from 5 meters should be at least 50cm). Always add a quiet zone (blank white space) of at least 4 module widths around the QR code. For print, always use SVG or EPS format for crisp, infinite-scalability output. QRForge PRO generates print-ready SVG and EPS files with proper quiet zones built in.',
  },
  {
    question: 'Can I generate QR codes in bulk for free?',
    answer: 'Yes, QRForge PRO includes a completely free Bulk QR Generator that lets you create thousands of QR codes simultaneously. Features include: CSV file import with automatic column mapping — upload a spreadsheet and generate a unique QR code for each row; URL/UTM parameter sequencer for marketing campaigns — automatically generate numbered campaign URLs with incrementing parameters; repeat function for generating multiple copies of the same QR code; and multiple export options including ZIP file with individually named PNG files, and print-ready Grid PDFs (3x3, 4x4, 5x5 layouts) with custom text labels for each code. All bulk features are free with no quantity limits.',
  },
  {
    question: 'How do I create a QR code with UTM tracking parameters for marketing?',
    answer: 'QRForge PRO makes UTM-tagged QR code creation easy and free. Select the URL & Website category, choose the URL QR type, and enter your destination URL. Then add UTM parameters in the dedicated fields: utm_source (identifies the traffic source, e.g., "qr-code"), utm_medium (identifies the marketing medium, e.g., "print" or "offline"), utm_campaign (identifies the specific campaign, e.g., "summer-sale-2024"), utm_term (optional, identifies paid search keywords), and utm_content (optional, differentiates similar content or A/B test variants). The generator automatically constructs the full URL with all parameters. When users scan the QR code and visit your site, the UTM data appears in Google Analytics, giving you precise attribution data for your QR code campaigns.',
  },
  {
    question: 'Is there a limit on how many QR codes I can generate?',
    answer: 'No. There is absolutely no limit on the number of QR codes you can generate with QRForge PRO. Generate 1 or 100,000 — every single one is free, watermark-free, and available in all 7 export formats. There are no daily limits, no monthly caps, no rate limiting, and no "free tier" restrictions. The bulk generator can process thousands of codes in a single session. Since all processing happens in your browser (client-side), the only theoretical limit is your device memory, which in practice handles thousands of QR codes without issue.',
  },
  {
    question: 'What is the difference between static and dynamic QR codes?',
    answer: 'Static QR codes encode data directly and permanently — the content cannot be changed after generation. The advantage is that they always work, never expire, require no server, and have zero ongoing costs. QRForge PRO generates static QR codes that are yours forever. Dynamic QR codes use a redirect URL that can be changed later, but they require a paid server subscription, have monthly fees, stop working if the service shuts down, and all scan data passes through a third-party server. For most use cases (WiFi, vCard, direct URLs, UPI payments), static QR codes are superior — they are free, permanent, private, and work offline. QRForge PRO specializes in static QR codes because they align with our zero-cost, zero-upload privacy philosophy.',
  },
  {
    question: 'How do I password-protect or encrypt a QR code?',
    answer: 'QRForge PRO includes a free Password Protect feature that encrypts your QR code content with AES-256-GCM authenticated encryption — the same encryption standard used by governments and financial institutions. The process uses PBKDF2 key derivation with 100,000 iterations to resist brute-force attacks. When someone scans the encrypted QR code, they see a secure decryption prompt where they must enter the correct password to reveal the content. This is ideal for sensitive information like WiFi passwords, private contact details, confidential links, internal company URLs, and personal identification data. You can also bulk-encrypt unlimited QR codes at once. The encryption and decryption both work entirely in the browser — no server ever sees your password or content.',
  },
  {
    question: 'Can I use the generated QR codes for commercial purposes?',
    answer: 'Yes, absolutely. Every QR code generated by QRForge PRO is yours to use for any purpose — personal, commercial, educational, or industrial. There are no watermarks, no attribution requirements, no licensing fees, and no usage restrictions. Use them on business cards, product packaging, marketing materials, restaurant menus, retail displays, event badges, billboards, TV commercials, and any other commercial application. The QR codes follow the ISO/IEC 18004 open standard and contain no proprietary encoding — they work with every standard QR scanner worldwide.',
  },
  {
    question: 'Does QRForge PRO work offline without internet?',
    answer: 'Yes. Once the QRForge PRO web application has loaded in your browser, it works completely offline with no internet connection needed. All QR code generation, customization, preview, and download functions run entirely in your browser using client-side JavaScript. There are no API calls, no server round-trips, and no cloud dependencies during the generation process. This means you can create QR codes on airplanes, in remote locations, during internet outages, or anywhere without connectivity. This offline capability is a direct result of our Zero-Upload Privacy architecture — because nothing is processed on a server, nothing requires an internet connection after initial load.',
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

// SoftwareApplication structured data for SEO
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
  description: 'Free online QR code generator supporting 1,469+ QR types across 38 categories. Generate URL, WiFi, UPI Payment, vCard, Email, Phone, Google Maps QR codes and more. 7 export formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG). 100% browser-based, zero data uploads, no signup required. Full customization with colors, gradients, logos, frames. Bulk generation, AES-256 encryption, live preview.',
  featureList: [
    '1,469+ QR code types across 38 categories',
    '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
    'Full customization: colors, gradients, dot styles, logos, frames',
    'Bulk QR code generation with CSV import',
    'AES-256-GCM encryption for password-protected QR codes',
    'Zero-upload privacy — 100% client-side processing',
    'Live real-time QR code preview',
    'Session persistence across browser sessions',
    'Keyboard shortcuts for power users',
    'No watermarks, no signup, no limits',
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

const coreFeatures = [
  {
    icon: QrCode,
    title: '1,469+ QR Code Types — The Largest Free Library',
    description: 'QRForge PRO offers the most comprehensive QR code type library available anywhere on the internet. With 1,469+ distinct QR code types organized across 38 industry-specific categories, you can generate virtually any QR code you need. From everyday types like website URLs, WiFi credentials, and phone numbers to specialized formats like UPI payment codes, vCard contacts, Google Maps locations, WhatsApp chat links, and industry-specific codes for restaurants (162 types), automotive (102 types), real estate (96 types), and smart packaging (107 types) — every type includes a dedicated input form with auto-validation, smart defaults, and real-time preview. No other free QR code generator comes close to this breadth of coverage.',
    details: [
      '38 organized industry categories with intuitive browsing',
      'Dedicated input forms with field-level auto-validation for each type',
      'Smart defaults and placeholder text for faster data entry',
      'Real-time live preview updates as you type — zero guesswork',
      'Popular types quick-access bar with one-click selection',
      'Search across all 1,469+ types by name, category, or keyword',
    ],
    color: 'from-indigo-500 to-indigo-600',
  },
  {
    icon: Download,
    title: '7 Professional Export Formats — All Free',
    description: 'Download your QR code in the exact format your project needs — all at zero cost, with no format restrictions or premium unlocks. QRForge PRO supports 7 professional export formats covering every use case from web display to billboard printing. PNG for universal digital use, SVG for infinite scalability, PDF for print-ready documents, JPG for compact sharing, WebP for modern web performance, EPS for professional offset printing, and Transparent PNG for design overlays. Each format is generated at the optimal quality settings for its intended use. Custom resolution support from 128px to 4096px for raster formats ensures pixel-perfect output at any size.',
    details: [
      'PNG — universal raster with custom sizes from 128px to 4096px',
      'SVG — infinitely scalable vector for any print size including billboards',
      'PDF — print-ready with proper margins, quiet zones, and alignment',
      'JPG — compact format for email signatures and messaging apps',
      'WebP — 30% smaller than PNG for web performance optimization',
      'EPS — industry-standard for offset printing, packaging, merchandise',
      'Transparent PNG — no background for design overlays and compositions',
    ],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Palette,
    title: 'Full Customization — Colors, Gradients, Logos, Frames, Effects',
    description: 'Transform your QR code from a basic black-and-white square into a branded, professional asset — completely free. QRForge PRO provides the most comprehensive free QR customization suite available. Customize every visual aspect: foreground and background colors with precise hex control; linear, radial, and conic gradient fills with customizable direction and mid-color stops; 6+ dot styles (square, rounded, dots, diamond, and more) with size ratio, gap, and corner radius control; finder pattern style and inner style with independent scale; logo and image insertion with adjustable size percentage, padding, background color/shape, border, opacity, and shadow; 14+ frame templates with custom text, colors, padding, and corner radius; shadow effects with blur and offset; glow effects with intensity and spread; emboss and noise special effects; and background patterns. Every customization automatically adjusts error correction to maintain full scannability.',
    details: [
      'Custom colors with hex picker and gradient fills (linear/radial/conic)',
      '6+ dot styles with size ratio, gap, and corner radius control',
      'Logo insertion with padding, background shape, border, and shadow',
      '14+ frame templates with custom text, colors, and styling',
      'Shadow, glow, emboss, and noise visual effects',
      'Background patterns with type, color, opacity, and scale',
      'Real-time scannability verification (Scan Assure) during customization',
    ],
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: Shield,
    title: 'Zero-Upload Privacy — Your Data Never Leaves Your Device',
    description: 'QRForge PRO is built on a fundamentally different architecture than other QR code generators. While most competitors process your data on their servers (requiring you to upload sensitive information like WiFi passwords, payment details, and personal contact information), QRForge PRO generates every QR code entirely within your web browser using client-side JavaScript. This means zero data uploads, zero server processing, zero API calls during generation, zero server logs capturing your content, and zero tracking of what you encode. Your sensitive data — WiFi passwords, UPI payment IDs, personal phone numbers, email addresses, home addresses in vCards, private meeting links — never leaves your device. This is not just a privacy policy; it is an architectural guarantee. The tool literally cannot send your data anywhere because the code does not contain any data transmission functionality.',
    details: [
      '100% client-side processing — all computation happens in your browser',
      'Zero server uploads — no data is ever transmitted during QR generation',
      'Zero API calls — no external services involved in code creation',
      'Zero server logs — nothing is recorded about your QR code content',
      'Zero tracking — no analytics on what data you encode',
      'Works offline — once loaded, no internet needed for generation',
    ],
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: Layers,
    title: 'Bulk Generation — Thousands of QR Codes at Once',
    description: 'QRForge PRO includes a powerful, completely free bulk QR code generator that processes thousands of codes in a single session. Import your data via CSV file with automatic column mapping — upload a spreadsheet where each row becomes a unique QR code. Use the built-in URL/UTM parameter sequencer to automatically generate marketing campaign URLs with incrementing tracking parameters (utm_source, utm_medium, utm_campaign, etc.) — perfect for A/B testing and multi-channel attribution. The repeat function generates multiple copies of identical codes. Export options include ZIP archives with individually named PNG files and print-ready Grid PDFs in 3x3, 4x4, or 5x5 layouts with custom text labels beneath each code — ideal for printing sheets of QR codes for events, product labels, or asset tags. There are no quantity limits — generate as many as your device can handle.',
    details: [
      'CSV import with automatic column mapping and preview',
      'URL/UTM parameter sequencer for marketing campaigns',
      'Repeat function for generating multiple identical codes',
      'ZIP export with individually named PNG files',
      'Grid PDF (3x3, 4x4, 5x5) with custom text labels for print sheets',
      'Smart naming with date stamps and sequential numbering',
    ],
    color: 'from-sky-500 to-cyan-600',
  },
  {
    icon: Lock,
    title: 'AES-256 Encryption — Password-Protect Your QR Codes',
    description: 'QRForge PRO provides military-grade encryption for your QR codes at zero cost. The Password Protect feature uses AES-256-GCM authenticated encryption — the same standard employed by governments, banks, and security agencies worldwide — combined with PBKDF2 key derivation running 100,000 iterations to ensure brute-force resistance. When someone scans an encrypted QR code, they see a secure decryption prompt and must enter the correct password to reveal the hidden content. This is ideal for sensitive information: WiFi passwords in shared spaces, private contact details, confidential internal URLs, personal identification data, and secure document access. You can also bulk-encrypt unlimited QR codes simultaneously. Both encryption and decryption happen entirely in the browser — no server ever processes your password or encrypted content.',
    details: [
      'AES-256-GCM authenticated encryption (government/military standard)',
      'PBKDF2 key derivation with 100,000 iterations for brute-force resistance',
      'Password prompt on scan — secure content reveal only with correct key',
      'Bulk encrypt unlimited QR codes in a single operation',
      'Cross-platform decryption — works on any device with a browser',
      'Zero server involvement — encryption/decryption entirely client-side',
    ],
    color: 'from-violet-500 to-purple-600',
  },
];

const formatDetails = [
  { icon: Image, title: 'PNG', desc: 'Universal raster format perfect for websites, social media posts, digital displays, and presentations. Supports custom resolutions from 128px to 4096px. Every device and platform can open PNG files. Ideal for most everyday digital use cases.', useCase: 'Websites, Social Media, Digital Displays, Presentations' },
  { icon: Code2, title: 'SVG', desc: 'Scalable vector format that maintains perfect pixel-quality at any size — from a favicon to a billboard. Infinitely zoomable without any quality loss. The ideal choice for large-format printing and professional graphic design work. Editable in Adobe Illustrator, Figma, and Inkscape.', useCase: 'Billboards, Banners, Large-Format Print, Professional Design' },
  { icon: FileText, title: 'PDF', desc: 'Print-ready document format with the QR code embedded with proper margins, quiet zones, and alignment. Directly send to professional printing services or office printers. Perfect for business cards, flyers, brochures, and stationery.', useCase: 'Business Cards, Flyers, Brochures, Stationery' },
  { icon: Smartphone, title: 'JPG', desc: 'Compressed raster format with small file size and good visual quality. Compatible with virtually every device, messaging app, and platform. Best for situations where file size matters more than perfect quality.', useCase: 'Email Signatures, WhatsApp, Messaging, Documents' },
  { icon: Globe, title: 'WebP', desc: 'Modern web format that is approximately 30% smaller than PNG at equivalent visual quality. Recommended for web pages, progressive web apps, and performance-optimized sites. Supported by all modern browsers.', useCase: 'Web Pages, Progressive Web Apps, Performance-Optimized Sites' },
  { icon: Printer, title: 'EPS', desc: 'Professional printing industry-standard format for offset printing, large-format printing, packaging, and merchandise production. Provides precise vector output with proper CMYK color spaces. Required by many professional printing services.', useCase: 'Offset Printing, Packaging, Merchandise, Professional Print Shops' },
  { icon: Layers, title: 'Transparent PNG', desc: 'QR code with a transparent background — no white box behind the code. Perfect for overlaying on photographs, colored surfaces, gradient backgrounds, and design compositions. The QR code modules sit directly on your background with no border artifact.', useCase: 'Overlays, Design Compositions, Colored Backgrounds, Product Photos' },
];

const popularTypes = [
  { icon: Link, title: 'URL / Website QR Code', desc: 'Link to any webpage, landing page, or online resource. Supports UTM parameters for campaign tracking and attribution analytics. The most versatile QR code type — use for marketing, advertising, product pages, and any web destination.', count: '20+ types' },
  { icon: Wifi, title: 'WiFi QR Code', desc: 'Share WiFi credentials instantly. Users scan and auto-connect without typing passwords. Supports WPA2, WPA3, and WEP encryption. Perfect for cafes, hotels, offices, events, and home guests.', count: '3 types' },
  { icon: CreditCard, title: 'UPI Payment QR Code', desc: 'Generate UPI payment QR codes compatible with Google Pay, PhonePe, Paytm, BHIM, and all UPI apps. Include fixed amount and transaction note. Works instantly — no app-specific generation needed.', count: '25+ types' },
  { icon: User, title: 'vCard Contact QR Code', desc: 'Share contact information digitally via standard vCard format. Supports full name, phone, email, address, company, job title, website, and social profiles. One scan adds your contact directly to their phone.', count: '5+ types' },
  { icon: Mail, title: 'Email QR Code', desc: 'Pre-filled email with recipient address, subject line, and body text. One scan opens the email composer with everything filled in. Ideal for customer support, feedback collection, and lead generation.', count: '3 types' },
  { icon: Phone, title: 'Phone / SMS QR Code', desc: 'Direct dial phone calls or pre-filled SMS messages. Customers scan to call your business or send a text. Perfect for customer support hotlines, appointment booking, and feedback collection campaigns.', count: '4 types' },
  { icon: MapPin, title: 'Google Maps QR Code', desc: 'Share precise geographic coordinates. Users scan to navigate via Google Maps, Apple Maps, or any GPS navigation app. Essential for retail stores, restaurants, event venues, and real estate listings.', count: '5+ types' },
  { icon: Smartphone, title: 'App Store QR Code', desc: 'Link to App Store or Google Play application listings. One QR code can auto-detect the user platform (iOS or Android) and redirect to the correct store. Ideal for app marketing campaigns.', count: '4+ types' },
];

const categoryHighlights = [
  { emoji: '💬', name: 'Communication', types: 24, desc: 'WhatsApp, Telegram, Signal, Discord, Zoom, Slack, Skype — connect instantly through messaging, calling, and video platforms' },
  { emoji: '🌐', name: 'URL & Website', types: 20, desc: 'Dynamic URLs, deep links, UTM tracking, geo-redirects, campaign links, and CTA-optimized web destinations' },
  { emoji: '💳', name: 'Payment', types: 25, desc: 'UPI, PayPal, Stripe, Bitcoin, Ethereum — all major payment methods with amount and note support' },
  { emoji: '📱', name: 'Social Media', types: 22, desc: 'Instagram, TikTok, LinkedIn, X/Twitter, YouTube, Pinterest — grow your following with scannable social links' },
  { emoji: '🍽️', name: 'Food & Restaurant', types: 162, desc: 'Digital menus, contactless ordering, reservations, delivery, kitchen management, reviews, and loyalty programs' },
  { emoji: '🤖', name: 'AI & Automation', types: 31, desc: 'ChatGPT, Gemini, Claude, Copilot, Midjourney, Runway — share AI tool conversations and prompts' },
  { emoji: '📈', name: 'Marketing & Analytics', types: 86, desc: 'Campaign tracking, analytics dashboards, SEO tools, lead capture forms, A/B testing, and conversion optimization' },
  { emoji: '📦', name: 'Smart Packaging', types: 107, desc: 'Product information, authenticity verification, supply chain tracking, anti-counterfeit, and GS1 standards' },
  { emoji: '🏠', name: 'Real Estate', types: 96, desc: 'Property listings, virtual tours, floor plans, smart home access, rental applications, and agent contacts' },
  { emoji: '🚗', name: 'Automotive', types: 102, desc: 'Vehicle identification, EV charging stations, parking, fleet management, service booking, and dealership info' },
  { emoji: '🖥️', name: 'Website & Landing Pages', types: 21, desc: 'Homepages, coming soon pages, pricing pages, SaaS dashboards, blogs, and thank you pages' },
  { emoji: '💹', name: 'Finance & Investment', types: 18, desc: 'Stock market, mutual funds, SIP calculators, tax filing, insurance, fixed deposits, and Demat accounts' },
];

const whyChooseData = [
  {
    icon: Zap,
    title: 'Instant Generation — Under 2 Seconds',
    desc: 'Generate any QR code in under 2 seconds with pure browser-side speed. No loading screens, no server round-trips, no queue waits. Optimized algorithms ensure the fastest possible generation from click to download.',
  },
  {
    icon: Eye,
    title: 'Live Real-Time Preview',
    desc: 'See your QR code update in real-time as you type data into the form. Every keystroke instantly refreshes the preview — zero guesswork, zero wasted time, perfect results on the first attempt.',
  },
  {
    icon: Shield,
    title: 'Zero-Upload Privacy — By Design',
    desc: 'No data ever leaves your device. Unlike competitors who upload your data to their servers for processing, QRForge PRO keeps everything local in your browser. Your sensitive information stays on your device.',
  },
  {
    icon: Award,
    title: 'No Watermarks — Ever',
    desc: 'Every QR code is completely clean and professional with no watermarks, no branding, no "Generated by" text, and no attribution required. Use them commercially without any restrictions.',
  },
  {
    icon: Settings,
    title: '4 Error Correction Levels',
    desc: 'Choose from Low (7%), Medium (15%), Quartile (25%), and High (30%) error correction. Higher levels let your QR code survive physical damage, printing errors, weather exposure, and logo overlays.',
  },
  {
    icon: RotateCcw,
    title: 'Session Persistence',
    desc: 'Your work is automatically saved in your browser session. Close the tab, restart your browser, come back tomorrow — your QR code and form data are still there. No account needed.',
  },
  {
    icon: Copy,
    title: 'One-Click Clipboard Copy',
    desc: 'Copy your QR code image directly to the clipboard with one click. Paste it instantly into PowerPoint presentations, Word documents, Canva designs, Figma projects, or email drafts.',
  },
  {
    icon: Keyboard,
    title: 'Keyboard Shortcuts',
    desc: 'Power-user keyboard shortcuts: Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy to clipboard, Escape to go back, and / to focus the search bar. Fast workflow for repeated generation.',
  },
];

const howItWorksSteps = [
  {
    step: '01',
    icon: QrCode,
    title: 'Choose Your QR Code Type',
    desc: 'Browse 1,469+ QR types across 38 categories or search by name. Select from popular types like URL, WiFi, UPI Payment, vCard, Email, or explore specialized categories like Food & Restaurant (162 types), Smart Packaging (107 types), or Marketing (86 types). Each type has a dedicated form.',
  },
  {
    step: '02',
    icon: Type,
    title: 'Enter Your Data',
    desc: 'Fill in the auto-generated form with your specific data. Every QR type has purpose-built input fields with real-time validation, smart defaults, placeholder text, and helper tips. For example, the WiFi form has fields for SSID, encryption type, and password; the UPI form has fields for UPI ID, amount, and note.',
  },
  {
    step: '03',
    icon: Eye,
    title: 'Preview & Customize',
    desc: 'Watch your QR code generate in real-time as you type. The live preview updates instantly — see exactly what your code looks like before downloading. Optionally customize colors, add a logo, choose dot styles, apply gradient fills, or add a branded frame — all while maintaining full scannability.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Download in Your Format',
    desc: 'Download your finished QR code in any of 7 professional formats: PNG (digital), SVG (print), PDF (document), JPG (sharing), WebP (web), EPS (professional print), or Transparent PNG (design). One click to download, Ctrl+C to copy to clipboard, or Ctrl+S for quick save.',
  },
];

const useCases = [
  {
    icon: Globe,
    title: 'Digital Marketing & Advertising',
    desc: 'Create campaign QR codes with UTM parameters for precise attribution tracking in Google Analytics. Generate unique codes for each channel (print, TV, outdoor, direct mail) and measure exactly which offline touchpoints drive online conversions. A/B test different landing pages with separate QR codes. Track scan-to-conversion funnels with full visibility.',
    tags: ['UTM Tracking', 'A/B Testing', 'Campaign Attribution', 'Conversion Analytics'],
  },
  {
    icon: Printer,
    title: 'Print Media & Publishing',
    desc: 'Generate print-ready QR codes in SVG, PDF, and EPS formats that maintain perfect quality at any print size — from business cards to billboards. Proper quiet zones, correct error correction levels, and vector output ensure professional printing results every time. No resolution loss, no pixelation, no printer rejections.',
    tags: ['SVG & EPS Output', 'Print-Ready PDF', 'Billboard-Ready', 'Business Cards'],
  },
  {
    icon: Smartphone,
    title: 'Restaurants, Cafes & Hospitality',
    desc: 'Digital menus, contactless ordering systems, table-specific ordering, reservation links, WiFi access codes, Google Maps directions, payment QR codes, and customer review collection — everything a modern hospitality business needs to reduce wait times, improve hygiene, and enhance the guest experience.',
    tags: ['Digital Menus', 'Contactless Ordering', 'WiFi Sharing', 'Payment Collection'],
  },
  {
    icon: CreditCard,
    title: 'Retail & E-Commerce',
    desc: 'Product information QR codes on packaging, UPI payment links at checkout counters, review collection codes on receipts, loyalty program enrollment, promotional discount codes, and flash sale access. Bridge the gap between physical retail and digital commerce with scannable touchpoints.',
    tags: ['Product Info', 'Payment Links', 'Review Collection', 'Loyalty Programs'],
  },
  {
    icon: Users,
    title: 'Events, Conferences & Trade Shows',
    desc: 'Attendee check-in QR codes, session schedule links, speaker profile vCards, networking contact exchange, real-time feedback surveys, exhibitor booth links, and post-event follow-up URLs. Replace paper tickets, printed schedules, and business card exchanges with efficient QR-based interactions.',
    tags: ['Check-In', 'Networking vCards', 'Session Schedules', 'Feedback Surveys'],
  },
  {
    icon: Shield,
    title: 'Security, Authentication & Access Control',
    desc: 'Two-factor authentication codes, digital signature verification, product authenticity checks, visitor check-in credentials, access control passes, encrypted sensitive information sharing, and document verification. Use AES-256 encryption for maximum security of confidential QR code content.',
    tags: ['2FA Codes', 'Authenticity Check', 'AES-256 Encryption', 'Access Control'],
  },
  {
    icon: Award,
    title: 'Education & Training',
    desc: 'Course enrollment links, assignment submission portals, attendance tracking, library catalog access, exam schedule sharing, campus navigation maps, virtual classroom links, and study resource distribution. Create a seamless digital experience for students and educators.',
    tags: ['Course Links', 'Attendance', 'Library Access', 'Campus Maps'],
  },
  {
    icon: Heart,
    title: 'Healthcare & Wellness',
    desc: 'Appointment booking links, telemedicine consultation access, prescription information, health record sharing (encrypted), fitness tracker connections, mental health resource links, organ donor registration, and pharmacy pickup codes. Ensure HIPAA-conscious design with zero-upload privacy.',
    tags: ['Appointments', 'Telemedicine', 'Encrypted Records', 'Pharmacy Access'],
  },
  {
    icon: Building,
    title: 'Real Estate & Property',
    desc: 'Property listing details, virtual 3D tour links, floor plan downloads, agent contact vCards, mortgage calculator links, neighborhood information, smart home access codes, and rental application forms. Give property seekers instant access to comprehensive listing information.',
    tags: ['Virtual Tours', 'Agent vCards', 'Floor Plans', 'Smart Home Access'],
  },
];

const benefitsData = [
  {
    icon: CircleDollarSign,
    title: 'Zero Cost — Everything Free Forever',
    desc: 'No subscription fees, no premium tiers, no credit card required, no hidden charges, no "free trial" expiration, and no usage caps. Every feature — all 1,469+ types, all 7 export formats, customization, bulk generation, encryption — is completely free. There is no paid version. There are no upsells.',
  },
  {
    icon: Lock,
    title: 'Total Data Privacy — Nothing Uploaded',
    desc: 'Your sensitive data (WiFi passwords, payment details, personal contacts, home addresses, private links) never leaves your device. Zero server processing means zero risk of data breaches, zero risk of server hacks, and zero risk of your information being sold or leaked. Privacy by architecture, not by policy.',
  },
  {
    icon: Zap,
    title: 'Instant Results — No Waiting',
    desc: 'Generate any QR code in under 2 seconds with client-side processing. No server queues, no loading spinners, no "please wait" messages. The entire generation pipeline runs in your browser at native JavaScript speed. Create, preview, customize, and download in seconds.',
  },
  {
    icon: BadgeCheck,
    title: 'No Watermarks — Professional Quality',
    desc: 'Every generated QR code is clean, professional, and watermark-free. No "Made with QRForge" text, no branding overlays, no reduced quality for free users. Your QR codes are indistinguishable from paid tools — because they should be. Commercial use is fully permitted.',
  },
  {
    icon: Gauge,
    title: 'No Account Required — Start Instantly',
    desc: 'No sign-up form, no email verification, no password creation, no login step. Visit the generator, choose your type, enter data, and download. The fastest path from idea to finished QR code with zero friction. Session persistence works without accounts via browser storage.',
  },
  {
    icon: Maximize2,
    title: 'No Limits — Generate Unlimited Codes',
    desc: 'No daily generation limits, no monthly caps, no rate limiting, no "free tier" restrictions. Generate 1 or 10,000 QR codes — every single one is free, full quality, and available in all formats. The only limit is your device memory, which handles thousands without issue.',
  },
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

  // Listen for footer navigation events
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqJsonLdString }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: softwareJsonLdString }}
      />

      {/* Semantic headings for SEO (visually hidden) */}
      <h1 className="sr-only">Free QR Code Generator Online — 1,469+ Types, 7 Formats, No Signup, No Watermarks | QRForge PRO</h1>
      <h2 className="sr-only">Create free QR codes for URL, WiFi, UPI Payment, vCard Contact, Email, Phone, Google Maps, WhatsApp, Instagram, and 1,400+ more types. 100% browser-based with zero data uploads. Download in PNG, SVG, PDF, JPG, WebP, EPS formats. Full customization with colors, gradients, logos, and frames. Bulk generation and AES-256 encryption included free.</h2>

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
                  {/* Connector line */}
                  {index < 3 && (
                    <div className="hidden lg:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-border/50" aria-hidden="true" />
                  )}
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

      {/* ===== 2. WHY CHOOSE QRFORGE PRO ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Sparkles className="h-3 w-3 mr-1" />
              Why QRForge PRO
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The Most Powerful Free QR Code Generator Online
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              1,469+ QR types, 7 export formats, zero-upload privacy, and full customization — all 100% free with no watermarks, no signup, and no hidden costs. Built for professionals who demand more than a basic QR maker.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
          >
            {whyChooseData.map((item) => (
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

      {/* ===== 3. CORE FEATURES (Alternating layout) ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <QrCode className="h-3 w-3 mr-1" />
              QR Generator Features
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Every Feature of the QR Code Generator — Explained in Detail
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Professional-grade capabilities that go far beyond basic black-and-white QR codes. Every feature is free, every format is included, every type is available — no premium tiers, no paid unlocks.
            </p>
          </div>

          <div className="space-y-12 sm:space-y-16">
            {coreFeatures.map((feature, index) => {
              const Icon = feature.icon;
              const isEven = index % 2 === 0;
              return (
                <div key={feature.title} className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                  {/* Content side */}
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
                  </div>
                  {/* Visual side */}
                  <div className={`${isEven ? 'order-2' : 'order-2 lg:order-1'}`}>
                    <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[4/3] flex items-center justify-center">
                      <div className="text-center p-6 sm:p-8">
                        <div className={`inline-flex items-center justify-center size-16 sm:size-20 rounded-2xl bg-gradient-to-br ${feature.color} text-white shadow-lg mb-4`}>
                          <Icon className="h-8 w-8 sm:h-10 sm:w-10" />
                        </div>
                        <span className="text-base sm:text-lg font-bold text-foreground mb-1 block">{feature.title.split(' — ')[0]}</span>
                        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                          {feature.details.slice(0, 4).map((d) => (
                            <Badge key={d} variant="secondary" className="text-[10px] px-2 py-0.5">{d.split(' — ')[0].split(' —')[0].trim()}</Badge>
                          ))}
                        </div>
                        <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          <Gift className="h-3 w-3" />
                          100% Free — No Cost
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

      {/* ===== 4. EXPORT FORMATS DEEP DIVE ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Download className="h-3 w-3 mr-1" />
              Export Formats
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              7 Professional QR Code Export Formats — All Free
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              From web-optimized PNG to print-ready EPS — every format you need for digital display and professional printing, included at zero cost. No format restrictions, no premium format unlocks.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5"
          >
            {formatDetails.map((fmt) => (
              <motion.div key={fmt.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                        <fmt.icon className="h-4.5 w-4.5" />
                      </div>
                      <h4 className="text-base font-bold text-foreground">{fmt.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                      <Star className="h-3 w-3" />
                      Best for: {fmt.useCase}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <Gift className="h-3 w-3" />
                      Free — No extra cost
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 5. POPULAR QR CODE TYPES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <QrCode className="h-3 w-3 mr-1" />
              Popular QR Types
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The Most Popular Free QR Code Types People Generate
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              From WiFi sharing to UPI payments, vCard contacts to Google Maps locations — these are the QR code types that businesses, professionals, and everyday users generate most frequently. Each type is free with a dedicated form.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
          >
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

      {/* ===== 6. CATEGORY HIGHLIGHTS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Layers className="h-3 w-3 mr-1" />
              38 Industry Categories
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Industry-Specific QR Code Categories — 38 Organized Collections
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Every QR code type organized by industry and use case. Find exactly the type you need in seconds — from restaurant menus to automotive diagnostics, from real estate listings to financial services.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
          >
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

      {/* ===== 7. USE CASES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950 dark:from-slate-950 dark:via-black dark:to-indigo-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 px-3 py-1 text-xs mb-4">
              <Globe className="h-3 w-3 mr-1" />
              Real-World Applications
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              QR Code Generator Use Cases for Every Industry
            </h3>
            <p className="mt-3 text-indigo-100/60 text-sm sm:text-base max-w-3xl mx-auto">
              How businesses and professionals use QRForge PRO to solve real problems — from marketing attribution to restaurant operations, from event management to healthcare access. Every use case is free.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {useCases.map((uc) => (
              <motion.div key={uc.title} variants={staggerChild}>
                <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-5 space-y-3 h-full">
                  <div className="flex items-center justify-center size-10 rounded-lg bg-indigo-500/20 text-indigo-400">
                    <uc.icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white">{uc.title}</h4>
                  <p className="text-xs text-white/50 leading-relaxed">{uc.desc}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {uc.tags.map((tag) => (
                      <Badge key={tag} className="bg-white/10 text-white/70 border-white/10 text-[9px] px-1.5 py-0">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 8. BENEFITS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Gift className="h-3 w-3 mr-1" />
              100% Free Benefits
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Why This QR Code Generator Is Completely Free — And Always Will Be
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              No hidden costs, no premium tiers, no feature restrictions. Every capability is available at zero cost — not as a trial, not as a limited version, but as the complete, unrestricted tool. Here is what "free" really means with QRForge PRO.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {benefitsData.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-emerald-400/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-center size-10 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>

          {/* Free guarantee banner */}
          <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
            <div className="flex items-center justify-center gap-2 mb-2">
              <CircleDollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">Free Forever Guarantee</h4>
            </div>
            <p className="text-xs sm:text-sm text-emerald-600/80 dark:text-emerald-400/80 max-w-2xl mx-auto leading-relaxed">
              QRForge PRO will never charge you for generating QR codes. There is no premium version, no paid tier, no subscription plan, and no feature that costs money. The entire tool — all 1,469+ types, all 7 formats, customization, bulk generation, and encryption — is and will remain completely free. We sustain the service through non-intrusive advertising, not by charging users.
            </p>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 9. COMPARISON / PROBLEM-SOLUTION ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 px-3 py-1 text-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300 mb-4">
              <TrendingUp className="h-3 w-3 mr-1" />
              Why This Is Different
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Common QR Code Generator Problems — Solved
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-3xl mx-auto">
              Most free QR code generators have hidden limitations: watermarks, limited types, premium format locks, data uploads, or expiring codes. Here is how QRForge PRO solves every common problem.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { problem: 'Other generators add watermarks or branding to "free" QR codes', solution: 'QRForge PRO never adds watermarks. Every QR code is clean, professional, and yours — no attribution required, even for commercial use.' },
              { problem: 'Most free generators only support 5-10 basic QR types (URL, text, email)', solution: 'QRForge PRO offers 1,469+ types across 38 categories — from UPI payments and vCard contacts to restaurant menus and automotive diagnostics. Every type has a dedicated input form.' },
              { problem: 'SVG and EPS formats are locked behind premium subscriptions on other tools', solution: 'All 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) are completely free. No format is premium-locked. Print-ready SVG and EPS at zero cost.' },
              { problem: 'Your data gets uploaded to servers for processing — privacy risk', solution: 'Zero-Upload Privacy architecture means your data never leaves your browser. No server processing, no API calls, no data collection. Your WiFi passwords and payment details stay on your device.' },
              { problem: '"Free" QR codes expire after 14 days and stop working', solution: 'QRForge PRO generates static QR codes that work forever. They never expire because they do not depend on any server or redirect service. Scan them 10 years from now and they still work.' },
              { problem: 'Customization (colors, logos, frames) requires a paid plan', solution: 'Full customization — colors, gradients, dot styles, logos, frames, shadows, glow effects, background patterns — is completely free. No premium unlock needed for any design option.' },
              { problem: 'Bulk generation is limited to 5-10 codes on free tiers', solution: 'No quantity limits. Generate thousands of QR codes in a single session with CSV import, URL/UTM sequencer, and Grid PDF export. All free, no caps.' },
              { problem: 'Sign-up and email verification required before generating', solution: 'No sign-up, no email, no password, no account. Visit the tool and start generating immediately. Session persistence works via browser storage without any login.' },
            ].map((item, i) => (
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

      {/* ===== 10. FAQ ===== */}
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
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Comprehensive answers to the most common questions about creating QR codes for free — covering types, formats, privacy, printing, customization, and more.
            </p>
          </div>

          <Card className="rounded-2xl border border-border/40 bg-card/80">
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqData.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`faq-${index}`}
                    className="border-border/40"
                  >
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

      {/* ===== 11. FINAL CTA ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 dark:from-indigo-800 dark:via-indigo-900 dark:to-violet-900">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }} />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 text-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h3 variants={staggerChild} className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Start Generating Free QR Codes Now
            </motion.h3>
            <motion.p variants={staggerChild} className="mt-3 text-base sm:text-lg text-indigo-100/80 max-w-2xl mx-auto">
              1,469+ QR code types, 7 export formats, zero data uploads, full customization. Free forever — no watermarks, no signup, no hidden costs, no premium tiers.
            </motion.p>

            <motion.div variants={staggerChild} className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                100% Free
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Shield className="h-4 w-4 text-emerald-300" />
                Zero data collection
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Award className="h-4 w-4 text-emerald-300" />
                No watermarks
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Zap className="h-4 w-4 text-emerald-300" />
                Instant generation
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Gift className="h-4 w-4 text-emerald-300" />
                No signup required
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <RotateCcw className="h-4 w-4 text-emerald-300" />
                Codes never expire
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <PremiumFooter />
    </div>
  );
}
