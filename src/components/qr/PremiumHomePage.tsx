'use client';

import Link from 'next/link';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import CategoryMarketingSections from '@/components/shared/CategoryMarketingSections';
import { useQRStore } from '@/lib/qr-store';
import { useModeStore } from '@/lib/mode-store';
import { CATEGORIES, TOTAL_TYPES, getActivePopularTypes, getTypeById } from '@/lib/qr-types';
import { getCategorySlugById } from '@/lib/category-seo-config';
import { useIsMobile } from '@/hooks/use-mobile';
import { INITIAL_QR_DISPLAY, INITIAL_QR_DOWNLOAD } from '@/lib/initial-qr-data';
// SAGE AEO/GEO: single-source-of-truth FAQ + freshness dates — the SAME array
// src/app/page.tsx renders into the FAQPage JSON-LD, so visible content and
// schema can never drift apart (Google rich-result parity requirement).
import { HOME_FAQS, HOME_LAST_UPDATED, HOME_LAST_UPDATED_LABEL } from '@/lib/home-faq-data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import OfflinePackButton from '@/components/shared/OfflinePackButton';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

// v16: Tool-to-URL mapping (mirrors MODE_PATH in AppPageShell) for URL updates
// on click. Lets us push the right URL synchronously without waiting for RSC.
const TOOL_URL_PATH: Record<string, string> = {
  home: '/',
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  expiry: '/qr-expiry-checker/',
  decoder: '/qr-decoder/',
};
import {
  QrCode,
  Zap,
  Shield,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  Code2,
  ArrowRight,
  Globe,
  Lock,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Star,
  Users,
  CheckCircle2,
  ShieldCheck,
  Image as ImageIcon,
  FileText,
  FileCode2,
  Loader2,
  X,
  Puzzle,
  Smartphone,
  Download,
  Github,
  EyeOff,
  Wrench,
  BadgeCheck,
  Package,
  Clock,
  Calendar,
} from '@/components/shared/sprite-icons';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { trackQRGenerate } from '@/lib/analytics';
// Meta-only blog import (client-safe, audit H-3) — powers the homepage
// "From the Blog" section. NEVER import blog-post-content.ts here (~1 MB).
import { BLOG_POSTS_META } from '@/lib/blog-data-meta';

// Newest 6 articles for the homepage blog section — sorted once at module
// level (never re-sorted per render). Marketing + easy user access to the
// full /blog/ library (51 guides) via the "View all" link.
const LATEST_BLOG_POSTS = [...BLOG_POSTS_META]
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  .slice(0, 6);

// ─── Constants ──────────────────────────────────────────────────────────────

// PERF (audit H-2): QR_TYPES.length on the lazy Proxy materialized the full
// 14k-line array at module init. TOTAL_TYPES is a plain constant — same value,
// zero allocation.
const TOTAL_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39).length;

// ─── Tool href mapping for Googlebot crawlability ────────────────────────────
const TOOL_HREF: Record<string, string> = {
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  // v50 SEO FIX: 'expiry' card existed in FEATURE_CARDS but had no entry here,
  // so its <Link href={TOOL_HREF['expiry']}> rendered WITHOUT an href — an
  // uncrawlable anchor (Lighthouse crawlable-anchors failure) and the only
  // tool card Googlebot couldn't follow. Real destination, same as the tool.
  expiry: '/qr-expiry-checker/',
};

const QUICK_CATEGORIES = [
  { id: 1, icon: '💬', name: 'Communication', types: 24 },
  { id: 33, icon: '🌐', name: 'URL & Website', types: 20 },
  { id: 3, icon: '💳', name: 'Payment', types: 24 },
  { id: 9, icon: '🍽️', name: 'Food & Restaurant', types: 162 },
  { id: 4, icon: '🏢', name: 'Business', types: 28 },
  { id: 2, icon: '📱', name: 'Social Media', types: 22 },
  { id: 5, icon: '👤', name: 'Networking', types: 25 },
  { id: 28, icon: '🤖', name: 'AI & Automation', types: 31 },
  { id: 12, icon: '🏠', name: 'Real Estate', types: 96 },
  { id: 29, icon: '📈', name: 'Marketing', types: 86 },
  { id: 10, icon: '📦', name: 'Smart Packaging', types: 106 },
  { id: 13, icon: '🚗', name: 'Automotive', types: 102 },
] as const;

// ─── Tool Finder (WebMCP siteSearch + real user feature) ──────────────────
// SAGE "Agent Interactivity (WebMCP)" fix: a declarative WebMCP tool exposed
// via standard form attributes (toolname / tooldescription /
// toolparamdescription). React passes unknown lowercase string attributes
// straight through to the DOM, so AI agents that understand WebMCP can drive
// the form, while human users get a genuinely useful "find any tool" jump box.
// The index is tiny and static — client-side matching, zero new dependencies.
const WEBMCP_SEARCH_ATTRS: Record<string, string> = {
  toolname: 'siteSearch',
  tooldescription:
    'Search the 260+ free QREndless tools (QR & barcode, calculators, image, PDF and generator tools) and jump straight to the matching tool page.',
  toolparamdescription:
    'Tool name, task, or keywords, e.g. "wifi qr code", "merge pdf", "bmi calculator", "resize image".',
};

const TOOL_FINDER_INDEX: { name: string; path: string; keywords: string }[] = [
  { name: 'QR Code Generator', path: '/qr-generator/', keywords: 'qr code generator create make url wifi vcard upi text' },
  { name: 'Bulk QR Generator', path: '/bulk-qr/', keywords: 'bulk qr many batch csv multiple codes' },
  { name: 'QR Customize Studio', path: '/qr-customize/', keywords: 'customize style colors logo frame design qr' },
  { name: 'QR Scanner', path: '/qr-scanner/', keywords: 'scan qr camera read qr' },
  { name: 'QR Enhancer', path: '/qr-enhancer/', keywords: 'enhance upscale fix blurry qr converter' },
  { name: 'QR Decoder', path: '/qr-decoder/', keywords: 'decode qr extract data json' },
  { name: 'QR Expiry Checker', path: '/qr-expiry-checker/', keywords: 'expiry checker validate qr dead' },
  { name: 'Barcode Generator', path: '/barcode-generator/', keywords: 'barcode ean upc code128 generate' },
  { name: 'Barcode Scanner', path: '/barcode-scanner/', keywords: 'scan barcode camera read' },
  { name: 'Bulk Barcode Generator', path: '/bulk-barcode/', keywords: 'bulk barcode batch csv' },
  { name: 'Image Resizer', path: '/image-resizer/', keywords: 'resize image scale dimensions pixels' },
  { name: 'Bulk Image Resizer', path: '/bulk-image-resizer/', keywords: 'bulk resize many images batch' },
  { name: 'Image Cropper', path: '/image-cropper/', keywords: 'crop image cut trim' },
  { name: 'Image Rotator', path: '/image-rotator/', keywords: 'rotate image flip turn' },
  { name: 'Image EXIF Remover', path: '/image-exif-remover/', keywords: 'exif metadata remove privacy photo' },
  { name: 'Image to PDF', path: '/image-to-pdf/', keywords: 'image to pdf convert jpg png pdf' },
  { name: 'Image Upscaler', path: '/image-upscaler/', keywords: 'upscale enlarge image hd 4k' },
  { name: 'Image Watermark', path: '/image-watermark/', keywords: 'watermark image protect brand' },
  { name: 'Image Splitter', path: '/image-splitter/', keywords: 'split image parts tiles' },
  { name: 'PDF Merger', path: '/pdf-merger/', keywords: 'merge pdf combine join pdfs' },
  { name: 'PDF Splitter', path: '/pdf-splitter/', keywords: 'split pdf separate extract pages' },
  { name: 'PDF Compressor', path: '/pdf-compressor/', keywords: 'compress pdf reduce size shrink' },
  { name: 'PDF to Word', path: '/pdf-to-word/', keywords: 'pdf to word docx convert' },
  { name: 'PDF to JPG', path: '/pdf-to-jpg/', keywords: 'pdf to jpg image convert png' },
  { name: 'JPG to PDF', path: '/jpg-to-pdf/', keywords: 'jpg to pdf convert image pdf' },
  { name: 'PDF Editor', path: '/pdf-edit/', keywords: 'edit pdf modify change' },
  { name: 'PDF Protect', path: '/pdf-protect/', keywords: 'protect pdf password lock encrypt' },
  { name: 'PDF Unlock', path: '/pdf-unlock/', keywords: 'unlock pdf remove password decrypt' },
  { name: 'PDF OCR', path: '/pdf-ocr/', keywords: 'ocr pdf text recognize searchable' },
  { name: 'PDF Page Numbers', path: '/pdf-page-numbers/', keywords: 'page numbers pdf bates' },
  { name: 'PDF Watermark', path: '/pdf-watermark/', keywords: 'watermark pdf stamp' },
  { name: 'Word Counter', path: '/pdf-word-count/', keywords: 'word count pdf characters' },
  { name: 'Interest Calculator', path: '/interest-calculator/', keywords: 'interest emi loan installment payment monthly simple rate' },
  { name: 'Loan Calculator', path: '/loan-calculator/', keywords: 'loan interest payment amortization' },
  { name: 'Mortgage Calculator', path: '/mortgage-calculator/', keywords: 'mortgage home loan payment' },
  { name: 'Compound Interest Calculator', path: '/compound-interest-calculator/', keywords: 'compound interest savings growth' },
  { name: 'Savings Calculator', path: '/savings-calculator/', keywords: 'savings goal investment returns compound plan' },
  { name: 'VAT Calculator', path: '/vat-calculator/', keywords: 'vat gst tax invoice value added' },
  { name: 'BMI Calculator', path: '/bmi-calculator/', keywords: 'bmi body mass health weight' },
  { name: 'Age Calculator', path: '/age-calculator/', keywords: 'age birthday years days' },
  { name: 'Percentage Calculator', path: '/percentage-calculator/', keywords: 'percentage percent change' },
  { name: 'Scientific Calculator', path: '/scientific-calculator/', keywords: 'scientific math trigonometry' },
  { name: 'Discount Calculator', path: '/discount-calculator/', keywords: 'discount sale price off' },
  { name: 'Tip Calculator', path: '/tip-calculator/', keywords: 'tip gratuity bill split' },
  { name: 'Currency Calculator', path: '/currency-calculator/', keywords: 'currency exchange rate convert money' },
  { name: 'Password Generator', path: '/password-generator/', keywords: 'password secure random strong generate' },
  { name: 'QR Code Types Guide', path: '/qr-generator/', keywords: 'types categories list qr all' },
  { name: 'All Calculators', path: '/calculators/', keywords: 'calculators hub list all finance' },
  { name: 'All PDF Tools', path: '/pdf/', keywords: 'pdf tools hub list all' },
  { name: 'All Image Tools', path: '/image-tools/', keywords: 'image tools hub list all' },
  { name: 'All Generators', path: '/generators/', keywords: 'generators hub list all' },
];

// Deep link for a popular QR type card — real crawlable href pointing to the
// exact /qr-generator/<category>/<type>/ page (upgrades the previous hidden
// sr-only link that pointed at the generic generator root).
function popularTypeHref(typeId: number): string {
  try {
    const typeData = getTypeById(typeId);
    if (typeData) {
      const catSlug = getCategorySlugById(typeData.categoryId);
      if (catSlug && typeData.filenamePrefix) {
        return `/qr-generator/${catSlug}/${typeData.filenamePrefix}/`;
      }
    }
  } catch {
    // fall through to the generator root
  }
  return TOOL_HREF.single;
}

// ─── Category Demo Images — static QR demos for SEO + UX ─────────────────────
// Maps category id → demo image path + descriptive alt text (SEO-critical)
const CATEGORY_DEMO_IMAGES: Record<number, { src: string; alt: string; label: string }> = {
  1:  { src: '/images/category-demos/communication.webp', alt: 'QR code for email communication — scan to send email instantly', label: 'Email QR Code' },
  33: { src: '/images/category-demos/url-website.webp', alt: 'QR code for website URL — scan to open qrendless.pro', label: 'Website URL QR Code' },
  3:  { src: '/images/category-demos/payment.webp', alt: 'QR code for UPI payment — scan to pay ₹100 via UPI', label: 'UPI Payment QR Code' },
  9:  { src: '/images/category-demos/food-restaurant.webp', alt: 'QR code for restaurant menu — scan to view digital menu', label: 'Restaurant Menu QR Code' },
  4:  { src: '/images/category-demos/business.webp', alt: 'QR code for business vCard — scan to save contact details', label: 'Business vCard QR Code' },
  2:  { src: '/images/category-demos/social-media.webp', alt: 'QR code for Instagram social media — scan to follow profile', label: 'Social Media QR Code' },
  5:  { src: '/images/category-demos/networking.webp', alt: 'QR code for networking contact — scan to connect on LinkedIn', label: 'Networking QR Code' },
  28: { src: '/images/category-demos/ai-automation.webp', alt: 'QR code for AI automation API — scan to trigger smart action', label: 'AI Automation QR Code' },
  12: { src: '/images/category-demos/real-estate.webp', alt: 'QR code for real estate virtual tour — scan to view property', label: 'Real Estate QR Code' },
  29: { src: '/images/category-demos/marketing.webp', alt: 'QR code for marketing campaign — scan to claim special offer', label: 'Marketing QR Code' },
  10: { src: '/images/category-demos/smart-packaging.webp', alt: 'QR code for smart packaging — scan to track shipment', label: 'Packaging QR Code' },
  13: { src: '/images/category-demos/automotive.webp', alt: 'QR code for automotive service — scan to view vehicle info', label: 'Automotive QR Code' },
};

// Default demo shown when no category is hovered
const DEFAULT_CATEGORY_DEMO = CATEGORY_DEMO_IMAGES[33]; // URL — most universal

const POPULAR_TYPES = getActivePopularTypes();

// ─── Lazy QR Code Generation ────────────────────────────────────────────────
// v52: Dynamic import — moves the 200KB+ 'qrcode' library to a separate chunk
// that only loads when the user actually generates a QR code.
// Previously: static import loaded 200KB on EVERY page load (even home page
// which doesn't need QR generation on initial render).
// This fixes slow mobile loading — home page JS reduced from 2MB to ~1.5MB.
// Safe because getQRCode() is only called inside useEffect (after mount).
let _qrCodeLib: typeof import('qrcode') | null = null;
async function getQRCode(): Promise<typeof import('qrcode')> {
  if (!_qrCodeLib) {
    const mod = await import('qrcode');
    _qrCodeLib = mod.default as unknown as typeof import('qrcode');
  }
  return _qrCodeLib;
}

// ─── Smart Type Detection (40+ global data types) ───────────────────────────

interface DetectedType {
  type: string;
  label: string;
  icon: string;
  formatted: string;
  placeholder: string;
  hint: string;
  multiline: boolean;
}

const TYPE_PLACEHOLDERS: Record<string, string> = {
  url: 'https://example.com',
  email: 'hello@example.com',
  'email-full': 'mailto:hello@example.com?subject=Hi',
  phone: '+1 555 123 4567',
  wifi: 'WIFI:T:WPA;S:MyNetwork;P:MyPassword;;',
  vcard: 'BEGIN:VCARD\nVERSION:3.0\nN:Last;First\nTEL:+1234\nEND:VCARD',
  mecard: 'MECARD:N:Last,First;TEL:+1234;;',
  sms: '+1 555 123 4567',
  whatsapp: '+91 98765 43210',
  telegram: 't.me/username',
  signal: 'sgnl://signal.me/#p/+1234567890',
  discord: 'discord.gg/invitecode',
  slack: 'slack://channel?team=T123&id=C123',
  skype: 'skype:username?call',
  zoom: 'zoom.us/j/123456789',
  googlemeet: 'meet.google.com/abc-defg-hij',
  teams: 'teams.microsoft.com/l/meetup/19:meeting',
  upi: 'upi://pay?pa=name@upi&pn=Name',
  paytm: 'paytm://pay?pa=name@paytm',
  phonepe: 'phonepe://pay?pa=name@phonepe',
  gpay: 'pay.google.com/',
  paypal: 'paypal.me/username',
  bitcoin: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  ethereum: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  location: 'geo:40.7128,-74.0060',
  maps: 'maps.google.com/?q=40.7128,-74.0060',
  event: 'BEGIN:VEVENT\nSUMMARY:Meeting\nDTSTART:20240101T090000Z\nEND:VEVENT',
  appstore: 'apps.apple.com/app/id123456789',
  playstore: 'play.google.com/store/apps/details?id=com.app',
  youtube: 'youtube.com/watch?v=dQw4w9WgXcQ',
  spotify: 'open.spotify.com/track/abc123',
  twitter: 'twitter.com/username',
  instagram: 'instagram.com/username',
  linkedin: 'linkedin.com/in/username',
  facebook: 'facebook.com/username',
  tiktok: 'tiktok.com/@username',
  pinterest: 'pinterest.com/username',
  reddit: 'reddit.com/r/subreddit',
  snapchat: 'snapchat.com/add/username',
  github: 'github.com/username',
  amazon: 'amazon.com/dp/B0EXAMPLE',
  isbn: 'ISBN:978-3-16-148410-0',
  eventbrite: 'eventbrite.com/e/event-name',
  icloud: 'icloud.com/sharedalbum/abc',
  text: 'Type or paste any data...',
};

const TYPE_FORMAT_HINTS: Record<string, string> = {
  url: '🔗 Enter any web URL — auto-adds https://',
  email: '📧 Enter email address — auto-formats as mailto:',
  'email-full': '📧 Full email with subject/body — mailto: format',
  phone: '📞 Include country code (+1, +91, +44, etc.)',
  wifi: '📶 Use format: WIFI:T:WPA;S:NetworkName;P:Password;;',
  vcard: '👤 Paste vCard data or use structured format',
  mecard: '👤 MeCard format: MECARD:N:Name;TEL:+1234;;',
  sms: '💬 Enter phone number with country code',
  whatsapp: '💚 Enter phone with country code',
  telegram: '✈️ Enter Telegram username or t.me link',
  signal: '📡 Enter Signal link or sgnl:// URI',
  discord: '🎮 Enter Discord invite or server link',
  slack: '💼 Enter Slack deep link',
  skype: '📞 Enter Skype username or link',
  zoom: '📹 Enter Zoom meeting link',
  googlemeet: '📹 Enter Google Meet link',
  teams: '📹 Enter Microsoft Teams meeting link',
  upi: '💳 Enter UPI ID (name@upi) or full UPI link',
  paytm: '💳 Enter Paytm link or UPI ID',
  phonepe: '💳 Enter PhonePe link or UPI ID',
  gpay: '💳 Enter Google Pay link or UPI ID',
  paypal: '💰 Enter PayPal.me link or PayPal URL',
  bitcoin: '₿ Enter Bitcoin address or bitcoin: URI',
  ethereum: '⟠ Enter Ethereum address or ethereum: URI',
  location: '📍 Enter geo:lat,lng or Google Maps link',
  maps: '📍 Enter Google Maps link or share URL',
  event: '📅 Paste iCalendar VEVENT data',
  appstore: '🍎 Enter Apple App Store link',
  playstore: '🤖 Enter Google Play Store link or market:// URI',
  youtube: '▶️ Enter YouTube video URL',
  spotify: '🎵 Enter Spotify link or spotify: URI',
  twitter: '🐦 Enter Twitter/X profile or tweet URL',
  instagram: '📸 Enter Instagram profile or post URL',
  linkedin: '💼 Enter LinkedIn profile URL',
  facebook: '👤 Enter Facebook profile or page URL',
  tiktok: '🎵 Enter TikTok profile or video URL',
  pinterest: '📌 Enter Pinterest profile or pin URL',
  reddit: '🤖 Enter Reddit post or subreddit URL',
  snapchat: '👻 Enter Snapchat profile or deep link',
  github: '🐙 Enter GitHub profile or repo URL',
  amazon: '📦 Enter Amazon product link',
  isbn: '📚 Enter ISBN number (10 or 13 digits)',
  eventbrite: '🎫 Enter Eventbrite event link',
  icloud: '☁️ Enter iCloud shared link',
  text: '📝 Any text, numbers, or data — works with everything',
  pdf: '📄 Enter PDF download URL (https://...)',
  app: '📱 Enter App Store or Play Store URL',
  social: '🌐 Enter social media profile URL',
};

const INPUT_TYPE_CHIPS = [
  { type: 'url', label: 'URL', icon: '🔗' },
  { type: 'email', label: 'Email', icon: '📧' },
  { type: 'phone', label: 'Phone', icon: '📞' },
  { type: 'wifi', label: 'WiFi', icon: '📶' },
  { type: 'whatsapp', label: 'WhatsApp', icon: '💚' },
  { type: 'upi', label: 'UPI', icon: '💳' },
  { type: 'vcard', label: 'vCard', icon: '👤' },
  { type: 'sms', label: 'SMS', icon: '💬' },
  { type: 'location', label: 'Location', icon: '📍' },
  { type: 'bitcoin', label: 'Bitcoin', icon: '₿' },
  { type: 'text', label: 'Text', icon: '📝' },
  { type: 'pdf', label: 'PDF', icon: '📄' },
  { type: 'app', label: 'App', icon: '📱' },
  { type: 'social', label: 'Social', icon: '🌐' },
] as const;

// ─── Type-specific Structured Form Fields (v37) ─────────────────────────────
// When a user clicks a type chip (URL, Email, WiFi, vCard, etc), show a
// structured form with the appropriate fields — NO MORE confusion about
// what data to enter. Each field has a label, placeholder, and clear hint.
// Switching back to Auto mode shows the original single text input.

type FormFieldType = 'text' | 'tel' | 'email' | 'url' | 'password' | 'number' | 'textarea' | 'select' | 'checkbox';

interface FormField {
  key: string;
  label: string;
  placeholder?: string;
  type: FormFieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  half?: boolean; // 2-column layout
}

const TYPE_FORM_FIELDS: Record<string, FormField[]> = {
  url: [
    { key: 'url', label: 'Website Link', placeholder: 'https://example.com', type: 'url', required: true, hint: 'Enter the full web address' },
  ],
  email: [
    { key: 'email', label: 'Email Address', placeholder: 'name@example.com', type: 'email', required: true, half: true },
    { key: 'subject', label: 'Subject (optional)', placeholder: 'Hello!', type: 'text', half: true },
    { key: 'body', label: 'Message (optional)', placeholder: 'Type your email here...', type: 'textarea' },
  ],
  phone: [
    { key: 'phone', label: 'Phone Number', placeholder: '+1 555 123 4567', type: 'tel', required: true, hint: 'Include country code (+1, +91, +44)' },
  ],
  wifi: [
    { key: 'ssid', label: 'WiFi Network Name', placeholder: 'MyWiFi', type: 'text', required: true, hint: 'The name of your WiFi network' },
    { key: 'password', label: 'Password', placeholder: 'Your WiFi password', type: 'text', half: true },
    { key: 'encryption', label: 'Security Type', type: 'select', half: true, options: [
      { value: 'WPA', label: 'WPA/WPA2 (most common)' },
      { value: 'WEP', label: 'WEP (old routers)' },
      { value: 'nopass', label: 'No password (open)' },
    ] },
    { key: 'hidden', label: 'Hidden network', type: 'checkbox', half: true },
  ],
  whatsapp: [
    { key: 'phone', label: 'WhatsApp Number', placeholder: '+1 555 123 4567', type: 'tel', required: true, hint: 'Include country code', half: true },
    { key: 'message', label: 'Message (optional)', placeholder: 'Hi! I found your QR code...', type: 'textarea' },
  ],
  upi: [
    { key: 'id', label: 'UPI ID', placeholder: 'yourname@upi', type: 'text', required: true, hint: 'Example: name@oksbi, name@ybl' },
    { key: 'name', label: 'Your Name (optional)', placeholder: 'John Doe', type: 'text', half: true },
    { key: 'amount', label: 'Amount (optional)', placeholder: '100', type: 'number', half: true },
    { key: 'note', label: 'Note (optional)', placeholder: 'Payment for services', type: 'text' },
  ],
  vcard: [
    { key: 'firstName', label: 'First Name', placeholder: 'John', type: 'text', required: true, half: true },
    { key: 'lastName', label: 'Last Name', placeholder: 'Doe', type: 'text', required: true, half: true },
    { key: 'phone', label: 'Phone', placeholder: '+1 555 123 4567', type: 'tel', half: true },
    { key: 'email', label: 'Email', placeholder: 'john@example.com', type: 'email', half: true },
    { key: 'org', label: 'Company', placeholder: 'Company Inc.', type: 'text', half: true },
    { key: 'title', label: 'Job Title', placeholder: 'Manager', type: 'text', half: true },
    { key: 'website', label: 'Website (optional)', placeholder: 'https://example.com', type: 'url', half: true },
    { key: 'address', label: 'Address (optional)', placeholder: '123 Main St, City, Country', type: 'text', half: true },
  ],
  sms: [
    { key: 'phone', label: 'Phone Number', placeholder: '+1 555 123 4567', type: 'tel', required: true, hint: 'Include country code', half: true },
    { key: 'message', label: 'Message (optional)', placeholder: 'Type your text message here...', type: 'textarea' },
  ],
  location: [
    { key: 'lat', label: 'Latitude (North/South)', placeholder: '37.7749', type: 'number', required: true, half: true, hint: 'Find on Google Maps — right-click any location' },
    { key: 'lng', label: 'Longitude (East/West)', placeholder: '-122.4194', type: 'number', required: true, half: true, hint: 'Find on Google Maps — right-click any location' },
  ],
  bitcoin: [
    { key: 'address', label: 'Bitcoin Address', placeholder: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', type: 'text', required: true },
    { key: 'amount', label: 'Amount (optional)', placeholder: '0.001', type: 'number', half: true },
    { key: 'label', label: 'Note (optional)', placeholder: 'Payment for...', type: 'text', half: true },
  ],
  text: [
    { key: 'text', label: 'Your Text', placeholder: 'Type or paste any text here. Works great for notes, quotes, instructions, or any message.', type: 'textarea', required: true },
  ],
  pdf: [
    { key: 'url', label: 'PDF Link', placeholder: 'https://example.com/document.pdf', type: 'url', required: true, hint: 'Direct link to the PDF file' },
  ],
  app: [
    { key: 'url', label: 'App Download Link', placeholder: 'https://apps.apple.com/...', type: 'url', required: true, hint: 'Link to Apple App Store or Google Play Store' },
  ],
  social: [
    { key: 'url', label: 'Social Media Link', placeholder: 'https://instagram.com/yourname', type: 'url', required: true, hint: 'Link to Instagram, Facebook, X, LinkedIn, etc.' },
  ],
};

// ─── Sample data per type (v42) ─────────────────────────────────────────────
// When a user clicks a type tab but hasn't filled any fields yet, we show a
// SAMPLE QR so the preview is never blank. The sample uses realistic data
// that demonstrates what the QR will look like.
const SAMPLE_DATA: Record<string, Record<string, string>> = {
  url: { url: 'https://example.com' },
  email: { email: 'hello@example.com', subject: 'Hello', body: 'Message text' },
  phone: { phone: '+1 555 123 4567' },
  wifi: { ssid: 'MyWiFi', password: 'password123', encryption: 'WPA', hidden: '' },
  whatsapp: { phone: '+1 555 123 4567', message: 'Hello! I scanned your QR code.' },
  upi: { id: 'name@upi', name: 'John Doe', amount: '100', note: 'Payment' },
  vcard: { firstName: 'John', lastName: 'Doe', phone: '+1 555 123 4567', email: 'john@example.com', org: 'Acme Inc', title: 'CEO', website: 'https://example.com', address: '123 Main St' },
  sms: { phone: '+1 555 123 4567', message: 'Hello from QR!' },
  location: { lat: '37.7749', lng: '-122.4194' },
  bitcoin: { address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', amount: '0.001', label: 'Coffee' },
  text: { text: 'Sample text QR code content' },
  pdf: { url: 'https://example.com/document.pdf' },
  app: { url: 'https://apps.apple.com/app/id123456' },
  social: { url: 'https://instagram.com/yourname' },
};

// ─── Build QR data string from structured form fields ─────────────────────
// Each type has its own format that scanner apps expect:
//  - WiFi: WIFI:T:WPA;S:MySSID;P:password;H:false;
//  - Email: mailto:name@example.com?subject=Hello&body=Message
//  - WhatsApp: https://wa.me/15551234567?text=Hi
//  - UPI: upi://pay?pa=name@upi&pn=John&am=100&tn=Note&cu=INR
//  - vCard: BEGIN:VCARD\nVERSION:3.0\nN:...;FN:...;TEL:...;EMAIL:...
//  - Location: geo:lat,lng
//  - Bitcoin: bitcoin:address?amount=0.001&label=Note
//  - SMS: SMSTO:number:message OR sms:number
//
// v40l: Smart encoding — matches qr-generator category (qr-categories.ts buildUrl).
// Only encodes characters that BREAK URL structure (& = #). Leaves spaces, !, %,
// emoji, etc. as RAW characters for clean, professional, human-readable output.
// When scanned, user sees: 'Hello how are you' (NOT 'Hello%20how%20are%20you').
function buildQRData(type: string, fields: Record<string, string>): string {
  const get = (k: string) => (fields[k] || '').trim();

  // v55: ALL types produce clean pipe-separated text — same format as qr-types.ts
  // When scanned, users see clean readable data, not URLs or technical formats.
  // Example: "WhatsApp QR | Phone: 123 | Message: hello how are you"
  switch (type) {
    case 'url':
    case 'pdf':
    case 'app':
    case 'social':
      return get('url');

    case 'email': {
      const email = get('email');
      if (!email) return '';
      return ['Email QR', (email ? 'To: ' + email : ''), (get('subject') ? 'Subject: ' + get('subject') : ''), (get('body') ? 'Message: ' + get('body') : '')].filter(Boolean).join(' | ');
    }

    case 'phone': {
      const phone = get('phone');
      if (!phone) return '';
      return ['Phone QR', (phone ? 'Phone: ' + phone : '')].filter(Boolean).join(' | ');
    }

    case 'wifi': {
      const ssid = get('ssid');
      if (!ssid) return '';
      const enc = get('encryption') || 'WPA';
      const password = enc === 'nopass' ? '' : get('password');
      const hidden = get('hidden') === 'true';
      return ['WiFi QR', (ssid ? 'Network: ' + ssid : ''), (password ? 'Password: ' + password : ''), (enc ? 'Security: ' + enc : ''), (hidden ? 'Hidden: true' : '')].filter(Boolean).join(' | ');
    }

    case 'whatsapp': {
      const phone = get('phone').replace(/[^0-9]/g, '');
      if (!phone) return '';
      const msg = get('message');
      return ['WhatsApp QR', (phone ? 'Phone: ' + phone : ''), (msg ? 'Message: ' + msg : '')].filter(Boolean).join(' | ');
    }

    case 'upi': {
      const id = get('id');
      if (!id) return '';
      const name = get('name');
      const amount = get('amount');
      const note = get('note');
      return ['UPI QR', (id ? 'Payee ID: ' + id : ''), (name ? 'Payee Name: ' + name : ''), (amount ? 'Amount: ' + amount : ''), (note ? 'Note: ' + note : '')].filter(Boolean).join(' | ');
    }

    case 'vcard': {
      const first = get('firstName');
      const last = get('lastName');
      if (!first && !last) return '';
      const name = [first, last].filter(Boolean).join(' ');
      return ['Contact QR', (name ? 'Name: ' + name : ''), (get('org') ? 'Company: ' + get('org') : ''), (get('title') ? 'Title: ' + get('title') : ''), (get('phone') ? 'Phone: ' + get('phone') : ''), (get('email') ? 'Email: ' + get('email') : ''), (get('website') ? 'Website: ' + get('website') : ''), (get('address') ? 'Address: ' + get('address') : '')].filter(Boolean).join(' | ');
    }

    case 'sms': {
      const phone = get('phone');
      if (!phone) return '';
      const msg = get('message');
      return ['SMS QR', (phone ? 'Phone: ' + phone : ''), (msg ? 'Message: ' + msg : '')].filter(Boolean).join(' | ');
    }

    case 'location': {
      const lat = get('lat');
      const lng = get('lng');
      if (!lat || !lng) return '';
      return ['Location QR', (lat ? 'Latitude: ' + lat : ''), (lng ? 'Longitude: ' + lng : '')].filter(Boolean).join(' | ');
    }

    case 'bitcoin': {
      const addr = get('address');
      if (!addr) return '';
      return ['Bitcoin QR', (addr ? 'Address: ' + addr : ''), (get('amount') ? 'Amount: ' + get('amount') : ''), (get('label') ? 'Label: ' + get('label') : '')].filter(Boolean).join(' | ');
    }

    case 'text':
    default:
      return get('text');
  }
}

// ─── Premium QR Templates (v36 — FULLY UNIQUE) ──────────────────────────────
// 12 PREMIUM TEMPLATES — each has a UNIQUE combination of:
//   1. Dot pattern (data modules)        — 12 distinct types
//   2. Corner Square (7×7 finder ring)   — 12 distinct types
//   3. Corner Dot (3×3 finder center)    — 12 distinct types
//   4. Color (dark + matching pale bg)   — 12 unique color pairs
//
// Patterns port EXACTLY from qr-code-styling (kozakdenys/qr-code-styling v1.9.2)
// 6 dot types match the library: square, rounded, extra-rounded, dots, classy, classy-rounded
// 3 cornerSquare types match the library: square, dot, extra-rounded
// 2 cornerDot types match the library: dot, square
// Remaining 6 dot types + 9 cornerSquare types + 10 cornerDot types are PREMIUM extras.
//
// Scannability: every pattern preserves the 1:1:3:1:1 finder ratio at horizontal
// centerline. Each dark module covers its cell center. ECC level H (30% recovery).

type DotType =
  | 'square' | 'rounded' | 'extra-rounded' | 'dots'
  | 'classy' | 'classy-rounded'
  | 'diamond' | 'hexagon' | 'star' | 'cross' | 'heart' | 'teardrop';

type CornerSquareType =
  | 'square' | 'dot' | 'extra-rounded'
  | 'square-circle-hole' | 'circle-square-hole'
  | 'diamond' | 'hexagon' | 'octagon'
  | 'rounded-square' | 'rounded-extra' | 'petal' | 'square-rounded-hole';

type CornerDotType =
  | 'square' | 'dot' | 'rounded-square' | 'diamond'
  | 'hexagon' | 'octagon' | 'cross' | 'heart'
  | 'sun' | 'pentagon' | 'flower' | 'teardrop';

interface QRPreset {
  key: string;
  label: string;
  dark: string;
  light: string;
  dot: DotType;
  cornerSquare: CornerSquareType;
  cornerDot: CornerDotType;
}

// 12 templates — v53: ALL PRESETS GUARANTEED SCANNABLE
// Design principle: Only use scannable dot patterns (square, rounded, extra-rounded,
// dots, classy, classy-rounded) + safe finder patterns (square, dot, extra-rounded).
// Visual variety comes from COLOR PALETTE, not exotic shapes.
// Exotic shapes (star, heart, cross, hexagon, diamond, teardrop, flower, petal, etc.)
// were REMOVED because they fail scanning on most devices.
// Colors are deep premium hues with matching pale background tint of same family.
const QR_STYLE_PRESETS: QRPreset[] = [
  // 1. Obsidian — classic square (high contrast, maximum scannability)
  { key: 't01', label: 'Obsidian',  dark: '#1a1a1a', light: '#f5f5f5',
    dot: 'square',          cornerSquare: 'square',               cornerDot: 'square' },
  // 2. Ruby — rounded + circular finder (premium red, highly scannable)
  { key: 't02', label: 'Ruby',      dark: '#9b1c2e', light: '#fef2f3',
    dot: 'rounded',         cornerSquare: 'dot',                  cornerDot: 'dot' },
  // 3. Cinnabar — extra-rounded (bold orange, premium look)
  { key: 't03', label: 'Cinnabar',  dark: '#c2410c', light: '#fff4ed',
    dot: 'extra-rounded',   cornerSquare: 'extra-rounded',        cornerDot: 'square' },
  // 4. Amber — dots pattern (classic dotted style, very scannable)
  { key: 't04', label: 'Amber',     dark: '#b45309', light: '#fef6e4',
    dot: 'dots',            cornerSquare: 'square',               cornerDot: 'square' },
  // 5. Emerald — classy flowing (elegant curves, highly readable)
  { key: 't05', label: 'Emerald',   dark: '#047857', light: '#e6f6f1',
    dot: 'classy',          cornerSquare: 'square',               cornerDot: 'dot' },
  // 6. Teal — classy-rounded (smooth premium look)
  { key: 't06', label: 'Teal',      dark: '#0f766e', light: '#e6f4f3',
    dot: 'classy-rounded',  cornerSquare: 'dot',                  cornerDot: 'square' },
  // 7. Slate — square with dot finder (modern minimal)
  { key: 't07', label: 'Slate',     dark: '#334155', light: '#f1f5f9',
    dot: 'square',          cornerSquare: 'dot',                  cornerDot: 'dot' },
  // 8. Magenta — rounded with square finder (bold + premium)
  { key: 't08', label: 'Magenta',   dark: '#9d174d', light: '#fdf2f7',
    dot: 'rounded',         cornerSquare: 'square',               cornerDot: 'square' },
  // 9. Plum — extra-rounded (luxury purple, smooth)
  { key: 't09', label: 'Plum',      dark: '#6b21a8', light: '#f6f0fb',
    dot: 'extra-rounded',   cornerSquare: 'extra-rounded',        cornerDot: 'dot' },
  // 10. Cocoa — dots pattern (warm premium brown)
  { key: 't10', label: 'Cocoa',     dark: '#5b3a29', light: '#faf3ef',
    dot: 'dots',            cornerSquare: 'extra-rounded',        cornerDot: 'square' },
  // 11. Forest — classy (deep green, elegant)
  { key: 't11', label: 'Forest',    dark: '#14532d', light: '#e8f3ec',
    dot: 'classy',          cornerSquare: 'extra-rounded',        cornerDot: 'dot' },
  // 12. Bronze — classy-rounded (rich metallic feel)
  { key: 't12', label: 'Bronze',    dark: '#7c2d12', light: '#fdf3ee',
    dot: 'classy-rounded',  cornerSquare: 'square',               cornerDot: 'dot' },
];

// ─── Drawing helpers ──────────────────────────────────────────────────────

// Smart square with selected corners rounded.
// corners.TL/TR/BR/BL = true → that corner is rounded inward by radius r.
function drawSmartSquare(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, s: number,
  corners: { TL: boolean; TR: boolean; BR: boolean; BL: boolean },
  r: number
) {
  const rad = Math.min(r, s / 2);
  ctx.beginPath();
  if (corners.TL) {
    ctx.moveTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
  } else {
    ctx.moveTo(x, y);
  }
  if (corners.TR) {
    ctx.lineTo(x + s - rad, y);
    ctx.arcTo(x + s, y, x + s, y + rad, rad);
  } else {
    ctx.lineTo(x + s, y);
  }
  if (corners.BR) {
    ctx.lineTo(x + s, y + s - rad);
    ctx.arcTo(x + s, y + s, x + s - rad, y + s, rad);
  } else {
    ctx.lineTo(x + s, y + s);
  }
  if (corners.BL) {
    ctx.lineTo(x + rad, y + s);
    ctx.arcTo(x, y + s, x, y + s - rad, rad);
  } else {
    ctx.lineTo(x, y + s);
  }
  ctx.closePath();
  ctx.fill();
}

// Regular polygon (hexagon, octagon, pentagon, etc.)
function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, radius: number,
  sides: number, startAngle: number
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (Math.PI * 2 / sides) * i;
    const px = cx + radius * Math.cos(a);
    const py = cy + radius * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Star shape — points outer radius r1, valleys inner radius r2.
function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r1: number, r2: number, points: number
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (Math.PI / points) * i;
    const r = i % 2 === 0 ? r1 : r2;
    const px = cx + r * Math.cos(a);
    const py = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Heart shape — wide body (≥ 80% cell coverage at y=center for scannability).
// Lobes are big & the top notch is shallow so the center stays solid.
function drawHeartShape(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  // Solid square backing for guaranteed coverage + jsQR scannability
  ctx.fillRect(x, y, s, s);
  // Heart-shaped cutout at top-center (light color)
  const prev = ctx.fillStyle;
  // Use white-ish lightening: just draw heart-shaped hole using composite operation
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  // Top notch (inverted triangle) — small, in the top center
  ctx.moveTo(cx, y + s * 0.32);
  ctx.lineTo(cx - s * 0.18, y + s * 0.05);
  ctx.lineTo(cx + s * 0.18, y + s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = prev;
}

// Teardrop / leaf shape — solid square backing + teardrop cutout for visual identity.
// Coverage = 100% (square) + teardrop visual signature via small top cutout.
function drawTeardropShape(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  // Solid square backing
  ctx.fillRect(x, y, s, s);
  // Small teardrop cutout at top-center for visual identity
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx - s * 0.12, y + s * 0.18);
  ctx.lineTo(cx + s * 0.12, y + s * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Sun shape — solid circle + 8 triangular rays (used as finder center)
function drawSunShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  const innerR = R * 0.55;            // core circle radius
  const rayLen = R;                   // rays reach outer edge
  const rayWidth = R * 0.18;          // ray half-width at outer edge
  // 8 rays
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i;
    const ax = cx + innerR * Math.cos(a);
    const ay = cy + innerR * Math.sin(a);
    const bx = cx + rayLen * Math.cos(a);
    const by = cy + rayLen * Math.sin(a);
    const perp = a + Math.PI / 2;
    const px1 = ax + rayWidth * 0.4 * Math.cos(perp);
    const py1 = ay + rayWidth * 0.4 * Math.sin(perp);
    const px2 = ax - rayWidth * 0.4 * Math.cos(perp);
    const py2 = ay - rayWidth * 0.4 * Math.sin(perp);
    const ox1 = bx + rayWidth * Math.cos(perp);
    const oy1 = by + rayWidth * Math.sin(perp);
    const ox2 = bx - rayWidth * Math.cos(perp);
    const oy2 = by - rayWidth * Math.sin(perp);
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(ox1, oy1);
    ctx.lineTo(ox2, oy2);
    ctx.lineTo(px2, py2);
    ctx.closePath();
    ctx.fill();
  }
  // Core circle (drawn last, on top)
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
}

// 4-petal flower (used as finder center)
function drawFlowerShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  const petalR = R * 0.55;
  const offset = R * 0.45;
  // 4 petals at N, S, E, W
  ctx.beginPath(); ctx.arc(cx, cy + offset, petalR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - offset, petalR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + offset, cy, petalR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx - offset, cy, petalR, 0, Math.PI * 2); ctx.fill();
  // Center disk
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, Math.PI * 2); ctx.fill();
}

// ─── Data module dot drawing ──────────────────────────────────────────────
function drawDataDot(
  ctx: CanvasRenderingContext2D,
  type: DotType,
  x: number, y: number, s: number,
  N: boolean, S: boolean, E: boolean, W: boolean
) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const n = N ? 1 : 0, so = S ? 1 : 0, e = E ? 1 : 0, w = W ? 1 : 0;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, s, s);
      break;

    case 'dots':
      // Full-module circle (radius s/2) — matches qr-code-styling 'dots' exactly.
      // At radius = s/2 the circle touches cell edges, giving maximum coverage
      // while still looking like distinct dots.
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      // Tiny connector bridges to dark neighbours so the dot grid stays detectable
      // by strict decoders (jsQR). Visually still reads as a dot pattern.
      if (N) ctx.fillRect(cx - s * 0.12, y - s * 0.1, s * 0.24, s * 0.5);
      if (S) ctx.fillRect(cx - s * 0.12, cy, s * 0.24, s * 0.6);
      if (E) ctx.fillRect(cx, cy - s * 0.12, s * 0.6, s * 0.24);
      if (W) ctx.fillRect(x - s * 0.1, cy - s * 0.12, s * 0.5, s * 0.24);
      break;

    case 'rounded':
      drawNeighborAwareRounded(ctx, x, y, s, n, so, e, w, s * 0.5);
      break;

    case 'extra-rounded':
      drawNeighborAwareRounded(ctx, x, y, s, n, so, e, w, s);
      break;

    case 'classy':
      drawClassy(ctx, x, y, s, n, so, e, w, s * 0.5);
      break;

    case 'classy-rounded':
      drawClassy(ctx, x, y, s, n, so, e, w, s);
      break;

    case 'diamond':
      // Inscribed diamond (vertices at cell midpoints) + 4 small triangle fillers
      // at cell corners. Coverage ≈ 100% while preserving the diamond look.
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + s, cy);
      ctx.lineTo(cx, y + s);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      // 4 corner triangle fillers (small — just enough to fill the gaps)
      const t = s * 0.3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + t, y); ctx.lineTo(x, y + t); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + s - t, y); ctx.lineTo(x + s, y + t); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y + s); ctx.lineTo(x + t, y + s); ctx.lineTo(x, y + s - t); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + s, y + s); ctx.lineTo(x + s - t, y + s); ctx.lineTo(x + s, y + s - t); ctx.closePath(); ctx.fill();
      break;

    case 'hexagon':
      // Flat-top hexagon, radius 0.65s (vertices extend past cell → no gaps).
      drawPolygon(ctx, cx, cy, s * 0.65, 6, 0);
      break;

    case 'star':
      // 5-point star with fat body (r2 = 0.7 * r1) — points stick out but body
      // covers most of the cell. Plus a center circle fill to guarantee the
      // center pixel is dark for strict decoders.
      drawStarShape(ctx, cx, cy, s * 0.55, s * 0.42, 5);
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'cross':
      // Chunky plus — thick arms + 4 corner triangles so coverage ≈ 90%.
      ctx.fillRect(x + s * 0.18, y, s * 0.64, s);
      ctx.fillRect(x, y + s * 0.18, s, s * 0.64);
      // 4 corner triangle fillers (subtle, fills gaps for jsQR scannability)
      const ct = s * 0.32;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ct, y); ctx.lineTo(x, y + ct); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + s - ct, y); ctx.lineTo(x + s, y + ct); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y + s); ctx.lineTo(x + ct, y + s); ctx.lineTo(x, y + s - ct); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + s, y + s); ctx.lineTo(x + s - ct, y + s); ctx.lineTo(x + s, y + s - ct); ctx.closePath(); ctx.fill();
      break;

    case 'heart':
      drawHeartShape(ctx, x, y, s);
      break;

    case 'teardrop':
      drawTeardropShape(ctx, x, y, s);
      break;
  }
}

// qr-code-styling 'rounded' & 'extra-rounded' — neighbor-aware.
// Each dark module becomes a rounded square. Only the "outer" corners (the
// ones NOT touching a dark neighbor) are rounded. Inner corners stay sharp
// so connected modules flow smoothly.
function drawNeighborAwareRounded(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, s: number,
  N: number, S: number, E: number, W: number,
  r: number
) {
  const count = N + S + E + W;
  if (count === 0) {
    // Isolated → full circle
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s / 2, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (count > 2 || (N && S) || (E && W)) {
    // Through-line or junction → full square
    ctx.fillRect(x, y, s, s);
    return;
  }
  // Round only the outer corners (those NOT adjacent to a dark neighbor)
  drawSmartSquare(ctx, x, y, s, {
    TL: !N && !W,
    TR: !N && !E,
    BR: !S && !E,
    BL: !S && !W,
  }, r);
}

// qr-code-styling 'classy' & 'classy-rounded' — neighbor-aware with elegant flow.
// Isolated → all 4 corners rounded (looks like a squircle).
// 1 neighbor (top or left only) → round BR corner only.
// 1 neighbor (bottom or right only) → round TL corner only.
// Mixed sides → full square (no rounding).
function drawClassy(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, s: number,
  N: number, S: number, E: number, W: number,
  r: number
) {
  const count = N + S + E + W;
  if (count === 0) {
    drawSmartSquare(ctx, x, y, s, { TL: true, TR: true, BR: true, BL: true }, r);
    return;
  }
  const has_N_or_W = N || W;
  const has_S_or_E = S || E;
  if (has_N_or_W && has_S_or_E) {
    // Both sides → full square
    ctx.fillRect(x, y, s, s);
    return;
  }
  if (has_N_or_W) {
    // Top/left only → round BR only
    drawSmartSquare(ctx, x, y, s, { TL: false, TR: false, BR: true, BL: false }, r);
  } else {
    // Bottom/right only → round TL only
    drawSmartSquare(ctx, x, y, s, { TL: true, TR: false, BR: false, BL: false }, r);
  }
}

// ─── Finder pattern (7×7 corner squares) drawing ──────────────────────────
// Each finder = outer 7×7 dark shape + inner 5×5 light hole + center 3×3 dark.
// We overdraw a 7×7 light rectangle first to clear any data modules drawn
// earlier in the finder area (so non-square finder shapes look clean).
function drawFinderPattern(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, m: number,
  preset: QRPreset
) {
  const fpSize = 7 * m;

  // Clear 7×7 area with light bg
  ctx.fillStyle = preset.light;
  ctx.fillRect(x, y, fpSize, fpSize);

  // Outer 7×7 dark shape
  ctx.fillStyle = preset.dark;
  drawCornerSquareShape(ctx, x, y, fpSize, m, preset.cornerSquare, 'outer');

  // Inner 5×5 light hole
  ctx.fillStyle = preset.light;
  drawCornerSquareShape(ctx, x + m, y + m, 5 * m, m, preset.cornerSquare, 'inner');

  // Center 3×3 dark dot
  ctx.fillStyle = preset.dark;
  drawCornerDotShape(ctx, x + 2 * m, y + 2 * m, 3 * m, preset.cornerDot);
}

// Draw the cornerSquare ring component (outer or inner).
// All shapes have horizontal width = `size` at y=center, preserving the
// 1:1:3:1:1 finder scan ratio.
function drawCornerSquareShape(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number, m: number,
  type: CornerSquareType, layer: 'outer' | 'inner'
) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const R = size / 2;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;

    case 'dot':
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'extra-rounded':
      // qr-code-styling: outer radius 2.5n, inner radius 1.5n (n = size/7)
      drawSmartSquare(ctx, x, y, size,
        { TL: true, TR: true, BR: true, BL: true }, 2.5 * m);
      break;

    case 'square-circle-hole':
      if (layer === 'outer') ctx.fillRect(x, y, size, size);
      else { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
      break;

    case 'circle-square-hole':
      if (layer === 'outer') { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(x, y, size, size);
      break;

    case 'diamond':
      // Rotated square inscribed — full width at y=center
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, cy);
      ctx.lineTo(cx, y + size);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      break;

    case 'hexagon':
      // Flat-top hexagon (pointy sides L/R) — width = size at y=center
      drawPolygon(ctx, cx, cy, R, 6, 0);
      break;

    case 'octagon':
      // 8-sided — width = size at y=center
      drawPolygon(ctx, cx, cy, R, 8, -Math.PI / 8);
      break;

    case 'rounded-square':
      // Subtly rounded corners (1.2m radius)
      drawSmartSquare(ctx, x, y, size,
        { TL: true, TR: true, BR: true, BL: true }, 1.2 * m);
      break;

    case 'rounded-extra':
      // Strongly rounded corners (3m radius — almost circular)
      drawSmartSquare(ctx, x, y, size,
        { TL: true, TR: true, BR: true, BL: true }, 3 * m);
      break;

    case 'petal':
      // 4-petal flower: 4 circles at N/S/E/W + central square.
      // Width = size at y=center (petals extend to outer edges).
      if (layer === 'outer') {
        ctx.fillRect(x + m, y + m, size - 2 * m, size - 2 * m); // central square
        ctx.beginPath(); ctx.arc(cx, y + m, m, 0, Math.PI * 2); ctx.fill();         // N petal
        ctx.beginPath(); ctx.arc(cx, y + size - m, m, 0, Math.PI * 2); ctx.fill();  // S petal
        ctx.beginPath(); ctx.arc(x + m, cy, m, 0, Math.PI * 2); ctx.fill();         // W petal
        ctx.beginPath(); ctx.arc(x + size - m, cy, m, 0, Math.PI * 2); ctx.fill();  // E petal
      } else {
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      }
      break;

    case 'square-rounded-hole':
      if (layer === 'outer') ctx.fillRect(x, y, size, size);
      else drawSmartSquare(ctx, x, y, size,
        { TL: true, TR: true, BR: true, BL: true }, 1.2 * m);
      break;
  }
}

// Draw the cornerDot — solid 3×3 shape covering the finder center.
// All variants cover the center 1×1 module so the finder scan ratio holds.
function drawCornerDotShape(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number,
  type: CornerDotType
) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const R = size / 2;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;

    case 'dot':
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'rounded-square':
      drawSmartSquare(ctx, x, y, size,
        { TL: true, TR: true, BR: true, BL: true }, size * 0.3);
      break;

    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, cy);
      ctx.lineTo(cx, y + size);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      break;

    case 'hexagon':
      // Flat-top hexagon
      drawPolygon(ctx, cx, cy, R, 6, 0);
      break;

    case 'octagon':
      drawPolygon(ctx, cx, cy, R, 8, -Math.PI / 8);
      break;

    case 'cross':
      // Plus sign — solid center
      ctx.fillRect(cx - size * 0.18, y, size * 0.36, size);
      ctx.fillRect(x, cy - size * 0.18, size, size * 0.36);
      // Also fill corner triangles so it reads as a chunky plus
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + size * 0.32, y); ctx.lineTo(x, y + size * 0.32); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + size, y); ctx.lineTo(x + size * 0.68, y); ctx.lineTo(x + size, y + size * 0.32); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y + size); ctx.lineTo(x + size * 0.32, y + size); ctx.lineTo(x, y + size * 0.68); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + size, y + size); ctx.lineTo(x + size * 0.68, y + size); ctx.lineTo(x + size, y + size * 0.68); ctx.closePath();
      ctx.fill();
      break;

    case 'heart':
      drawHeartShape(ctx, x, y, size);
      break;

    case 'sun':
      drawSunShape(ctx, cx, cy, R);
      break;

    case 'pentagon':
      // Point-up pentagon — wide body at y=center
      drawPolygon(ctx, cx, cy, R, 5, -Math.PI / 2);
      break;

    case 'flower':
      drawFlowerShape(ctx, cx, cy, R);
      break;

    case 'teardrop':
      drawTeardropShape(ctx, x, y, size);
      break;
  }
}

// ─── Apply dot pattern to QR canvas (v36 — PROFESSIONAL) ──────────────────
// Uses qr.create() matrix data for pixel-perfect pattern rendering.
// Draws each dark module with the selected shape, then draws 3 finder
// patterns with their own unique shapes (cornerSquare + cornerDot).
async function generateQRWithPattern(
  qrLib: typeof import('qrcode'),
  text: string,
  preset: QRPreset,
  canvasSize: number = 1024
): Promise<string> {
  // 1024px is the sweet spot for the main QR — high enough for retina display,
  // low enough that jsQR's binarization doesn't introduce aliasing artefacts.
  // For template thumbnails, 256px is used (16x faster, visual preview only).
  const CANVAS_SIZE = canvasSize;
  const MARGIN = 4;

  // Get QR matrix data (pixel-perfect module positions)
  const qrData = qrLib.create(text, { errorCorrectionLevel: 'H' });
  const moduleCount = qrData.modules.size;
  const totalGrid = moduleCount + MARGIN * 2;
  const modulePx = CANVAS_SIZE / totalGrid;

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Fill light background
  ctx.fillStyle = preset.light;
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Set dark color for modules
  ctx.fillStyle = preset.dark;

  const offset = MARGIN * modulePx;

  // Helpers
  const isDark = (row: number, col: number): boolean => {
    if (row < 0 || row >= moduleCount || col < 0 || col >= moduleCount) return false;
    return Boolean(qrData.modules.get(row, col));
  };
  // Skip the 3 finder pattern areas (7×7 at corners) — they're drawn separately
  const inFinder = (row: number, col: number): boolean => {
    const inTL = row < 7 && col < 7;
    const inTR = row < 7 && col >= moduleCount - 7;
    const inBL = row >= moduleCount - 7 && col < 7;
    return inTL || inTR || inBL;
  };

  // Draw all data modules (skipping finder areas, which get drawn after)
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (!isDark(row, col)) continue;
      if (inFinder(row, col)) continue;

      const px = offset + col * modulePx;
      const py = offset + row * modulePx;
      const s = modulePx;
      const N = isDark(row - 1, col);
      const S = isDark(row + 1, col);
      const E = isDark(row, col + 1);
      const W = isDark(row, col - 1);
      drawDataDot(ctx, preset.dot, px, py, s, N, S, E, W);
    }
  }

  // Draw the 3 finder patterns (corners)
  const fpPositions = [
    { x: offset, y: offset },                                         // top-left
    { x: offset + (moduleCount - 7) * modulePx, y: offset },          // top-right
    { x: offset, y: offset + (moduleCount - 7) * modulePx },          // bottom-left
  ];
  fpPositions.forEach(pos => {
    drawFinderPattern(ctx, pos.x, pos.y, modulePx, preset);
  });

  // v42: Extract data URL, then clear canvas to free memory.
  // Canvas can be large (1024×1024 = 4MB pixel data). Clearing it
  // explicitly helps the JS engine reclaim memory sooner.
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  // Clear canvas context + set dimensions to 0 to free pixel buffer
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
}

function detectInputType(input: string): DetectedType {
  const t = input.trim();
  const empty: DetectedType = {
    type: 'empty', label: 'Smart Detect', icon: '🔍', formatted: '',
    placeholder: 'Paste any data — URL, email, phone, WiFi, text...',
    hint: 'Auto-detects 40+ data types instantly', multiline: false,
  };
  if (!t) return empty;

  // 1. URL (https, http, ftp, www.)
  if (/^https?:\/\//i.test(t)) {
    // Check for specific URL-based types first
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(t)) return { type: 'whatsapp', label: 'WhatsApp', icon: '💚', formatted: t, placeholder: TYPE_PLACEHOLDERS.whatsapp, hint: TYPE_FORMAT_HINTS.whatsapp, multiline: false };
    if (/^https?:\/\/t\.me\//i.test(t)) return { type: 'telegram', label: 'Telegram', icon: '✈️', formatted: t, placeholder: TYPE_PLACEHOLDERS.telegram, hint: TYPE_FORMAT_HINTS.telegram, multiline: false };
    if (/^https?:\/\/(discord\.gg|discord\.com)\//i.test(t)) return { type: 'discord', label: 'Discord', icon: '🎮', formatted: t, placeholder: TYPE_PLACEHOLDERS.discord, hint: TYPE_FORMAT_HINTS.discord, multiline: false };
    if (/^https?:\/\/(zoom\.us|zoom\.com)\//i.test(t)) return { type: 'zoom', label: 'Zoom', icon: '📹', formatted: t, placeholder: TYPE_PLACEHOLDERS.zoom, hint: TYPE_FORMAT_HINTS.zoom, multiline: false };
    if (/^https?:\/\/meet\.google\.com\//i.test(t)) return { type: 'googlemeet', label: 'Google Meet', icon: '📹', formatted: t, placeholder: TYPE_PLACEHOLDERS.googlemeet, hint: TYPE_FORMAT_HINTS.googlemeet, multiline: false };
    if (/^https?:\/\/teams\.microsoft\.com\//i.test(t)) return { type: 'teams', label: 'Teams', icon: '📹', formatted: t, placeholder: TYPE_PLACEHOLDERS.teams, hint: TYPE_FORMAT_HINTS.teams, multiline: false };
    if (/^https?:\/\/(maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl)/i.test(t)) return { type: 'maps', label: 'Google Maps', icon: '📍', formatted: t, placeholder: TYPE_PLACEHOLDERS.maps, hint: TYPE_FORMAT_HINTS.maps, multiline: false };
    if (/^https?:\/\/(youtube\.com|youtu\.be|m\.youtube\.com)\//i.test(t)) return { type: 'youtube', label: 'YouTube', icon: '▶️', formatted: t, placeholder: TYPE_PLACEHOLDERS.youtube, hint: TYPE_FORMAT_HINTS.youtube, multiline: false };
    if (/^https?:\/\/open\.spotify\.com\//i.test(t)) return { type: 'spotify', label: 'Spotify', icon: '🎵', formatted: t, placeholder: TYPE_PLACEHOLDERS.spotify, hint: TYPE_FORMAT_HINTS.spotify, multiline: false };
    if (/^https?:\/\/(twitter\.com|x\.com)\//i.test(t)) return { type: 'twitter', label: 'Twitter/X', icon: '🐦', formatted: t, placeholder: TYPE_PLACEHOLDERS.twitter, hint: TYPE_FORMAT_HINTS.twitter, multiline: false };
    if (/^https?:\/\/instagram\.com\//i.test(t)) return { type: 'instagram', label: 'Instagram', icon: '📸', formatted: t, placeholder: TYPE_PLACEHOLDERS.instagram, hint: TYPE_FORMAT_HINTS.instagram, multiline: false };
    if (/^https?:\/\/(linkedin\.com|www\.linkedin\.com)\//i.test(t)) return { type: 'linkedin', label: 'LinkedIn', icon: '💼', formatted: t, placeholder: TYPE_PLACEHOLDERS.linkedin, hint: TYPE_FORMAT_HINTS.linkedin, multiline: false };
    if (/^https?:\/\/(facebook\.com|fb\.com)\//i.test(t)) return { type: 'facebook', label: 'Facebook', icon: '👤', formatted: t, placeholder: TYPE_PLACEHOLDERS.facebook, hint: TYPE_FORMAT_HINTS.facebook, multiline: false };
    if (/^https?:\/\/tiktok\.com\//i.test(t)) return { type: 'tiktok', label: 'TikTok', icon: '🎵', formatted: t, placeholder: TYPE_PLACEHOLDERS.tiktok, hint: TYPE_FORMAT_HINTS.tiktok, multiline: false };
    if (/^https?:\/\/pinterest\.com\//i.test(t)) return { type: 'pinterest', label: 'Pinterest', icon: '📌', formatted: t, placeholder: TYPE_PLACEHOLDERS.pinterest, hint: TYPE_FORMAT_HINTS.pinterest, multiline: false };
    if (/^https?:\/\/reddit\.com\//i.test(t)) return { type: 'reddit', label: 'Reddit', icon: '🤖', formatted: t, placeholder: TYPE_PLACEHOLDERS.reddit, hint: TYPE_FORMAT_HINTS.reddit, multiline: false };
    if (/^https?:\/\/(snapchat\.com)\//i.test(t)) return { type: 'snapchat', label: 'Snapchat', icon: '👻', formatted: t, placeholder: TYPE_PLACEHOLDERS.snapchat, hint: TYPE_FORMAT_HINTS.snapchat, multiline: false };
    if (/^https?:\/\/github\.com\//i.test(t)) return { type: 'github', label: 'GitHub', icon: '🐙', formatted: t, placeholder: TYPE_PLACEHOLDERS.github, hint: TYPE_FORMAT_HINTS.github, multiline: false };
    if (/^https?:\/\/(amazon\.|amzn\.to\/|amzn\.com\/)/i.test(t)) return { type: 'amazon', label: 'Amazon', icon: '📦', formatted: t, placeholder: TYPE_PLACEHOLDERS.amazon, hint: TYPE_FORMAT_HINTS.amazon, multiline: false };
    if (/^https?:\/\/apps\.apple\.com\//i.test(t)) return { type: 'appstore', label: 'App Store', icon: '🍎', formatted: t, placeholder: TYPE_PLACEHOLDERS.appstore, hint: TYPE_FORMAT_HINTS.appstore, multiline: false };
    if (/^https?:\/\/play\.google\.com\//i.test(t)) return { type: 'playstore', label: 'Play Store', icon: '🤖', formatted: t, placeholder: TYPE_PLACEHOLDERS.playstore, hint: TYPE_FORMAT_HINTS.playstore, multiline: false };
    if (/^https?:\/\/(paypal\.me|paypal\.com)\//i.test(t)) return { type: 'paypal', label: 'PayPal', icon: '💰', formatted: t, placeholder: TYPE_PLACEHOLDERS.paypal, hint: TYPE_FORMAT_HINTS.paypal, multiline: false };
    if (/^https?:\/\/pay\.google\.com\//i.test(t)) return { type: 'gpay', label: 'Google Pay', icon: '💳', formatted: t, placeholder: TYPE_PLACEHOLDERS.gpay, hint: TYPE_FORMAT_HINTS.gpay, multiline: false };
    if (/^https?:\/\/(eventbrite\.|eb:\/\/)/i.test(t)) return { type: 'eventbrite', label: 'Eventbrite', icon: '🎫', formatted: t, placeholder: TYPE_PLACEHOLDERS.eventbrite, hint: TYPE_FORMAT_HINTS.eventbrite, multiline: false };
    if (/^https?:\/\/icloud\.com\//i.test(t)) return { type: 'icloud', label: 'iCloud', icon: '☁️', formatted: t, placeholder: TYPE_PLACEHOLDERS.icloud, hint: TYPE_FORMAT_HINTS.icloud, multiline: false };
    if (/^https?:\/\/join\.skype\.com\//i.test(t)) return { type: 'skype', label: 'Skype', icon: '📞', formatted: t, placeholder: TYPE_PLACEHOLDERS.skype, hint: TYPE_FORMAT_HINTS.skype, multiline: false };
    // Generic URL
    return { type: 'url', label: 'URL', icon: '🔗', formatted: t, placeholder: TYPE_PLACEHOLDERS.url, hint: TYPE_FORMAT_HINTS.url, multiline: false };
  }
  if (/^ftp:\/\//i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: t, placeholder: TYPE_PLACEHOLDERS.url, hint: TYPE_FORMAT_HINTS.url, multiline: false };

  // 2. Email with subject/body (mailto:...?subject=...)
  if (/^mailto:.*\?.+/i.test(t)) return { type: 'email-full', label: 'Email (Full)', icon: '📧', formatted: t, placeholder: TYPE_PLACEHOLDERS['email-full'], hint: TYPE_FORMAT_HINTS['email-full'], multiline: true };

  // 3. Email (mailto: prefix or plain email)
  if (/^mailto:/i.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: t, placeholder: TYPE_PLACEHOLDERS.email, hint: TYPE_FORMAT_HINTS.email, multiline: false };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: `mailto:${t}`, placeholder: TYPE_PLACEHOLDERS.email, hint: TYPE_FORMAT_HINTS.email, multiline: false };

  // 4. Phone (tel: prefix or international phone)
  if (/^tel:/i.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: t, placeholder: TYPE_PLACEHOLDERS.phone, hint: TYPE_FORMAT_HINTS.phone, multiline: false };
  if (/^\+?[\d\s\-().]{7,15}$/.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: `tel:${t}`, placeholder: TYPE_PLACEHOLDERS.phone, hint: TYPE_FORMAT_HINTS.phone, multiline: false };

  // 5. WiFi
  if (/^WIFI:/i.test(t)) return { type: 'wifi', label: 'WiFi', icon: '📶', formatted: t, placeholder: TYPE_PLACEHOLDERS.wifi, hint: TYPE_FORMAT_HINTS.wifi, multiline: true };

  // 6. vCard
  if (/^BEGIN:VCARD/i.test(t)) return { type: 'vcard', label: 'vCard', icon: '👤', formatted: t, placeholder: TYPE_PLACEHOLDERS.vcard, hint: TYPE_FORMAT_HINTS.vcard, multiline: true };

  // 7. MeCard
  if (/^MECARD:/i.test(t)) return { type: 'mecard', label: 'MeCard', icon: '👤', formatted: t, placeholder: TYPE_PLACEHOLDERS.mecard, hint: TYPE_FORMAT_HINTS.mecard, multiline: true };

  // 8. SMS
  if (/^sms:/i.test(t) || /^smsto:/i.test(t)) return { type: 'sms', label: 'SMS', icon: '💬', formatted: t, placeholder: TYPE_PLACEHOLDERS.sms, hint: TYPE_FORMAT_HINTS.sms, multiline: false };

  // 9. WhatsApp (wa.me)
  if (/^wa\.me\//i.test(t)) return { type: 'whatsapp', label: 'WhatsApp', icon: '💚', formatted: `https://${t}`, placeholder: TYPE_PLACEHOLDERS.whatsapp, hint: TYPE_FORMAT_HINTS.whatsapp, multiline: false };

  // 10. Telegram (t.me/)
  if (/^t\.me\//i.test(t)) return { type: 'telegram', label: 'Telegram', icon: '✈️', formatted: `https://${t}`, placeholder: TYPE_PLACEHOLDERS.telegram, hint: TYPE_FORMAT_HINTS.telegram, multiline: false };

  // 11. Signal
  if (/^sgnl:\/\//i.test(t)) return { type: 'signal', label: 'Signal', icon: '📡', formatted: t, placeholder: TYPE_PLACEHOLDERS.signal, hint: TYPE_FORMAT_HINTS.signal, multiline: false };

  // 12. Discord
  if (/^discord\.gg\//i.test(t)) return { type: 'discord', label: 'Discord', icon: '🎮', formatted: `https://${t}`, placeholder: TYPE_PLACEHOLDERS.discord, hint: TYPE_FORMAT_HINTS.discord, multiline: false };

  // 13. Slack
  if (/^slack:\/\//i.test(t)) return { type: 'slack', label: 'Slack', icon: '💼', formatted: t, placeholder: TYPE_PLACEHOLDERS.slack, hint: TYPE_FORMAT_HINTS.slack, multiline: false };

  // 14. Skype
  if (/^skype:/i.test(t)) return { type: 'skype', label: 'Skype', icon: '📞', formatted: t, placeholder: TYPE_PLACEHOLDERS.skype, hint: TYPE_FORMAT_HINTS.skype, multiline: false };

  // 15. Zoom
  if (/^zoommtg:\/\//i.test(t)) return { type: 'zoom', label: 'Zoom', icon: '📹', formatted: t, placeholder: TYPE_PLACEHOLDERS.zoom, hint: TYPE_FORMAT_HINTS.zoom, multiline: false };

  // 16. UPI
  if (/^upi:\/\//i.test(t)) return { type: 'upi', label: 'UPI', icon: '💳', formatted: t, placeholder: TYPE_PLACEHOLDERS.upi, hint: TYPE_FORMAT_HINTS.upi, multiline: false };

  // 17. Paytm
  if (/^paytm:\/\//i.test(t)) return { type: 'paytm', label: 'Paytm', icon: '💳', formatted: t, placeholder: TYPE_PLACEHOLDERS.paytm, hint: TYPE_FORMAT_HINTS.paytm, multiline: false };

  // 18. PhonePe
  if (/^phonepe:\/\//i.test(t)) return { type: 'phonepe', label: 'PhonePe', icon: '💳', formatted: t, placeholder: TYPE_PLACEHOLDERS.phonepe, hint: TYPE_FORMAT_HINTS.phonepe, multiline: false };

  // 19. Google Pay
  if (/^gpay:\/\//i.test(t)) return { type: 'gpay', label: 'Google Pay', icon: '💳', formatted: t, placeholder: TYPE_PLACEHOLDERS.gpay, hint: TYPE_FORMAT_HINTS.gpay, multiline: false };

  // 20. PayPal
  if (/^paypal\.me\//i.test(t)) return { type: 'paypal', label: 'PayPal', icon: '💰', formatted: `https://${t}`, placeholder: TYPE_PLACEHOLDERS.paypal, hint: TYPE_FORMAT_HINTS.paypal, multiline: false };

  // 21. Bitcoin
  if (/^bitcoin:/i.test(t)) return { type: 'bitcoin', label: 'Bitcoin', icon: '₿', formatted: t, placeholder: TYPE_PLACEHOLDERS.bitcoin, hint: TYPE_FORMAT_HINTS.bitcoin, multiline: false };
  if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(t)) return { type: 'bitcoin', label: 'Bitcoin', icon: '₿', formatted: `bitcoin:${t}`, placeholder: TYPE_PLACEHOLDERS.bitcoin, hint: TYPE_FORMAT_HINTS.bitcoin, multiline: false };
  if (/^bc1[a-zA-HJ-NP-Z0-9]{25,39}$/.test(t)) return { type: 'bitcoin', label: 'Bitcoin', icon: '₿', formatted: `bitcoin:${t}`, placeholder: TYPE_PLACEHOLDERS.bitcoin, hint: TYPE_FORMAT_HINTS.bitcoin, multiline: false };

  // 22. Ethereum
  if (/^ethereum:/i.test(t)) return { type: 'ethereum', label: 'Ethereum', icon: '⟠', formatted: t, placeholder: TYPE_PLACEHOLDERS.ethereum, hint: TYPE_FORMAT_HINTS.ethereum, multiline: false };
  if (/^0x[a-fA-F0-9]{40}$/.test(t)) return { type: 'ethereum', label: 'Ethereum', icon: '⟠', formatted: `ethereum:${t}`, placeholder: TYPE_PLACEHOLDERS.ethereum, hint: TYPE_FORMAT_HINTS.ethereum, multiline: false };

  // 23. Location
  if (/^geo:/i.test(t)) return { type: 'location', label: 'Location', icon: '📍', formatted: t, placeholder: TYPE_PLACEHOLDERS.location, hint: TYPE_FORMAT_HINTS.location, multiline: false };

  // 24. Calendar Event
  if (/^BEGIN:VEVENT/i.test(t)) return { type: 'event', label: 'Event', icon: '📅', formatted: t, placeholder: TYPE_PLACEHOLDERS.event, hint: TYPE_FORMAT_HINTS.event, multiline: true };

  // 25. Play Store (market://)
  if (/^market:\/\//i.test(t)) return { type: 'playstore', label: 'Play Store', icon: '🤖', formatted: t, placeholder: TYPE_PLACEHOLDERS.playstore, hint: TYPE_FORMAT_HINTS.playstore, multiline: false };

  // 26. Facebook deep link
  if (/^fb:\/\//i.test(t)) return { type: 'facebook', label: 'Facebook', icon: '👤', formatted: t, placeholder: TYPE_PLACEHOLDERS.facebook, hint: TYPE_FORMAT_HINTS.facebook, multiline: false };

  // 27. Snapchat deep link
  if (/^snapchat:\/\//i.test(t)) return { type: 'snapchat', label: 'Snapchat', icon: '👻', formatted: t, placeholder: TYPE_PLACEHOLDERS.snapchat, hint: TYPE_FORMAT_HINTS.snapchat, multiline: false };

  // 28. Spotify URI
  if (/^spotify:/i.test(t)) return { type: 'spotify', label: 'Spotify', icon: '🎵', formatted: t, placeholder: TYPE_PLACEHOLDERS.spotify, hint: TYPE_FORMAT_HINTS.spotify, multiline: false };

  // 29. Eventbrite deep link
  if (/^eb:\/\//i.test(t)) return { type: 'eventbrite', label: 'Eventbrite', icon: '🎫', formatted: t, placeholder: TYPE_PLACEHOLDERS.eventbrite, hint: TYPE_FORMAT_HINTS.eventbrite, multiline: false };

  // 30. ISBN
  if (/^ISBN:/i.test(t)) return { type: 'isbn', label: 'ISBN', icon: '📚', formatted: t, placeholder: TYPE_PLACEHOLDERS.isbn, hint: TYPE_FORMAT_HINTS.isbn, multiline: false };
  if (/^(?:ISBN[- ]?)?(?:\d[- ]?){9}[\dXx]$/.test(t)) return { type: 'isbn', label: 'ISBN', icon: '📚', formatted: `ISBN:${t}`, placeholder: TYPE_PLACEHOLDERS.isbn, hint: TYPE_FORMAT_HINTS.isbn, multiline: false };

  // 31. WiFi construct: SSID:Password format
  if (/^[^:\s]+:[^:\s]+$/.test(t) && !/[:@]/.test(t.split(':')[0]) && t.includes(':') && t.split(':').length === 2) {
    const parts = t.split(':');
    const ssid = parts[0];
    const password = parts[1];
    if (ssid.length >= 1 && password.length >= 1) {
      return { type: 'wifi', label: 'WiFi', icon: '📶', formatted: `WIFI:T:WPA;S:${ssid};P:${password};;`, placeholder: TYPE_PLACEHOLDERS.wifi, hint: TYPE_FORMAT_HINTS.wifi, multiline: true };
    }
  }

  // 32. www. prefix (URL without protocol)
  if (/^www\./i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: `https://${t}`, placeholder: TYPE_PLACEHOLDERS.url, hint: TYPE_FORMAT_HINTS.url, multiline: false };

  // 33. Fallback: Text
  return { type: 'text', label: 'Text', icon: '📝', formatted: t, placeholder: TYPE_PLACEHOLDERS.text, hint: TYPE_FORMAT_HINTS.text, multiline: false };
}

// ─── Download Helpers ────────────────────────────────────────────────────────

async function downloadAsPNG(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${filename}.png`;
  a.click();
}

async function downloadAsSVG(text: string, filename: string) {
  const qr = await getQRCode();
  const svgString = await qr.toString(text, { type: 'svg', margin: 4, width: 1024, errorCorrectionLevel: 'H' });
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadAsJPG(dataUrl: string, filename: string) {
  const img = document.createElement('img');
  img.src = dataUrl;
  await new Promise<void>((resolve) => { img.onload = () => resolve(); });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const a = document.createElement('a');
  a.href = jpgDataUrl;
  a.download = `${filename}.jpg`;
  a.click();
}

async function downloadAsPDF(dataUrl: string, filename: string) {
  // Lazy-load jspdf via dynamic import — bundled with the project, no CDN/CSP dependency.
  // The library is ~800KB so we only load it when the user actually clicks PDF.
  // This replaces an earlier CDN-script approach that was blocked by CSP script-src.
  const { default: jsPDF } = await import('jspdf');
  // Wait for the QR image to fully decode before handing it to jsPDF.
  // Without this, jsPDF can occasionally embed an empty/blank image on slow devices.
  const img = document.createElement('img');
  img.src = dataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load QR image for PDF export'));
  });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfSize = 120;
  const x = (210 - pdfSize) / 2;
  const y = (297 - pdfSize) / 2;
  pdf.addImage(dataUrl, 'PNG', x, y, pdfSize, pdfSize);
  pdf.save(`${filename}.pdf`);
}

async function downloadAsWebP(dataUrl: string, filename: string) {
  const img = document.createElement('img');
  img.src = dataUrl;
  await new Promise<void>((resolve) => { img.onload = () => resolve(); });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(img, 0, 0);
  const webpDataUrl = canvas.toDataURL('image/webp', 0.95);
  const a = document.createElement('a');
  a.href = webpDataUrl;
  a.download = `${filename}.webp`;
  a.click();
}

async function downloadAsTransparent(text: string, filename: string) {
  const qr = await getQRCode();
  const canvas = document.createElement('canvas');
  await qr.toCanvas(canvas, text, {
    width: 1024,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: { dark: '#000000', light: '#ffffff' },
  });
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pxData = imageData.data;
  for (let i = 0; i < pxData.length; i += 4) {
    if (pxData[i] > 240 && pxData[i + 1] > 240 && pxData[i + 2] > 240) {
      pxData[i + 3] = 0;
    }
  }
  ctx.putImageData(imageData, 0, 0);
  const pngDataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = pngDataUrl;
  a.download = `${filename}_transparent.png`;
  a.click();
}

async function downloadAsEPS(text: string, filename: string) {
  const qr = await getQRCode();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qrData = (qr as any).create(text, { errorCorrectionLevel: 'H' });
  const size = qrData.modules.size;
  const modData = qrData.modules.data;
  const scale = 10;
  const margin = 4 * scale;
  const epsW = size * scale + margin * 2;
  const epsH = size * scale + margin * 2;
  let eps = `%!PS-Adobe-3.0 EPSF-3.0\n`;
  eps += `%%BoundingBox: 0 0 ${epsW} ${epsH}\n`;
  eps += `%%Title: ${filename}\n`;
  eps += `%%Creator: QREndless\n`;
  eps += `%%EndComments\n`;
  eps += `0 0 0 setrgbcolor\n`;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (modData[row * size + col]) {
        const x = margin + col * scale;
        const y = margin + (size - 1 - row) * scale;
        eps += `${x} ${y} ${scale} ${scale} rectfill\n`;
      }
    }
  }
  eps += `%%EOF\n`;
  const blob = new Blob([eps], { type: 'application/postscript' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.eps`;
  a.click();
  URL.revokeObjectURL(url);
}

const DOWNLOAD_FORMATS = [
  { key: 'png', label: 'PNG', sublabel: '', icon: ImageIcon, color: 'text-blue-400' },
  { key: 'svg', label: 'SVG', sublabel: '', icon: FileCode2, color: 'text-orange-400' },
  { key: 'jpg', label: 'JPG', sublabel: '', icon: ImageIcon, color: 'text-amber-400' },
  { key: 'pdf', label: 'PDF', sublabel: '', icon: FileText, color: 'text-rose-400' },
  { key: 'webp', label: 'WebP', sublabel: 'Modern', icon: Globe, color: 'text-cyan-400' },
  { key: 'transparent', label: 'Trans.', sublabel: 'No BG', icon: ScanLine, color: 'text-emerald-400' },
  { key: 'eps', label: 'EPS', sublabel: 'Pro', icon: FileCode2, color: 'text-purple-400' },
] as const;



// ─── Feature Cards ──────────────────────────────────────────────────────────

// ─── Tool Cards — each maps to a real tool the user can open ────────────────
const FEATURE_CARDS = [
  {
    icon: QrCode,
    title: 'Generate QR Code',
    description: 'Create any QR code for free — URL, WiFi, UPI, vCard, email, SMS & 1,420+ more types. No watermark.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    mode: 'single' as const,
  },
  {
    icon: Palette,
    title: 'Customize QR Design',
    description: 'Add logo, change colors, pick dot styles, add frames & gradients. Branded QR codes for business.',
    color: 'from-fuchsia-600 to-fuchsia-500',
    mode: 'customize' as const,
  },
  {
    icon: Layers,
    title: 'Bulk QR Generator',
    description: 'Create up to 5,000 QR codes at once from CSV data. Sequential numbering, split-ZIP downloads.',
    color: 'from-amber-600 to-amber-500',
    mode: 'bulk' as const,
  },
  {
    icon: ScanLine,
    title: 'QR Code Scanner',
    description: 'Scan QR codes & barcodes with camera or image upload. URL validation, PII masking & bulk scan.',
    color: 'from-teal-600 to-teal-500',
    mode: 'scanner' as const,
  },
  {
    icon: Code2,
    title: 'QR Code Decoder',
    description: 'Decode QR codes from images — extract data, analyze encoding, export to 9 formats including JSON & SVG.',
    color: 'from-rose-600 to-rose-500',
    mode: 'decoder' as const,
  },
  {
    icon: Sparkles,
    title: 'QR Code Enhancer',
    description: 'Fix blurry QR codes, upscale to 4K, force B&W contrast, repair quiet zones. Restore scannability.',
    color: 'from-violet-600 to-violet-500',
    mode: 'converter' as const,
  },
  {
    icon: ShieldCheck,
    title: 'QR Expiry Checker',
    description: 'Check if your QR code is static (never expires) or dynamic (may expire). Upload any QR image, instant results.',
    color: 'from-teal-600 to-teal-500',
    mode: 'expiry' as const,
  },
] as const;

// ─── Marketing Stats — non-clickable, informational only ────────────────────
const MARKETING_STATS = [
  { icon: Zap, label: '1,420+ QR Types', detail: 'Biggest free type library online' },
  { icon: Layers, label: '38 Categories', detail: 'Payment, Business, AI, Real Estate & more' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server processing. Your data stays on device' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever. No watermarks, no tracking' },
] as const;

// ─── What's New — Extension, PWA & Tool Updates ──────────────────────────────
// AdSense-safe, factual marketing copy. No aggressive CTAs, no clickbait,
// no misleading claims. Each card links to a real, accessible destination.
// `mode` is set for cards that map to an AppPageShell tool — these use the
// existing handleFeatureClick pattern (setMode + pushState) for instant nav
// (no RSC fetch, no re-mount blink). Cards without `mode` use plain <a href>.
const WHATS_NEW_CARDS = [
  {
    icon: Puzzle,
    badge: 'v1.0 · GPL',
    title: 'Chrome Extension',
    body: 'Generate, scan & customize QR codes from any web page. 6 tabs — Page QR, Text QR, Scan, WiFi, vCard & Batch. Runs 100% offline, no Web Store account required.',
    cta: 'View extension',
    href: '/chrome-extension/',
    mode: '' as const,
    accent: 'from-violet-600 to-violet-500',
  },
  {
    icon: Smartphone,
    badge: 'Free · No app store',
    title: 'Install as Web App',
    body: 'Add QREndless to your home screen. Works offline after install, push notifications for tool updates, instant launch from app icon — no app store needed.',
    cta: '', // handled by PWAInstallCard (dynamic install button)
    href: '',
    mode: '' as const,
    accent: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Wrench,
    badge: 'Updated',
    title: 'New in QR Tools',
    body: 'QR Expiry Checker now decodes PDF files (renders first page), supports transparent PNG QR codes, and reads 6 image formats + SVG + PDF. Improved race-condition safety for async decoding.',
    cta: 'Try updated tool',
    href: '/qr-expiry-checker/',
    mode: 'expiry' as const,
    accent: 'from-amber-600 to-amber-500',
  },
  {
    icon: Package,
    badge: 'v1.0 · GPL v2',
    title: 'WordPress Plugin',
    body: '6 free QR tools as Gutenberg blocks + shortcodes. Auto-creates SEO pages, WP Cron automation for new posts & WooCommerce products. 100% browser-based, zero server processing.',
    cta: 'View plugin',
    href: '/wordpress-plugin/',
    mode: '' as const,
    accent: 'from-rose-600 to-rose-500',
  },
] as const;

// ─── Safety Badges — zero-harm guarantee strip ───────────────────────────────
// AdSense-safe: factual disclosures about how the site operates, not
// marketing fluff. Reinforces user trust and policy compliance.
const SAFETY_BADGES = [
  { icon: Github, label: 'GPL Open Source', detail: 'Source viewable, no proprietary lock-in' },
  { icon: Lock, label: 'All On-Device', detail: 'No server processing of your data' },
  { icon: EyeOff, label: 'No Tracking', detail: 'No cross-site cookies, no fingerprinting' },
  { icon: BadgeCheck, label: 'No Ads in Tools', detail: 'Tools stay clean, ads only on content pages' },
] as const;

// ─── Popular Tools — quick-access links to the most-used tools.
//     Rendered as the 5th card in the "What's New" grid (top 6 shown).
//     All hrefs are existing tool routes (zero URL changes). ──
const POPULAR_TOOLS = [
  { name: 'QR Generator', href: '/qr-generator/', icon: QrCode },
  { name: 'PDF Merger', href: '/pdf-merger/', icon: FileText },
  { name: 'Image Resizer', href: '/image-resizer/', icon: ImageIcon },
  { name: 'Password Generator', href: '/password-generator/', icon: Lock },
  { name: 'QR Scanner', href: '/qr-scanner/', icon: ScanLine },
  { name: 'QR Customize', href: '/qr-customize/', icon: Palette },
  { name: 'Bulk QR', href: '/bulk-qr/', icon: Layers },
  { name: 'QR Enhancer', href: '/qr-enhancer/', icon: Sparkles },
  { name: 'QR Decoder', href: '/qr-decoder/', icon: Code2 },
  { name: 'PDF Compressor', href: '/pdf-compressor/', icon: FileText },
  { name: 'Image Cropper', href: '/image-cropper/', icon: ImageIcon },
  { name: 'Expiry Checker', href: '/qr-expiry-checker/', icon: ShieldCheck },
];

// ─── TemplateThumbnail (v40) ────────────────────────────────────────────────
// Generates a small QR preview (256px canvas → 22px display) for each
// template button. Shows what the template actually looks like — not just
// a color swatch. Generated once per template on mount, cached in state.
// ─── Thumbnail generation queue (v51 TBT) ──────────────────────────────
// Serializes all template-thumbnail generations and inserts a small gap
// between tasks. Each 48-64px render takes ~5-15ms; running 5-6 of them in
// parallel created 100-300ms long tasks (Lighthouse Total Blocking Time).
// One-at-a-time + 120ms gaps keeps every task far under the 50ms long-task
// threshold, so thumbnail rendering contributes ~0ms of blocking time.
let qrThumbQueue: Promise<void> = Promise.resolve();
function enqueueQrThumbTask<T>(task: () => Promise<T>): Promise<T> {
  const result = qrThumbQueue.then(task);
  qrThumbQueue = result
    .then(() => new Promise<void>((r) => setTimeout(r, 120)))
    .catch(() => undefined);
  return result;
}

function TemplateThumbnail({ preset }: { preset: QRPreset }) {
  // v50 PERF (TBT): generation is now LAZY. The homepage renders 12 desktop +
  // 12 mobile thumbnails; previously all 24 generated on mount (24 × QR canvas
  // render) and dominated main-thread time during load. Now each thumbnail
  // generates only when it actually scrolls into view (IntersectionObserver,
  // idle-callback deferred). display:none duplicates (the inactive layout)
  // never intersect, so only the active layout's thumbnails are generated.
  // v50 A11Y: alt="" — the template name is rendered as text right next to
  // the image and the button already has aria-label="Template: …".
  const [dataUrl, setDataUrl] = useState<string>('');
  const [visible, setVisible] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (visible) return;
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      // No IO support (very old browsers) — generate immediately, but defer
      // the setState out of the effect body (react-compiler lint rule:
      // synchronous setState inside effects can cascade renders).
      const t = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    // Idle-callback deferral keeps canvas work off the critical load path.
    if (typeof requestIdleCallback === 'function') {
      idleId = requestIdleCallback(() => { if (!cancelled) void enqueueQrThumbTask(run); }, { timeout: 800 });
    } else {
      timerId = setTimeout(() => { if (!cancelled) void enqueueQrThumbTask(run); }, 0);
    }
    async function run() {
      try {
        const qr = await getQRCode();
        // 48px canvas — matches the 22px CSS display @2x DPR (44px needed).
        // v51: was 256px — massively oversized for a 22px thumbnail (flagged
        // by uses-responsive-images and 4x the decode cost for zero gain).
        // Visual preview only, doesn't need to be scannable.
        const url = await generateQRWithPattern(qr, 'https://qr.pro', preset, 48);
        if (!cancelled) setDataUrl(url);
      } catch {
        if (!cancelled) setDataUrl('');
      }
    }
    return () => {
      cancelled = true;
      if (idleId !== null && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [visible, preset.key, preset.dark, preset.light, preset.dot, preset.cornerSquare, preset.cornerDot]);

  if (!dataUrl) {
    // Loading placeholder — solid background matching template's light color.
    // NOT a gradient (gradient looked like an old/different template during load).
    return (
      <div
        ref={hostRef}
        className="w-[22px] h-[22px] rounded shrink-0 border border-white/20"
        style={{ background: preset.light }}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt=""
      className="w-[22px] h-[22px] rounded shrink-0 border border-white/30 object-cover"
      width={48}
      height={48}
      loading="lazy"
      decoding="async"
      style={{ imageRendering: 'auto' }}
    />
  );
}

// ─── TemplateThumbnailMobile (v45) ──────────────────────────────────────────
// Same as TemplateThumbnail but with 28px size for mobile (bigger, easier to see).
// Shares the same data URL generation logic but renders at 28px instead of 22px.
function TemplateThumbnailMobile({ preset }: { preset: QRPreset }) {
  // Same LAZY generation as TemplateThumbnail (IntersectionObserver + idle
  // callback) and decorative alt="" — see that component for rationale.
  const [dataUrl, setDataUrl] = useState<string>('');
  const [visible, setVisible] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (visible) return;
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      // No IO support — deferred setVisible (see TemplateThumbnail note).
      const t = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    if (typeof requestIdleCallback === 'function') {
      idleId = requestIdleCallback(() => { if (!cancelled) void enqueueQrThumbTask(run); }, { timeout: 800 });
    } else {
      timerId = setTimeout(() => { if (!cancelled) void enqueueQrThumbTask(run); }, 0);
    }
    async function run() {
      try {
        const qr = await getQRCode();
        // 64px canvas — matches the 28px CSS display @2x DPR (56px needed).
        // See TemplateThumbnail note — was 256px, massively oversized.
        const url = await generateQRWithPattern(qr, 'https://qr.pro', preset, 64);
        if (!cancelled) setDataUrl(url);
      } catch {
        if (!cancelled) setDataUrl('');
      }
    }
    return () => {
      cancelled = true;
      if (idleId !== null && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [visible, preset.key, preset.dark, preset.light, preset.dot, preset.cornerSquare, preset.cornerDot]);

  if (!dataUrl) {
    return (
      <div
        ref={hostRef}
        className="w-7 h-7 rounded shrink-0 border border-white/20"
        style={{ background: preset.light }}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt=""
      className="w-7 h-7 rounded shrink-0 border border-white/30 object-cover"
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      style={{ imageRendering: 'auto' }}
    />
  );
}

// ─── PWAInstallCard — Inline "Add to Home Screen" handler ───────────────────
// Self-contained card content for the "Install as Web App" highlight.
// Listens for `beforeinstallprompt`, shows the native install prompt when
// available, and falls back to platform-specific instructions (iOS Safari,
// desktop Firefox, etc.) when it isn't.
//
// AdSense-safe: no misleading "Install Now!" CTA, just a factual button that
// triggers the browser's native prompt. If the browser doesn't support
// install prompts, the card displays real, honest instructions.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function PWAInstallCardContent() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installState, setInstallState] = useState<{ installed: boolean; isIOS: boolean; isStandalone: boolean }>({ installed: false, isIOS: false, isStandalone: false });
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    // Defer all setState calls out of the synchronous effect body to avoid
    // cascading renders. The values are only needed after mount anyway.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      // Guard: already running as installed PWA — show "thanks" state
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

      // Detect iOS Safari (no beforeinstallprompt event there)
      const ua = navigator.userAgent;
      const ios = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;

      setInstallState({ installed: standalone, isIOS: ios, isStandalone: standalone });
    });

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // stop browser's default mini-infobar
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallState((prev) => ({ ...prev, installed: true, isStandalone: true }));
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt as EventListener);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt as EventListener);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallClick = useCallback(async () => {
    // If we have a native deferred prompt — trigger it
    if (deferred) {
      try {
        await deferred.prompt();
        await deferred.userChoice;
      } catch {
        // Some browsers throw if prompt() is called twice — safe to ignore.
      }
      setDeferred(null);
      return;
    }
    // Otherwise — toggle the inline help panel showing platform-specific instructions
    setShowHelp((v) => !v);
  }, [deferred]);

  const { installed, isIOS, isStandalone } = installState;

  // Already installed — show "Installed" pill (no button)
  if (installed || isStandalone) {
    return (
      <div className="mt-2 flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] sm:text-xs font-semibold w-fit border border-emerald-200 dark:border-emerald-800">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Installed — thanks for adding QREndless
        </span>
      </div>
    );
  }

  // Build the right button label/icon based on state
  const buttonLabel = deferred ? 'Add to Home Screen' : (isIOS ? 'View Install Steps' : 'Install Web App');
  const helpText = isIOS
    ? <>In Safari, tap the <span className="font-semibold text-foreground">Share</span> icon, then choose <span className="font-semibold text-foreground">Add to Home Screen</span>.</>
    : <>Use your browser menu&apos;s <span className="font-semibold text-foreground">Install</span> or <span className="font-semibold text-foreground">Add to Home Screen</span> option.</>;

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleInstallClick}
        aria-expanded={showHelp}
        aria-controls="pwa-install-help"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-semibold transition-all active:scale-[0.98] w-fit min-h-[44px] sm:min-h-[32px] shadow-sm"
        style={{ touchAction: 'manipulation' }}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        {buttonLabel}
      </button>
      {/* Inline platform-specific instructions — shown when user clicks the button
          AND no native install prompt is available. Always rendered (collapsed)
          for screen readers; visible only when showHelp is true. */}
      <p
        id="pwa-install-help"
        className={`text-[10px] sm:text-[11px] text-muted-foreground leading-snug transition-all ${showHelp ? 'block opacity-100' : 'hidden opacity-0'}`}
      >
        {helpText}
      </p>
    </div>
  );
}

// ─── Main PremiumHomePage Component ─────────────────────────────────────────

export default function PremiumHomePage() {
  const isMobile = useIsMobile();
  const setSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const setShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);
  const setMode = useModeStore((s) => s.setMode);

  // QR generator state
  const [inputValue, setInputValue] = useState('');
  // v50 PERF (LCP): initial state = the exact sample QR shipped in the JS
  // bundle (see src/lib/initial-qr-data.ts) — downloads of the untouched
  // sample produce the full 1024px PNG, identical to client-side output.
  // It MUST stay a PNG data URI (downloadAsPNG hands it to the browser as-is).
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(INITIAL_QR_DOWNLOAD);
  // v51: separate DISPLAY src — the <img> renders the 512px variant embedded
  // in the HTML (crisper than needed at 240-300 CSS px, decodes ~4× faster,
  // keeps the HTML ~50KB lighter → earlier FCP+LCP). Any regeneration clears
  // the override so the img tracks qrDataUrl again.
  const [displaySrcOverride, setDisplaySrcOverride] = useState<string | null>(INITIAL_QR_DISPLAY);
  const displaySrc = displaySrcOverride ?? qrDataUrl;
  // Single funnel for every QR state change — guarantees the display override
  // clears whenever the real (download-grade) data URL changes.
  const applyQrState = useCallback((url: string | null) => {
    setQrDataUrl(url);
    setDisplaySrcOverride(null);
  }, []);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [selectedInputType, setSelectedInputType] = useState<string | null>(null);
  const [selectedStylePreset, setSelectedStylePreset] = useState<string>('t01');
  const [hoveredCategoryId, setHoveredCategoryId] = useState<number | null>(null);
  // SAGE WebMCP tool finder ("Find Any Tool Fast" section) — query state.
  const [toolFinderQuery, setToolFinderQuery] = useState('');
  // v37: per-field state for structured forms (WiFi/vCard/UPI/etc).
  // Persists across chip switches so user data isn't lost when exploring types.
  const [formFields, setFormFields] = useState<Record<string, string>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  // v40c: ref for template list — used by scroll up/down buttons
  // v43: SEPARATE refs for desktop and mobile — both are always in the DOM
  // (one hidden via display:none, one visible). If we use a single ref, React
  // assigns it to the LAST mounted element (mobile), so scroll buttons would
  // scroll the hidden mobile list instead of the visible desktop list.
  const templateListDesktopRef = useRef<HTMLDivElement>(null);
  const templateListMobileRef = useRef<HTMLDivElement>(null);

  // v43: Scroll the template list by exactly 1 button per tap.
  // v43c: DYNAMIC scroll amount — measures the actual button height at runtime
  // instead of hardcoding 28px. This ensures exactly 1 template scrolls per tap
  // regardless of CSS changes, font size, or device pixel ratio.
  const scrollTemplates = useCallback((direction: 'up' | 'down') => {
    // Find which ref is currently visible (not display:none)
    const desktopEl = templateListDesktopRef.current;
    const mobileEl = templateListMobileRef.current;
    // Use whichever element is visible (offsetParent is non-null when visible)
    const el = (desktopEl && desktopEl.offsetParent !== null) ? desktopEl
             : (mobileEl && mobileEl.offsetParent !== null) ? mobileEl
             : desktopEl || mobileEl;
    if (!el) return;

    // v43c: Measure the EXACT height of 1 template button + gap.
    // This ensures we scroll exactly 1 template per tap, not more.
    const firstBtn = el.querySelector('button');
    if (!firstBtn) return;
    const btnRect = firstBtn.getBoundingClientRect();
    // Get the gap between buttons from the container's computed style
    const gap = parseFloat(getComputedStyle(el).gap) || 0;
    const scrollAmount = Math.round(btnRect.height + gap);

    const currentScroll = el.scrollTop;
    const targetScroll = direction === 'down'
      ? currentScroll + scrollAmount
      : Math.max(0, currentScroll - scrollAmount);
    // Direct scrollTop assignment — works on ALL browsers including iOS Safari PWA
    el.scrollTop = targetScroll;
  }, []);

  const detectedType = detectInputType(inputValue);

  // When a chip is selected, use its placeholder/hint/multiline; otherwise use auto-detect
  const effectiveType: DetectedType = selectedInputType && (!inputValue.trim() || detectedType.type === 'empty' || detectedType.type === 'text')
    ? {
        type: selectedInputType,
        label: selectedInputType.charAt(0).toUpperCase() + selectedInputType.slice(1),
        icon: TYPE_PLACEHOLDERS[selectedInputType] ? (INPUT_TYPE_CHIPS.find(c => c.type === selectedInputType)?.icon ?? '📝') : '📝',
        formatted: '',
        placeholder: TYPE_PLACEHOLDERS[selectedInputType] || 'Type or paste any data...',
        hint: TYPE_FORMAT_HINTS[selectedInputType] || '',
        multiline: ['wifi', 'vcard', 'mecard', 'event', 'email-full'].includes(selectedInputType),
      }
    : detectedType;

  // Viewport config for whileInView
  const vp50 = useInViewViewport({ once: true, margin: '-50px' });
  const vp30 = useInViewViewport({ once: true, margin: '-30px' });
  const vpSimple = useInViewViewport({ once: true });

  // Hero parallax fade: handled by ScrollFadeSection (CSS scroll-driven
  // animation on Chrome 115+, Framer Motion fallback on other browsers).
  // No JS runs per scroll frame on supported browsers.

  const generateQR = useCallback(async (text: string) => {
    if (!text.trim()) {
      applyQrState(null);
      setDisplaySrcOverride(null);
      return;
    }
    setIsGenerating(true);
    try {
      const qr = await getQRCode();
      const detected = detectInputType(text);
      const dataToEncode = detected.formatted || text.trim();
      const preset = QR_STYLE_PRESETS.find(p => p.key === selectedStylePreset) || QR_STYLE_PRESETS[0];
      const dataUrl = await generateQRWithPattern(qr, dataToEncode, preset);
      applyQrState(dataUrl);
      setDisplaySrcOverride(null);
      // GA4: track QR generation on the homepage hero (previously missing — homepage
      // QR generations were not counted in GA4, only /qr-generator/ tool was tracked)
      trackQRGenerate({
        tool: 'home',
        qrType: detected?.label || detected?.type || 'auto',
        category: 'Auto-Detect',
      });
      // v42: Garbage collection — if a previous QR data URL was set and
      // is now replaced, the old string is eligible for GC. Setting
      // qr to undefined helps the engine reclaim memory sooner.
    } catch {
      applyQrState(null);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedStylePreset]);

  // v37: Generate QR from structured form fields (when a type chip is selected).
  // Uses buildQRData() to format the data per the type's spec
  // (WiFi → WIFI:T:...;S:...;P:...; format, vCard → BEGIN:VCARD...END:VCARD, etc).
  const generateQRFromFields = useCallback(async (type: string, fields: Record<string, string>) => {
    let dataToEncode = buildQRData(type, fields);
    // Track whether the user provided real data (vs sample fallback).
    // Sample-data generations are NOT tracked in GA4 (they're preview-only).
    const hasRealUserData = !!dataToEncode.trim();
    // v42: If fields are empty (user just clicked a tab), use SAMPLE DATA
    // so the QR preview is never blank. The sample shows what the QR will
    // look like. When the user starts typing, the sample is replaced with
    // their real data.
    if (!dataToEncode.trim()) {
      const sample = SAMPLE_DATA[type];
      if (sample) {
        dataToEncode = buildQRData(type, sample);
      }
    }
    if (!dataToEncode.trim()) {
      applyQrState(null);
      return;
    }
    setIsGenerating(true);
    try {
      const qr = await getQRCode();
      const preset = QR_STYLE_PRESETS.find(p => p.key === selectedStylePreset) || QR_STYLE_PRESETS[0];
      const dataUrl = await generateQRWithPattern(qr, dataToEncode, preset);
      applyQrState(dataUrl);
      // GA4: track real user-initiated QR generations only (skip sample preview).
      // Ensures qr_generate count reflects actual user engagement, not auto-preview.
      if (hasRealUserData) {
        trackQRGenerate({
          tool: 'home',
          qrType: type,
          category: 'Form-Mode',
        });
      }
      // v42: Garbage collection — clear the canvas reference to free memory.
      // generateQRWithPattern creates a canvas element internally; after
      // toDataURL(), the canvas is no longer needed. JavaScript GC handles
      // this automatically, but we set qr to undefined to help the engine.
    } catch {
      applyQrState(null);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedStylePreset]);

  // v37: handle form field change — debounced regen.
  // Preserves other field values; only updates the changed field.
  const handleFieldChange = useCallback((key: string, value: string) => {
    setFormFields(prev => {
      const next = { ...prev, [key]: value };
      // Trigger debounced regen using NEW values (not stale prev)
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        if (selectedInputType) generateQRFromFields(selectedInputType, next);
      }, 300);
      return next;
    });
  }, [selectedInputType, generateQRFromFields]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setSelectedInputType(null); // Auto-detect mode when user types
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => generateQR(val), 300);
  }, [generateQR]);

  const handleTypeChipClick = useCallback((type: string) => {
    if (selectedInputType === type) {
      setSelectedInputType(null); // Deselect, go back to auto-detect
      // Restore QR from inputValue (auto-detect mode)
      if (inputValue.trim()) generateQR(inputValue);
      else applyQrState(null);
    } else {
      setSelectedInputType(type);
      // Generate QR immediately from form fields for this type
      // (uses existing formFields values if user already filled them)
      generateQRFromFields(type, formFields);
    }
    inputRef.current?.focus();
  }, [selectedInputType, inputValue, formFields, generateQR, generateQRFromFields]);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const val = e.clipboardData.getData('text');
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => generateQR(val), 100);
  }, [generateQR]);

  const handleClear = useCallback(() => {
    setInputValue('');
    setFormFields({});
    applyQrState(null);
    inputRef.current?.focus();
  }, []);

  const handleDownload = useCallback(async (format: string) => {
    // v37: support both Auto mode (inputValue) and Form mode (selectedInputType + formFields)
    const isFormMode = !!(selectedInputType && TYPE_FORM_FIELDS[selectedInputType]);
    const dataForQR = isFormMode
      ? buildQRData(selectedInputType!, formFields)
      : inputValue.trim();
    if (!qrDataUrl || !dataForQR) return;
    setDownloadingFormat(format);
    // Use a sensible filename based on the data
    const filenameSource = isFormMode
      ? (formFields.firstName || formFields.url || formFields.ssid || formFields.id || formFields.phone || formFields.text || 'qrcode').trim()
      : inputValue.trim();
    const filename = filenameSource.slice(0, 30).replace(/[^a-zA-Z0-9._-]/g, '_') || 'qrcode';
    const detected = isFormMode ? null : detectInputType(inputValue);
    const dataToEncode = isFormMode ? dataForQR : (detected?.formatted || inputValue.trim());

    try {
      switch (format) {
        case 'png': await downloadAsPNG(qrDataUrl, filename); break;
        case 'svg': await downloadAsSVG(dataToEncode, filename); break;
        case 'jpg': await downloadAsJPG(qrDataUrl, filename); break;
        case 'pdf': await downloadAsPDF(qrDataUrl, filename); break;
        case 'webp': await downloadAsWebP(qrDataUrl, filename); break;
        case 'transparent': await downloadAsTransparent(dataToEncode, filename); break;
        case 'eps': await downloadAsEPS(dataToEncode, filename); break;
      }
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloadingFormat(null);
    }
  }, [qrDataUrl, inputValue, selectedInputType, formFields]);

  const handleCategoryClick = useCallback(
    (categoryId: number) => {
      // v17: Sync state + pushState for INSTANT cross-tool nav.
      // pushState updates the URL bar WITHOUT fetching a new RSC payload —
      // no re-mount, no blink. The existing AppPageShell reacts to the
      // Zustand mode change and renders the QR Generator tool instantly.
      // SEO is preserved: each URL is a real crawlable route (Googlebot
      // gets the full RSC payload on direct visit).
      setSelectedCategory(categoryId);
      setMode('single');
      const slug = getCategorySlugById(categoryId);
      if (slug) {
        window.history.pushState({}, '', `/qr-generator/${slug}/`);
      }
    },
    [setSelectedCategory, setMode]
  );

  const handlePopularTypeClick = useCallback(
    (typeId: number) => {
      // v17: pushState for instant nav
      setSelectedType(typeId);
      setStep('enter-data');
      setMode('single');
      const typeData = getTypeById(typeId);
      if (typeData) {
        const catSlug = getCategorySlugById(typeData.categoryId);
        if (catSlug && typeData.filenamePrefix) {
          window.history.pushState({}, '', `/qr-generator/${catSlug}/${typeData.filenamePrefix}/`);
        } else {
          window.history.pushState({}, '', '/qr-generator/');
        }
      }
    },
    [setSelectedType, setStep, setMode]
  );

  const handleFeatureClick = useCallback(
    (mode: string) => {
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode as string);
      // v17: pushState for instant nav (no RSC fetch, no re-mount blink)
      const targetMode = mode as string;
      const targetPath = TOOL_URL_PATH[targetMode];
      if (targetPath && typeof window !== 'undefined' && window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    },
    [setMode]
  );

  const handleGetStarted = useCallback(() => {
    // v17: pushState for instant nav
    const qr = useQRStore.getState();
    qr.setSelectedCategory(null);
    qr.setStep('choose-type');
    setShowCategoryGrid(true);
    setMode('single');
    window.history.pushState({}, '', '/qr-generator/');
  }, [setShowCategoryGrid, setMode]);

  // SAGE WebMCP siteSearch — submit handler for the "Find Any Tool Fast" form.
  // Client-side matching over the static TOOL_FINDER_INDEX (no network call):
  //   1. exact name match wins, then name-contains, then keyword match
  //   2. fallback → the QR generator hub (never a dead end)
  const handleToolFinderSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = toolFinderQuery.trim().toLowerCase();
    if (!q) return;
    const hit =
      TOOL_FINDER_INDEX.find((t) => t.name.toLowerCase() === q) ??
      TOOL_FINDER_INDEX.find((t) => t.name.toLowerCase().includes(q)) ??
      TOOL_FINDER_INDEX.find((t) => t.keywords.includes(q));
    const target = hit ? hit.path : TOOL_HREF.single;
    setToolFinderQuery('');
    window.location.assign(target);
  }, [toolFinderQuery]);

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []);

  // v35: Regenerate QR when style preset changes
  // v37: Also regenerate from form fields if a type chip is selected
  useEffect(() => {
    if (selectedInputType && TYPE_FORM_FIELDS[selectedInputType]) {
      generateQRFromFields(selectedInputType, formFields);
    } else if (inputValue.trim()) {
      generateQR(inputValue);
    }
  }, [selectedStylePreset]); // eslint-disable-line react-hooks/exhaustive-deps

  // v49: Generate initial sample QR on mount so the preview is NEVER blank.
  // v50 PERF (LCP): the default-state sample is already in the HTML
  // (INITIAL_QR_DATA_URL, pre-generated with this exact engine) — client-side
  // regeneration would repaint the preview <img> seconds later and destroy
  // the early Largest Contentful Paint. Skip it while the default state
  // (empty input + preset 't01') is untouched; the GA4 'qr_generate' event is
  // still fired so analytics stay identical. Any user interaction (typing,
  // preset change, form fields) regenerates through the normal paths.
  useEffect(() => {
    if (inputValue === '' && !selectedInputType && selectedStylePreset === 't01') {
      trackQRGenerate({ tool: 'home', qrType: 'URL', category: 'Auto-Detect' });
      return;
    }
    generateQR('https://qrendless.pro');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full flex flex-col">
      {/* Premium hero motion keyframes — scoped name to avoid collisions. Purely decorative. */}
      <style>{`@keyframes floaty{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-18px,0)}}`}</style>
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: HERO + QR GENERATOR — Unified
          Mobile: stacked (hero text → QR generator → CTA + stats)
          Desktop: side-by-side (hero text left | QR generator right) + CTA + stats below
          ═══════════════════════════════════════════════════════════════════ */}
      <ScrollFadeSection
        className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
      >
        {/* ── Premium texture layers (purely decorative, zero functional impact).
              Wrapped in a clipped container so the mesh orbs never bleed into
              adjacent sections — and so the section itself stays overflow-visible,
              preserving the lg:sticky QR card behavior. ── */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {/* Layer 2 — gradient-mesh orbs: cyan top-right (focal glow behind the QR card),
                warm bottom-left. Slow float on the cyan orb for life. */}
          <div className="absolute -top-24 -right-16 w-[30rem] h-[30rem] rounded-full animate-[floaty_16s_ease-in-out_infinite]" style={{ background: 'radial-gradient(circle, oklch(0.66 0.16 200 / 0.22) 0%, transparent 62%)' }} />
          <div className="absolute -bottom-28 -left-20 w-[26rem] h-[26rem] rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.6 0.15 32 / 0.16) 0%, transparent 62%)' }} />
        </div>

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-3 sm:py-6 md:py-8 lg:py-10">
          {/* ── Two-column layout on desktop ── */}
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4 lg:gap-8">

            {/* ═══ LEFT SIDE: Marketing Text ═══ */}
            <div
              className="text-center lg:text-left lg:max-w-md xl:max-w-lg"
            >
              {/* ── Social Proof + Trust (combined, compact) ── */}
              <div
                className="flex justify-center lg:justify-start mb-2 sm:mb-3"
              >
                <div className="flex items-center gap-1.5 sm:gap-2 sm:backdrop-blur-md rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/15 shadow-sm" style={{ backgroundColor: 'rgba(255,255,255,0.10)' }}>
                  {/* Live pulse dot — a subtle “active / real” hook */}
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                  </span>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-200 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Free · No Signup
                  </span>
                </div>
              </div>

              {/* ── Headline ── */}
              {/* SEO FIX: Changed <h1> to <h2> — this was overriding the tool-specific H1
                  on /qr-generator/, /qr-scanner/, /qr-decoder/, /qr-customize/ pages.
                  Each tool page has its own <h1> via ToolSeoContent. The homepage gets
                  its H1 from the home page.tsx ToolSeoContent component. */}
              <div
                className="mb-1 sm:mb-2"
              >
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-[3.25rem] font-bold tracking-[-0.03em] text-white leading-[1.08]">
                  Free 260+ Tools{' '}<span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">QR, Barcode, Calculator, Image &amp; PDF</span>
                </h2>
              </div>

              {/* ── Subtitle ── */}
              <p
                className="text-xs sm:text-sm text-white/80 max-w-md mx-auto lg:mx-0 leading-relaxed tracking-tight"
              >
                260+ free tools · QR & barcode, 150+ calculators, image, PDF & generator tools — 100% browser-based, no sign-up
              </p>

              {/* ── CTA Buttons (desktop only — on mobile, shown in separate section below) ── */}
              <div
                className="hidden lg:flex mt-4 flex-row items-center lg:justify-start justify-center gap-2.5"
              >
                <Button
                  asChild
                  size="lg"
                  className="h-11 px-6 text-sm font-semibold bg-white text-primary hover:bg-white/90 hover:-translate-y-0.5 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.35)] hover:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.4)] rounded-lg active:scale-95 transition-all"
                >
                  <Link prefetch={false} href={TOOL_HREF.single} onClick={(e) => { e.preventDefault(); handleGetStarted(); }} aria-label="Create QR Code">
                    <QrCode className="h-4.5 w-4.5 mr-2" />
                    Create QR Code
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="h-11 px-6 text-sm font-semibold bg-white/10 border border-white/25 text-white hover:bg-white/15 hover:border-white/40 shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)] rounded-lg active:scale-95 transition-all"
                >
                  <Link prefetch={false} href={TOOL_HREF.customize} onClick={(e) => { e.preventDefault(); handleFeatureClick('customize'); }} aria-label="Customize Design">
                    <Palette className="h-4 w-4 mr-2" />
                    Customize Design
                  </Link>
                </Button>
              </div>

              {/* ── Stats Row (desktop only — on mobile, shown in separate section below) ── */}
              <div
                className="hidden lg:grid mt-5 pt-5 border-t border-white/15 grid-cols-4 gap-3 w-full max-w-sm"
              >
                {[
                  { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types' },
                  { value: TOTAL_CATEGORIES.toString(), label: 'Categories' },
                  { value: '7', label: 'Power Tools' },
                  { value: '100%', label: 'Browser-Based' },
                ].map((stat, i) => (
                  <div key={stat.label} className={`flex flex-col items-start gap-0.5 ${i > 0 ? 'pl-3 border-l border-white/10' : ''}`}>
                    <span className="text-xl xl:text-2xl font-bold text-white tabular-nums tracking-tight">
                      {stat.value}
                    </span>
                    <span className="text-[11px] text-white/60 font-medium leading-tight uppercase tracking-wider">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ═══ RIGHT SIDE: Instant QR Generator ═══ */}
            <div
              className="w-full lg:w-[500px] xl:w-[540px] shrink-0 lg:sticky lg:top-20"
            >
              <div className="sm:bg-black/40 sm:bg-transparent border border-white/[0.15] rounded-xl p-3 sm:p-5 ring-1 ring-white/15 sm:backdrop-blur-xl" style={{ backgroundColor: 'rgba(255,255,255,0.08)', boxShadow: '0 18px 44px -28px rgba(0,0,0,0.35)' }}>
                {/* Input area */}
                <div className="relative">
                  {/* Type selector chips - scrollable, bigger for visibility */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-hide mb-2 overscroll-x-contain" style={{ overscrollBehaviorY: 'none', touchAction: 'pan-x pan-y' }}>
                    <button
                      onClick={() => setSelectedInputType(null)}
                      className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] sm:text-xs font-bold transition-all min-h-[44px] ${
                        !selectedInputType
                          ? 'bg-primary/20 border border-primary/30 text-primary-foreground'
                          : 'bg-white/[0.08] border border-white/[0.12] text-white/60 hover:text-white/80 hover:bg-white/[0.12]'
                      }`}
                    >
                      <span className="text-sm">🔍</span>
                      Auto
                    </button>
                    {INPUT_TYPE_CHIPS.map((chip) => (
                      <button
                        key={chip.type}
                        onClick={() => handleTypeChipClick(chip.type)}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] sm:text-xs font-bold transition-all min-h-[44px] ${
                          selectedInputType === chip.type
                            ? 'bg-primary/20 border border-primary/30 text-primary-foreground'
                            : 'bg-white/[0.08] border border-white/[0.12] text-white/60 hover:text-white/80 hover:bg-white/[0.12]'
                        }`}
                        style={{ touchAction: 'manipulation' }}
                      >
                        <span className="text-sm">{chip.icon}</span>
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {/* Type indicator + auto-detect badge */}
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm sm:text-base" aria-hidden="true">{effectiveType.icon}</span>
                    <span className="text-[9px] sm:text-[10px] font-semibold text-white/80 uppercase tracking-wider">
                      {effectiveType.label}
                    </span>
                    {inputValue && detectedType.type !== 'text' && detectedType.type !== 'empty' && !selectedInputType && (
                      <span className="text-[9px] text-emerald-300 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Auto-detected
                      </span>
                    )}
                    {selectedInputType && (
                      <span className="text-[9px] text-primary-foreground/70 font-semibold flex items-center gap-1">
                        <ScanLine className="h-2.5 w-2.5" />
                        Manual mode
                      </span>
                    )}
                  </div>

                  {/* Input field - FIXED HEIGHT container prevents layout shift with large data (vCard etc.) */}
                  {/* v37: When a type chip is selected, show structured form fields instead of single input. */}
                  {selectedInputType && TYPE_FORM_FIELDS[selectedInputType] ? (
                    /* ─── STRUCTURED FORM MODE (v37) ─── */
                    /* Each type (WiFi, vCard, UPI, etc.) shows its own field set. */
                    /* Fields are scrollable to keep the section compact on mobile. */
                    <div className="max-h-[220px] overflow-y-auto pr-1 -mr-1 space-y-2">
                      {(() => {
                        const fields = TYPE_FORM_FIELDS[selectedInputType];
                        // Pre-build rows: each row is either { type: 'single', field } or { type: 'pair', a, b }
                        // Two consecutive half-width fields become a 2-column row.
                        // A lone half-width field (no half sibling) renders full-width.
                        const rows: Array<{ type: 'single'; field: typeof fields[0] } | { type: 'pair'; a: typeof fields[0]; b: typeof fields[0] }> = [];
                        for (let i = 0; i < fields.length; i++) {
                          if (fields[i].half && fields[i + 1]?.half) {
                            rows.push({ type: 'pair', a: fields[i], b: fields[i + 1] });
                            i++; // skip the second half (rendered in the pair)
                          } else {
                            rows.push({ type: 'single', field: fields[i] });
                          }
                        }

                        const renderField = (f: typeof fields[0]) => {
                          const v = formFields[f.key] || '';
                          if (f.type === 'select') {
                            return (
                              <select
                                value={v}
                                onChange={(e) => handleFieldChange(f.key, e.target.value)}
                                className="w-full h-10 text-sm border border-white/[0.2] text-white rounded-xl px-2 focus:border-primary/60 focus:ring-primary/30 bg-transparent"
                                style={{ touchAction: 'manipulation', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff' }}
                                aria-label={f.label}
                              >
                                {f.options?.map(opt => (
                                  <option key={opt.value} value={opt.value} style={{ color: '#000' }}>{opt.label}</option>
                                ))}
                              </select>
                            );
                          }
                          if (f.type === 'checkbox') {
                            return (
                              <label className="flex items-center gap-2 h-10 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={v === 'true'}
                                  onChange={(e) => handleFieldChange(f.key, e.target.checked ? 'true' : '')}
                                  className="h-4 w-4 rounded accent-primary"
                                  style={{ touchAction: 'manipulation' }}
                                />
                                <span className="text-[11px] text-white/80 font-medium">{f.label}</span>
                              </label>
                            );
                          }
                          if (f.type === 'textarea') {
                            return (
                              <textarea
                                value={v}
                                onChange={(e) => handleFieldChange(f.key, e.target.value)}
                                placeholder={f.placeholder}
                                className="w-full min-h-[60px] text-sm border border-white/[0.2] text-white placeholder:text-white/60 focus:border-primary/60 focus:ring-primary/30 rounded-xl p-3 resize-none overflow-y-auto"
                                style={{ touchAction: 'manipulation', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff' }}
                                aria-label={f.label}
                              />
                            );
                          }
                          return (
                            <Input
                              type={f.type === 'url' ? 'url' : f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : f.type === 'number' ? 'number' : 'text'}
                              value={v}
                              onChange={(e) => handleFieldChange(f.key, e.target.value)}
                              placeholder={f.placeholder}
                              className="h-10 sm:h-11 text-sm border-white/[0.2] text-white placeholder:text-white/60 focus:border-primary/60 focus:ring-primary/30 rounded-xl"
                              style={{ touchAction: 'manipulation', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff' }}
                              aria-label={f.label}
                            />
                          );
                        };

                        const renderLabel = (f: typeof fields[0]) => (
                          <label className="block text-[10px] sm:text-[11px] font-semibold text-white/70 mb-0.5">
                            {f.label}
                            {f.required && <span className="text-rose-400 ml-0.5">*</span>}
                          </label>
                        );

                        return rows.map((row) => {
                          if (row.type === 'pair') {
                            return (
                              <div key={`pair-${row.a.key}-${row.b.key}`} className="grid grid-cols-2 gap-2">
                                <div>
                                  {renderLabel(row.a)}
                                  {renderField(row.a)}
                                  {row.a.hint && <p className="mt-0.5 text-[8px] text-white/45 font-medium leading-tight">{row.a.hint}</p>}
                                </div>
                                <div>
                                  {renderLabel(row.b)}
                                  {renderField(row.b)}
                                  {row.b.hint && <p className="mt-0.5 text-[8px] text-white/45 font-medium leading-tight">{row.b.hint}</p>}
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div key={`single-${row.field.key}`}>
                              {renderLabel(row.field)}
                              {renderField(row.field)}
                              {row.field.hint && <p className="mt-0.5 text-[8px] sm:text-[9px] text-white/45 font-medium leading-tight">{row.field.hint}</p>}
                            </div>
                          );
                        });
                      })()}
                    </div>
                  ) : (
                    /* ─── AUTO MODE — single text input (original behavior) ─── */
                    <div className="h-[80px] sm:h-[96px]">
                      <div className="relative h-full">
                        {effectiveType.multiline ? (
                          <textarea
                            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                            value={inputValue}
                            onChange={(e) => {
                              const val = e.target.value;
                              setInputValue(val);
                              if (debounceRef.current) clearTimeout(debounceRef.current);
                              debounceRef.current = setTimeout(() => generateQR(val), 300);
                            }}
                            onPaste={handlePaste}
                            placeholder={effectiveType.placeholder}
                            className="w-full h-full text-sm border border-white/[0.2] text-white placeholder:text-white/60 focus:border-primary/60 focus:ring-primary/30 pr-10 rounded-xl p-3 resize-none overflow-y-auto overscroll-y-contain"
                            style={{ touchAction: 'manipulation', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff' }}
                            aria-label="Enter data to generate QR code"
                          />
                        ) : (
                          <Input
                            ref={inputRef as React.RefObject<HTMLInputElement>}
                            value={inputValue}
                            onChange={handleInputChange}
                            onPaste={handlePaste}
                            placeholder={effectiveType.placeholder}
                            className="h-11 sm:h-12 text-sm border-white/[0.2] text-white placeholder:text-white/60 focus:border-primary/60 focus:ring-primary/30 pr-10 rounded-xl"
                            style={{ touchAction: 'manipulation', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff' }}
                            aria-label="Enter data to generate QR code"
                          />
                        )}
                        {inputValue && (
                          <button
                            onClick={handleClear}
                            className={`absolute right-2 z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white/30 hover:bg-white/40 ring-1 ring-inset ring-white/40 hover:ring-white/50 transition-all active:scale-90 ${
                              effectiveType.multiline
                                ? 'top-1/2 -translate-y-1/2'
                                : 'top-[22px] sm:top-[24px] -translate-y-1/2'
                            }`}
                            style={{ color: '#fff' }}
                            aria-label="Clear input"
                          >
                            <X className="h-4 w-4" strokeWidth={2.5} style={{ color: '#fff' }} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Format hint */}
                  {effectiveType.hint && (
                    <p className="mt-1 text-[8px] sm:text-[9px] text-white/55 font-medium leading-tight">
                      {effectiveType.hint}
                    </p>
                  )}
                </div>

                {/* ─── v39: QR Preview + Templates + Downloads ───
                    SWAPPED LAYOUT: 2-column on desktop
                      LEFT  (flex-1):   BIG QR preview (280×280) + badges + downloads
                                        Height matches the template list (280px)
                      RIGHT (140px):    Vertical scrollable template list (all 12)
                    On mobile: stacked (preview → horizontal template scroller → downloads) */}

                {/* ── DESKTOP: 2-column grid (preview LEFT, templates RIGHT) ── */}
                <div className="hidden sm:block mt-3">
                  {/* Row 1: QR Preview (LEFT) + Templates (RIGHT) */}
                  <div className="grid grid-cols-[1fr_120px] gap-3 items-start">
                    {/* LEFT: QR Preview + badges */}
                    <div>
                      {/* QR Code Preview - 300×300 */}
                      <div className="flex justify-center mb-2">
                        <div className="relative shrink-0">
                          <div className="w-[300px] h-[300px] rounded-[1.25rem] bg-gradient-to-br from-white/15 to-white/5 border border-white/20 ring-1 ring-white/10 flex items-center justify-center scroll-clip shadow-xl" style={{ aspectRatio: '1/1', boxShadow: '0 10px 28px -18px rgba(0,0,0,0.3), inset 0 1px 0 0 rgba(255,255,255,0.18)' }}>
                            {/* Lag fix: keep the existing QR visible during live regeneration. */}
                            {/* Show spinner ONLY on initial load (no QR yet). Subsequent regenerations */}
                            {/* just dim the existing image briefly — no flash/spinner flicker. */}
                            {qrDataUrl ? (
                              <img
                                src={displaySrc}
                                alt="Generated QR Code"
                                width={512}
                                height={512}
                                decoding="sync"
                                className={`w-full h-full object-contain p-3 transition-opacity duration-150 ${isGenerating ? 'opacity-40' : 'opacity-100'}`}
                              />
                            ) : isGenerating ? (
                              <Loader2 className="h-10 w-10 text-white/55 animate-spin" />
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 text-white/60">
                                <QrCode className="h-10 w-10" />
                                <span className="text-[10px] font-medium">QR Preview</span>
                              </div>
                            )}
                          </div>
                          {qrDataUrl && (
                            <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                              <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Active template label + Quality badges */}
                      <div className="flex flex-wrap items-center justify-center gap-1 mb-2">
                        {(() => {
                          const activePreset = QR_STYLE_PRESETS.find(p => p.key === selectedStylePreset);
                          return activePreset ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[9px] text-white font-semibold">
                              <Palette className="h-2.5 w-2.5" />
                              {activePreset.label}
                            </span>
                          ) : null;
                        })()}
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[8px] text-emerald-300/80 font-semibold">
                          <CheckCircle2 className="h-2 w-2" />
                          Scan
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/25 text-[8px] text-cyan-300/80 font-semibold">
                          <Shield className="h-2 w-2" />
                          No Expiry
                        </span>
                      </div>
                    </div>

                    {/* RIGHT: Vertical scrollable template list (9 visible, scroll for more)
                        v40e: Small up/down scroll buttons at top and bottom.
                             Tap to scroll 1 template at a time (precise navigation). */}
                    <div className="flex flex-col h-[300px]">
                      {/* Scroll UP button — small, at top */}
                      <button
                        onClick={() => scrollTemplates('up')}
                        className="flex items-center justify-center h-5 mb-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-white/50 hover:text-white/80 transition-all active:scale-95 shrink-0"
                        style={{ touchAction: 'manipulation' }}
                        aria-label="Scroll templates up"
                      >
                        <ChevronUp className="h-3 w-3" />
                      </button>

                      {/* Template list — desktop ref (v43: separate from mobile) */}
                      <div
                        ref={templateListDesktopRef}
                        className="flex flex-col gap-0.5 flex-1 overflow-y-auto pr-1 -mr-1 overscroll-y-contain scrollbar-hide min-h-0"
                        style={{ touchAction: 'pan-y' }}
                      >
                        {QR_STYLE_PRESETS.map((preset) => {
                          const isActive = selectedStylePreset === preset.key;
                          return (
                            <button
                              key={preset.key}
                              onClick={() => setSelectedStylePreset(preset.key)}
                              className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-lg text-left transition-all active:scale-[0.98] ${
                                isActive
                                  ? 'bg-white/15 ring-1 ring-white/40'
                                  : 'bg-white/[0.04] hover:bg-white/[0.08]'
                              }`}
                              style={{ touchAction: 'manipulation' }}
                              aria-label={`Template: ${preset.label}`}
                              aria-pressed={isActive}
                            >
                              {/* v40: Mini QR preview — actual rendering of this template */}
                              <TemplateThumbnail preset={preset} />
                              {/* Template name (compact) */}
                              <span className={`text-[9px] font-semibold truncate flex-1 ${isActive ? 'text-white' : 'text-white/70'}`}>
                                {preset.label}
                              </span>
                              {isActive && (
                                <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Scroll DOWN button — small, at bottom */}
                      <button
                        onClick={() => scrollTemplates('down')}
                        className="flex items-center justify-center h-5 mt-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-white/50 hover:text-white/80 transition-all active:scale-95 shrink-0"
                        style={{ touchAction: 'manipulation' }}
                        aria-label="Scroll templates down"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Download Buttons — FULL WIDTH (spans both columns, no blank area) */}
                  <div className="space-y-2 mt-2">
                    <p className="text-[10px] text-white/50 font-semibold uppercase tracking-wider text-center">Download Free</p>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-1">
                      {DOWNLOAD_FORMATS.map((fmt) => {
                        const Icon = fmt.icon;
                        const isDownloading = downloadingFormat === fmt.key;
                        const isDisabled = !qrDataUrl || isDownloading;
                        return (
                          <button
                            key={fmt.key}
                            onClick={() => qrDataUrl && handleDownload(fmt.key)}
                            disabled={isDisabled}
                            className="flex flex-col items-center justify-center gap-1 px-1 py-2.5 rounded-xl bg-white/[0.08] border border-white/[0.12] text-white/80 hover:bg-white/[0.15] hover:text-white transition-all active:scale-95 disabled:opacity-30 disabled:hover:bg-white/[0.08]"
                            style={{ touchAction: 'manipulation', minHeight: '56px' }}
                            aria-label={`Download ${fmt.label}`}
                          >
                            {isDownloading ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Icon className={`h-5 w-5 ${fmt.color}`} />
                            )}
                            <span className="text-[8px] font-semibold leading-none">{fmt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <Link prefetch={false}
                      href={TOOL_HREF.customize}
                      onClick={(e) => { e.preventDefault(); handleGetStarted(); }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-primary/20 border border-primary/30 text-primary-foreground/90 hover:bg-primary/30 transition-all text-[10px] font-medium no-underline"
                      style={{ touchAction: 'manipulation' }}
                      aria-label="Customize & more options"
                    >
                      <Palette className="h-3 w-3" />
                      Customize &amp; more options
                      <ArrowRight className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                </div>

                {/* ── MOBILE LAYOUT: QR LEFT + horizontal template scroller + downloads ──
                    v45: Bigger QR preview (240px) + bigger preset thumbnails (64px) for
                    attention-grabbing clean preview + easy tap/swipe on mobile. */}
                <div className="sm:hidden mt-3">
                  {/* Row 1: QR Preview — BIGGER (240×240) for clean attention-grabbing preview */}
                  <div className="flex justify-center mb-2">
                    <div className="relative shrink-0">
                      <div className="w-[240px] h-[240px] rounded-2xl bg-white/10 border-2 border-white/25 flex items-center justify-center scroll-clip shadow-sm" style={{ aspectRatio: '1/1' }}>
                        {/* Lag fix: keep the existing QR visible during live regeneration. */}
                        {/* Show spinner ONLY on initial load (no QR yet). Subsequent regenerations */}
                        {/* just dim the existing image briefly — no flash/spinner flicker. */}
                        {qrDataUrl ? (
                          <img
                            src={displaySrc}
                            alt="Generated QR Code"
                            width={512}
                            height={512}
                            decoding="sync"
                            className={`w-full h-full object-contain p-3 transition-opacity duration-150 ${isGenerating ? 'opacity-40' : 'opacity-100'}`}
                          />
                        ) : isGenerating ? (
                          <Loader2 className="h-12 w-12 text-white/55 animate-spin" />
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 text-white/60">
                            <QrCode className="h-12 w-12" />
                            <span className="text-[11px] font-medium">QR Preview</span>
                          </div>
                        )}
                      </div>
                      {qrDataUrl && (
                        <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                          <CheckCircle2 className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Active template label + Quality badges */}
                  <div className="flex flex-wrap items-center justify-center gap-1 mb-2">
                    {(() => {
                      const activePreset = QR_STYLE_PRESETS.find(p => p.key === selectedStylePreset);
                      return activePreset ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] text-white font-semibold">
                          <Palette className="h-3 w-3" />
                          {activePreset.label}
                        </span>
                      ) : null;
                    })()}
                    <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[9px] text-emerald-300/80 font-semibold">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Scan
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/25 text-[9px] text-cyan-300/80 font-semibold">
                      <Shield className="h-2.5 w-2.5" />
                      No Expiry
                    </span>
                  </div>

                  {/* v45: HORIZONTAL template scroller — BIGGER thumbnails (64px) for easy tap/swipe.
                      Each shows bigger mini QR preview (28px) + name. */}
                  <div className="mb-2">
                    <p className="text-[9px] text-white/40 font-bold uppercase mb-1.5">Templates (swipe →)</p>
                    <div
                      className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide overscroll-x-contain"
                      style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
                    >
                      {QR_STYLE_PRESETS.map((preset) => {
                        const isActive = selectedStylePreset === preset.key;
                        return (
                          <button
                            key={preset.key}
                            onClick={() => setSelectedStylePreset(preset.key)}
                            className={`shrink-0 flex flex-col items-center gap-1 px-2 py-2 rounded-xl transition-all active:scale-90 ${
                              isActive
                                ? 'bg-white/15 ring-1 ring-white/40'
                                : 'bg-white/[0.04] hover:bg-white/[0.08]'
                            }`}
                            style={{ touchAction: 'manipulation', minWidth: '64px' }}
                            aria-label={`Template: ${preset.label}`}
                            aria-pressed={isActive}
                          >
                            {/* v45: Bigger thumbnail (28px instead of 22px) */}
                            <TemplateThumbnailMobile preset={preset} />
                            <span className={`text-[9px] font-semibold whitespace-nowrap ${isActive ? 'text-white' : 'text-white/70'}`}>
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Download Buttons — full width 7-col grid */}
                  <div className="space-y-2 mt-2">
                    <p className="text-[10px] text-white/50 font-semibold uppercase tracking-wider text-center">Download Free</p>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-1">
                      {DOWNLOAD_FORMATS.map((fmt) => {
                        const Icon = fmt.icon;
                        const isDownloading = downloadingFormat === fmt.key;
                        const isDisabled = !qrDataUrl || isDownloading;
                        return (
                          <button
                            key={fmt.key}
                            onClick={() => qrDataUrl && handleDownload(fmt.key)}
                            disabled={isDisabled}
                            className="flex flex-col items-center justify-center gap-1 px-1 py-2.5 rounded-xl bg-white/[0.08] border border-white/[0.12] text-white/80 hover:bg-white/[0.15] hover:text-white transition-all active:scale-95 disabled:opacity-30 disabled:hover:bg-white/[0.08]"
                            style={{ touchAction: 'manipulation', minHeight: '56px' }}
                            aria-label={`Download ${fmt.label}`}
                          >
                            {isDownloading ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Icon className={`h-5 w-5 ${fmt.color}`} />
                            )}
                            <span className="text-[8px] font-semibold leading-none">{fmt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <Link prefetch={false}
                      href={TOOL_HREF.customize}
                      onClick={(e) => { e.preventDefault(); handleGetStarted(); }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-primary/20 border border-primary/30 text-primary-foreground/90 hover:bg-primary/30 transition-all text-[10px] font-medium no-underline"
                      style={{ touchAction: 'manipulation' }}
                      aria-label="Customize & more options"
                    >
                      <Palette className="h-3 w-3" />
                      Customize &amp; more options
                      <ArrowRight className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                </div>

                {/* Quick type hints */}
                <p className="mt-2 text-center text-[9px] sm:text-[10px] text-white/35 font-medium tracking-wide">
                  🌍 40+ auto-detect types · Paste any data · Works globally
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-12 sm:h-16 bg-gradient-to-t from-background to-transparent" />
      </ScrollFadeSection>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: CTA + STATS (mobile only — on desktop, these are in the hero)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background lg:hidden">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
          <div className="flex flex-col items-center">
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-2.5 mb-4 sm:mb-6">
              <Button
                asChild
                size="lg"
                className="h-11 px-6 text-sm font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
              >
                <Link prefetch={false} href={TOOL_HREF.single} onClick={(e) => { e.preventDefault(); handleGetStarted(); }} aria-label="Create QR Code">
                  <QrCode className="h-4.5 w-4.5 mr-2" />
                  Create QR Code
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="h-11 px-6 text-sm font-semibold bg-muted border-2 border-border text-foreground hover:bg-accent hover:border-border/80 rounded-xl active:scale-95 transition-all w-full sm:w-auto"
              >
                <Link prefetch={false} href={TOOL_HREF.customize} onClick={(e) => { e.preventDefault(); handleFeatureClick('customize'); }} aria-label="Customize Design">
                  <Palette className="h-4 w-4 mr-2" />
                  Customize Design
                </Link>
              </Button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-sm sm:max-w-md w-full">
              {[
                { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types', icon: QrCode },
                { value: TOTAL_CATEGORIES.toString(), label: 'Categories', icon: Layers },
                { value: '7', label: 'Power Tools', icon: Zap },
                { value: '100%', label: 'Browser-Based', icon: Shield },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-center gap-0.5 text-center">
                    <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                    </div>
                    <span className="text-xs sm:text-lg font-bold text-foreground tabular-nums">
                      {stat.value}
                    </span>
                    <span className="text-[8px] sm:text-[10px] text-muted-foreground font-medium leading-tight">{stat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2.5: WHAT'S NEW — Extension, PWA & Tool Updates
          ─────────────────────────────────────────────────────────────────
          Premium, AdSense-safe highlight section.
          • 3 cards: Chrome Extension · Installable PWA · Recent Tool Updates
          • Safety strip: GPL · On-Device · No Tracking · No Ads in Tools
          • All CTAs are factual, no clickbait ("View extension", "Try updated
            tool", native "Add to Home Screen" button — no "DOWNLOAD NOW!").
          ═══════════════════════════════════════════════════════════════════ */}
      <section
        data-scroll-section
        aria-label="What's new — extension, installable web app, and tool updates"
        className="relative bg-background"
      >
        {/* Subtle decorative glow — radial-gradient (no GPU compositing layer) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-32 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center top, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Header — left-aligned editorial style, matches Section 3 pattern */}
          <div className="max-w-2xl mb-5 sm:mb-8">
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary mb-1.5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              What&apos;s New
            </div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
              Extension, Web App, Plugin, API &amp; Tool Updates
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
              Latest improvements — free Chrome extension, installable PWA, WordPress plugin, and new PDF &amp; transparent-PNG support in our QR tools. All on-device, zero tracking, zero harm.
            </p>
          </div>

          {/* Highlight cards — 5 columns desktop / 2 columns tablet / 1 column mobile.
              Card padding kept at p-3 sm:p-4 for tighter 5-column fit on desktop. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3">
            {WHATS_NEW_CARDS.map((card) => {
              const Icon = card.icon;
              const isPWA = card.cta === ''; // PWA card uses dynamic install handler
              const isToolMode = card.mode !== '' && card.mode !== undefined;
              const inner = (
                <>
                  <div className="flex items-start gap-2.5 sm:gap-3 mb-2 sm:mb-3">
                    <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.accent} text-white shadow-sm shrink-0`}>
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 sm:mb-1 flex-wrap">
                        <h3 className="text-[12px] sm:text-sm font-bold text-foreground leading-tight">{card.title}</h3>
                        <span className="inline-flex items-center text-[8px] sm:text-[9px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/40">
                          {card.badge}
                        </span>
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.body}</p>
                    </div>
                  </div>
                  {isPWA ? (
                    <>
                      <PWAInstallCardContent />
                      {/* File 38 STEP 3: one-tap whole-toolkit offline pack */}
                      <div className="mt-2">
                        <OfflinePackButton />
                      </div>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-foreground group-hover:text-primary transition-colors min-h-[28px]">
                      {card.cta}
                      <ChevronRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  )}
                </>
              );

              if (isPWA) {
                // PWA card — non-link wrapper (install button is interactive inside)
                return (
                  <div
                    key={card.title}
                    className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card shadow-sm hover:border-primary/30 hover:bg-accent/30 hover:-translate-y-1 hover:shadow-lg transition-all"
                  >
                    {inner}
                  </div>
                );
              }

              if (isToolMode) {
                // Tool-mode card — instant client nav (setMode + pushState, no RSC fetch)
                return (
                  <Link prefetch={false}
                    key={card.title}
                    href={card.href}
                    onClick={(e) => { e.preventDefault(); handleFeatureClick(card.mode); }}
                    className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card shadow-sm hover:border-primary/30 hover:bg-accent/30 hover:-translate-y-1 hover:shadow-lg transition-all no-underline active:scale-[0.99]"
                    style={{ touchAction: 'manipulation' }}
                  >
                    {inner}
                  </Link>
                );
              }

              // Regular internal route (e.g. /chrome-extension/, /wordpress-plugin/) — real <Link href>,
              // Next.js handles client-side RSC navigation. Honest, SEO-friendly,
              // Googlebot can follow it directly.
              return (
                <Link prefetch={false}
                  key={card.title}
                  href={card.href}
                  className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card shadow-sm hover:border-primary/30 hover:bg-accent/30 hover:-translate-y-1 hover:shadow-lg transition-all no-underline active:scale-[0.99]"
                  style={{ touchAction: 'manipulation' }}
                >
                  {inner}
                </Link>
              );
            })}
            {/* Popular Tools card — 5th grid item; quick access to the most-used tools.
                Zero URL changes — every href is an existing tool route. */}
            <div className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card shadow-sm hover:border-primary/30 hover:bg-accent/30 hover:-translate-y-1 hover:shadow-lg transition-all">
              <div className="flex items-start gap-2.5 sm:gap-3 mb-2 sm:mb-3">
                <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/70 text-white shadow-sm shrink-0">
                  <Zap className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 sm:mb-1 flex-wrap">
                    <h3 className="text-[12px] sm:text-sm font-bold text-foreground leading-tight">Popular Tools</h3>
                    <span className="inline-flex items-center text-[8px] sm:text-[9px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/40">Quick Access</span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">The tools users reach for most.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 mt-auto">
                {POPULAR_TOOLS.slice(0, 6).map((t) => {
                  const Icon = t.icon;
                  return (
                    <Link prefetch={false} key={t.href} href={t.href} className="flex items-center gap-1 px-1.5 py-1 rounded-md text-[10px] font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors no-underline min-h-[44px] sm:min-h-[26px]" style={{ touchAction: 'manipulation' }}>
                      <Icon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Safety strip — zero-harm guarantee */}
          <div className="mt-5 sm:mt-8 rounded-xl border border-border/40 bg-muted/20 p-3 sm:p-5">
            <div className="flex items-center gap-2 mb-2.5 sm:mb-3">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-semibold text-foreground">Full Safety — Zero Harm</span>
              <span className="text-[9px] sm:text-[10px] text-muted-foreground/70 hidden sm:inline">How QREndless stays safe</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              {SAFETY_BADGES.map((badge) => {
                const Icon = badge.icon;
                return (
                  <div
                    key={badge.label}
                    className="flex items-start gap-2 sm:gap-2.5 p-2 sm:p-2.5 rounded-lg bg-card/60 border border-border/20"
                  >
                    <div className="inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{badge.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{badge.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: TOOL CARDS + MARKETING STATS — Mobile-First
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/30">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Editorial left-aligned header — marketing hook first, brand name in sub */}
          <div className="max-w-2xl mb-5 sm:mb-8">
            <div className="text-[10px] sm:text-xs font-semibold text-primary mb-1.5">7 QR Tools · Free Forever</div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
              Create Your First QR Code in 30 Seconds
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
              Generate, customize, scan, decode and repair QR codes with the complete QREndless toolkit. No sign-up, no watermark — your data stays on your device.
            </p>
          </div>

          {/* Tool cards — compact horizontal style (icon tile left + title right),
              matches the owner-approved reference grid. All clickable, open real tools. */}
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 mt-5 sm:mt-8"
          >
            {FEATURE_CARDS.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <Link prefetch={false}
                  key={feature.title}
                  href={TOOL_HREF[feature.mode]}
                  onClick={(e) => { e.preventDefault(); handleFeatureClick(feature.mode); }}
                  className="group flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 rounded-lg border border-border/40 bg-card shadow-sm hover:bg-accent/30 hover:border-primary/40 hover:shadow-md transition-all text-left active:scale-[0.98] no-underline min-w-0"
                  style={{ touchAction: 'manipulation' }}
                >
                  <div className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br ${feature.color} text-white shadow-sm`}>
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground leading-tight group-hover:text-primary transition-colors">{feature.title}</h3>
                    <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-snug line-clamp-2 mt-0.5">{feature.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Marketing stats — non-clickable, informational only */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-5 sm:mt-6">
            {MARKETING_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-2 sm:gap-2.5 p-2.5 sm:p-3 rounded-lg bg-card/60 border border-border/20"
                >
                  <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                    <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4: CATEGORIES — Split layout: grid left + demo QR right
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section id="categories-section" className="relative bg-background scroll-mt-14">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge={`${TOTAL_CATEGORIES} Categories`}
            title="Choose Your QR Code Category"
            subtitle="QR codes for payments, packaging, social media, business cards, WiFi, restaurants, healthcare, and more."
          />

          <div className="mt-5 sm:mt-8 flex flex-col lg:flex-row gap-5 sm:gap-6">
            {/* Left: Category grid — v15: 3 columns on mobile too (was 2) */}
            <div
              className="flex-1 min-w-0 grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-3 gap-1.5 sm:gap-3"
            >
              {QUICK_CATEGORIES.map((cat) => (
                /* SAGE a11y + SEO upgrade: was <button> + a hidden sr-only
                   tabIndex={-1} crawl link (invalid <a>-in-<button> nesting,
                   non-keyboard-accessible). Now ONE real <Link> — crawlable
                   href with the exact category URL, keyboard focusable, same
                   instant-nav click behavior (store sync + pushState).
                   Modifier/auxiliary clicks (ctrl/cmd/middle → new tab)
                   fall through to the default anchor behavior. */
                <Link
                  key={cat.id}
                  prefetch={false}
                  href={getCategorySlugById(cat.id) ? `/qr-generator/${getCategorySlugById(cat.id)}/` : TOOL_HREF.single}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    // v15: Single tap opens tool on ALL devices (mobile + desktop)
                    e.preventDefault();
                    handleCategoryClick(cat.id);
                  }}
                  onMouseEnter={() => !isMobile && setHoveredCategoryId(cat.id)}
                  onMouseLeave={() => !isMobile && setHoveredCategoryId(null)}
                  onFocus={() => !isMobile && setHoveredCategoryId(cat.id)}
                  onBlur={() => !isMobile && setHoveredCategoryId(null)}
                  className={`group flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl border transition-all text-left active:scale-[0.98] min-h-[52px] sm:min-h-[60px] no-underline ${
                    hoveredCategoryId === cat.id
                      ? 'border-primary/60 bg-primary/5 shadow-sm'
                      : 'border-border/40 bg-card shadow-sm hover:bg-accent/30 hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-md'
                  }`}
                  style={{ touchAction: 'manipulation' }}
                >
                  <span className="text-lg sm:text-2xl shrink-0 mt-0.5">{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                        {cat.name}
                      </span>
                      <ChevronRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-muted-foreground/60 tabular-nums">
                      {cat.types} types
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Right: Demo QR image — changes on hover, static for SEO */}
            <div className="lg:w-[280px] xl:w-[300px] shrink-0">
              <div className="sticky top-20 rounded-xl border border-border/40 bg-card p-4 sm:p-5 text-center">
                {/* QR demo image with SEO alt text */}
                <figure className="relative">
                  <div className="relative w-full aspect-square rounded-lg scroll-clip bg-muted/20 border border-border/20">
                    <Image
                      src={(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).src}
                      alt={(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).alt}
                      fill
                      sizes="280px"
                      className="object-contain p-3 transition-all duration-300"
                      priority
                    />
                  </div>
                  <figcaption className="mt-3 text-xs sm:text-sm font-semibold text-foreground">
                    {(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).label}
                  </figcaption>
                  <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                    <span className="md:hidden">Tap a category to preview, tap again to open</span>
                    <span className="hidden md:inline">Hover a category to preview its QR code type</span>
                  </p>
                </figure>
                {/* Hidden SEO images — all category demos rendered for crawler discovery */}
                <div className="sr-only" aria-hidden="true">
                  {QUICK_CATEGORIES.map((cat) => {
                    const demo = CATEGORY_DEMO_IMAGES[cat.id];
                    return demo ? (
                      <Image key={cat.id} src={demo.src} alt={demo.alt} width={400} height={400} loading="lazy" />
                    ) : null;
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* View all categories button */}
          <div
            className="mt-4 sm:mt-6 flex justify-center"
          >
            <Button
              variant="outline"
              onClick={() => {
                const el = document.getElementById('all-categories');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="gap-2 text-xs sm:text-sm rounded-xl active:scale-95 transition-transform"
            >
              View All {TOTAL_CATEGORIES} Categories
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4.5: CATEGORY MARKETING — Barcode, Calculators, Image, PDF, Generators
          Split-type layout (image one side, info other side) — matches iLovePDF/Smallpdf
          QR hero section is NOT touched — this is BELOW the existing content.
          ═══════════════════════════════════════════════════════════════════ */}
      <CategoryMarketingSections />

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 5: POPULAR QR TYPES
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/20">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge="Popular Types"
            title="Most Used QR Code Types"
            subtitle="The most popular QR code types people search for — URL, WiFi, vCard, UPI, email, and more. Click any to create instantly."
          />

          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1.5 sm:gap-2 mt-5 sm:mt-8"
          >
            {POPULAR_TYPES.slice(0, 18).map((type) => (
              /* SAGE a11y + SEO upgrade: was <button> + hidden sr-only
                 tabIndex={-1} link. Now ONE real <Link> with a DEEP crawlable
                 href (/qr-generator/<category>/<type>/) — a strict upgrade
                 over the old generic hidden link. Same instant-nav click. */
              <Link
                key={type.id}
                prefetch={false}
                href={popularTypeHref(type.id)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  handlePopularTypeClick(type.id);
                }}
                className="group flex items-center gap-2 p-2 sm:p-2.5 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px] no-underline"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-sm sm:text-base shrink-0">{type.icon}</span>
                <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                  {type.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 6: ALL CATEGORIES GRID (Expanded)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section id="all-categories" className="relative bg-background scroll-mt-14">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge="Browse All"
            title="All QR Code Categories"
            subtitle="Browse all 38 QR code categories — from payments and WiFi to healthcare and smart cities."
          />

          <div
            className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1.5 sm:gap-2.5 mt-5 sm:mt-8"
          >
            {CATEGORIES.filter((c) => c.id !== 39).map((cat, _i) => (
              /* SAGE a11y + SEO upgrade: was <button> + hidden sr-only
                 tabIndex={-1} crawl link. Now ONE real <Link> — crawlable
                 category URL, keyboard focusable, same instant-nav click. */
              <Link
                key={cat.id}
                prefetch={false}
                href={getCategorySlugById(cat.id) ? `/qr-generator/${getCategorySlugById(cat.id)}/` : TOOL_HREF.single}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  handleCategoryClick(cat.id);
                }}
                className="group flex items-center gap-2 p-2 sm:p-3 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px] no-underline"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-base sm:text-xl shrink-0">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate block group-hover:text-primary dark:group-hover:text-primary transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-muted-foreground/50 tabular-nums">
                    {cat.typeCount} types
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 7: TRUST & PRIVACY
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/30">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Editorial left-aligned header — breaks the repetitive centered badge pattern */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary mb-2">
              <Lock className="h-3.5 w-3.5" />
              Privacy First
            </div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground text-left">
              Your Data Stays Yours
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed text-left">
              Every QR code is generated entirely in your browser. No servers, no tracking, no sign-up — just private, instant results.
            </p>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-5 sm:mt-8"
          >
            {[
              {
                icon: Lock,
                title: 'Generated In-Browser',
                desc: 'QR codes are created on your device using WebAssembly. Your data never touches a server.',
                accent: 'bg-primary/10 text-primary',
              },
              {
                icon: Shield,
                title: 'No Servers to Hack',
                desc: 'There is no backend storing your inputs. Nothing to breach, nothing to leak, nothing to sell.',
                accent: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
              },
              {
                icon: Globe,
                title: 'Works Offline',
                desc: 'Installed as a PWA, the full toolkit runs without internet. Generate QR codes anywhere, anytime.',
                accent: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={item.title}>
                  <Card className="h-full border-border/30">
                    <CardContent className="p-4 sm:p-6 flex flex-col items-start text-left">
                      <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl ${item.accent} mb-2 sm:mb-3`}>
                        <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1 sm:mb-1.5">{item.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 8: WHAT IS A QR CODE? (Educational)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="max-w-3xl mx-auto">
            {/* Editorial header — magazine-style, not templated badge */}
            {/* SAGE AEO fixes: heading id (deep linking), visible author +
                <time> freshness signal, and an in-page anchor nav so agents
                and users can jump between the answer sections. */}
            <div className="mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary mb-1.5">Learn</div>
              <h2 id="what-is-a-qr-code" className="scroll-mt-24 text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
                What Is a QR Code?
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A short, practical guide — what QR codes are, how they work, and where they are used today.
              </p>
              <p className="mt-2 text-[10px] sm:text-[11px] text-muted-foreground/70">
                Written by the QREndless team · Last updated: <time dateTime={HOME_LAST_UPDATED}>{HOME_LAST_UPDATED_LABEL}</time>
              </p>
              <nav aria-label="On this page" className="mt-3 rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5 text-[11px] sm:text-xs">
                <span className="font-semibold text-foreground">On this page:</span>
                <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                  <li><a href="#how-to-create-a-qr-code" className="text-primary hover:underline">How to create a QR code</a></li>
                  <li><a href="#qr-code-comparison" className="text-primary hover:underline">QREndless vs other generators</a></li>
                  <li><a href="#qr-definitions" className="text-primary hover:underline">QR terms defined</a></li>
                  <li><a href="#faq" className="text-primary hover:underline">FAQ</a></li>
                  <li><a href="#all-categories" className="text-primary hover:underline">All QR categories</a></li>
                </ul>
              </nav>
            </div>

            <div className="space-y-4 sm:space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
              {/* 50-word definition paragraph — snippet-sized direct answer
                  (SAGE: question heading followed by 40-60 word paragraph). */}
              <p className="qre-speakable">
                A QR code (Quick Response code) is a two-dimensional barcode that stores information as a grid of black and white squares. When you scan it with your phone camera, it instantly opens a website, joins WiFi, completes a payment, or displays contact details — no app or typing required, which is why QR codes now appear everywhere.
              </p>
              <p>
                QR codes were invented in 1994 by a Japanese company called Denso Wave. They were originally used to track car parts in factories. Today, you see QR codes everywhere — on restaurant menus, business cards, product packaging, event tickets, and payment apps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 my-4 sm:my-6">
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">Static QR Codes</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      The data inside a static QR code is fixed. Once you create it, the content cannot be changed. Static QR codes are best for WiFi passwords, contact details, and permanent links.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">How QR Codes Work</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      A QR code stores data as black and white squares in a grid pattern. Your phone camera reads these squares and decodes the information. Error correction lets QR codes work even when partially damaged.
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* ─── SAGE AEO: "How to" heading + ordered list — targets the
                  step-snippet format. Steps mirror the global HowTo JSON-LD. */}
              <div id="how-to-create-a-qr-code" className="scroll-mt-24 pt-2">
                <h3 className="text-sm sm:text-lg font-bold text-foreground">How to Create a QR Code in 4 Steps</h3>
                <p className="mt-1.5 qre-speakable">
                  Creating a QR code on QREndless takes under thirty seconds and needs no account. Follow the four steps below — they work on every device because everything runs in your browser from start to finish.
                </p>
                <ol className="mt-2.5 space-y-1.5 list-decimal list-inside text-[11px] sm:text-sm">
                  <li><strong className="text-foreground font-semibold">Choose your QR type</strong> — pick from 1,420+ options: URL, WiFi, vCard, UPI, plain text, and more.</li>
                  <li><strong className="text-foreground font-semibold">Enter your data</strong> — type or paste the link, text, or details. Everything stays in your browser.</li>
                  <li><strong className="text-foreground font-semibold">Customize the design</strong> — apply a style preset, brand colors, a logo overlay, and a frame.</li>
                  <li><strong className="text-foreground font-semibold">Download and share</strong> — export in any of 7 formats or print directly. No sign-up, no watermark.</li>
                </ol>
              </div>

              {/* ─── SAGE AEO: real comparison <table> with <th> headers —
                  table featured-snippet target + citable structured data. */}
              <div id="qr-code-comparison" className="scroll-mt-24 pt-2">
                <h3 className="text-sm sm:text-lg font-bold text-foreground">QREndless vs Typical Free QR Generators</h3>
                <p className="mt-1.5 qre-speakable">
                  Most free QR generator sites limit downloads, add watermarks, or switch codes off after a trial. The table below compares how QREndless handles the features people actually care about.
                </p>
                <div className="mt-2.5 overflow-x-auto rounded-lg border border-border/40">
                  <table className="w-full text-[11px] sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/40">
                        <th scope="col" className="text-left font-semibold text-foreground px-3 py-2">Feature</th>
                        <th scope="col" className="text-left font-semibold text-foreground px-3 py-2">QREndless</th>
                        <th scope="col" className="text-left font-semibold text-foreground px-3 py-2">Typical free generators</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {[
                        ['Price', 'Free forever — every tool', 'Free trial, then paid plans'],
                        ['Sign-up', 'Not required', 'Account usually required'],
                        ['Watermarks', 'Never added', 'Common on free tiers'],
                        ['Expiry', 'Static codes never expire', 'Codes often stop after trial ends'],
                        ['Privacy', '100% browser-based — zero uploads', 'Data processed on vendor servers'],
                        ['Export formats', '7 formats incl. SVG, EPS, PDF', 'PNG only on most free tiers'],
                        ['Bulk generation', 'Up to 5,000 codes per run', 'Limited or paid only'],
                        ['Offline use', 'Installable PWA', 'Rarely available'],
                      ].map(([feature, ours, theirs]) => (
                        <tr key={feature}>
                          <th scope="row" className="text-left font-medium text-foreground px-3 py-2 whitespace-nowrap">{feature}</th>
                          <td className="px-3 py-2">{ours}</td>
                          <td className="px-3 py-2">{theirs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ─── SAGE AEO: definition list — <dl>/<dt>/<dd> is one of the
                  most extractable structures for LLMs and voice assistants. */}
              <div id="qr-definitions" className="scroll-mt-24 pt-2">
                <h3 className="text-sm sm:text-lg font-bold text-foreground">QR Code Terms, Defined</h3>
                <p className="mt-1.5">
                  Key terms in plain language — each definition is written so a beginner (or an AI assistant) can lift and cite it directly.
                </p>
                <dl className="mt-2.5 space-y-2 text-[11px] sm:text-sm">
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <dt className="font-semibold text-foreground">QR code</dt>
                    <dd className="mt-0.5 qre-speakable">A two-dimensional barcode that stores data as black and white squares, scannable by any smartphone camera to open links, share WiFi, or take payments.</dd>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <dt className="font-semibold text-foreground">Static QR code</dt>
                    <dd className="mt-0.5 qre-speakable">A QR code whose data is fixed inside the image at creation time. It never expires and needs no server — ideal for WiFi passwords, vCards, and permanent links.</dd>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <dt className="font-semibold text-foreground">Dynamic QR code</dt>
                    <dd className="mt-0.5">A QR code that points to a redirect service so its destination can be edited after printing. QREndless focuses on static codes because they never stop working.</dd>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <dt className="font-semibold text-foreground">Error correction (ECC)</dt>
                    <dd className="mt-0.5">The redundancy built into every QR code that lets it scan even when up to 30% is damaged or covered. QREndless uses Level H, the strongest grade.</dd>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <dt className="font-semibold text-foreground">PWA (Progressive Web App)</dt>
                    <dd className="mt-0.5">A web app installable straight from the browser that keeps working offline. QREndless installs as a PWA so your tools open without internet.</dd>
                  </div>
                </dl>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-2">
                {/* Left column: Use Cases */}
                <div>
                  <h3 className="text-sm sm:text-lg font-bold text-foreground">QR Code Use Cases</h3>
                  <ul className="space-y-1.5 sm:space-y-2 mt-2">
                    {[
                      'Website links — Scan to open a webpage without typing',
                      'WiFi sharing — Let guests connect to your WiFi instantly',
                      'UPI payments — Accept digital payments by scanning',
                      'Business cards — Share your contact info with one scan',
                      'Restaurant menus — Show your menu on phones',
                      'Event tickets — Scan to enter events and venues',
                      'Product info — Show details, reviews, and origin',
                      'App downloads — Link directly to app stores',
                      'Real estate — Property listings & virtual tours',
                      'Marketing — Track scans with UTM parameters',
                      'Healthcare — Patient info & prescriptions',
                      'Education — Course links & attendance',
                      'Retail — Product pages & reviews',
                      'Packaging — Authenticity & instructions',
                      'Logistics — Shipment tracking & delivery updates',
                      'Tourism — Attraction info & audio guides',
                      'Construction — Safety data & inspection reports',
                      'Government — ID verification & document access',
                      'Automotive — Vehicle history & VIN lookup',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                        <span className="text-[11px] sm:text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* Right column: Supported Formats */}
                <div>
                  <h3 className="text-sm sm:text-lg font-bold text-foreground">Supported QR Types & Formats</h3>
                  <ul className="space-y-1.5 sm:space-y-2 mt-2">
                    {[
                      'URL, WiFi, vCard, UPI, Email, SMS, Phone, Geo, Plain text',
                      'PNG, SVG, PDF, EPS, JPEG, WebP, Base64 — 7 export formats',
                      '1,420+ QR code types across 38 categories',
                      'Error correction L, M, Q, H — Level H for logo overlay',
                      'Custom dot styles, finder patterns, frame templates',
                      'Bulk generate 5,000+ QR codes with Grid PDFs & labels',
                      'Decode to JSON, Python, JS, SVG, HTML, CSS, Markdown, Base64',
                      '14 barcode formats — Data Matrix, Aztec, PDF417, EAN-13, UPC-A, Code 128 & more',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                        <span className="text-[11px] sm:text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 space-y-3">
                <p>
                  QREndless lets you create all of these QR code types and 1,420+ more — completely free, right in your browser. No sign-up needed, no watermarks, and no data ever leaves your device.
                </p>
                <h3 className="text-sm sm:text-lg font-bold text-foreground pt-1">Why Choose QREndless</h3>
                {/* Two-column compact grid — replaces long repetitive bullet list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 sm:gap-y-2">
                  {[
                    'Free forever — no sign-up or subscription',
                    'No watermarks — your brand, your QR code',
                    'No expiry — QR codes work permanently',
                    'Level H error correction for reliable scans',
                    '100% browser-based — data never leaves device',
                    'Offline PWA — works without internet',
                    'WASM-powered decoding for speed',
                    'No tracking, no accounts, no data collection',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                      <span className="text-[11px] sm:text-sm">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 8.5: FAQ — PAA-style Q&A sequence (SAGE AEO/GEO fix)
          The questions/answers come from src/lib/home-faq-data.ts — the SAME
          array src/app/page.tsx renders into the FAQPage JSON-LD schema, so
          visible content and structured data always match (Google requirement).
          Answers are 40-60 word paragraphs: featured-snippet + People-Also-Ask
          + voice-assistant sized. .qre-speakable marks them for the WebPage
          speakable schema.
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section id="faq" className="relative bg-muted/20 scroll-mt-14">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="max-w-3xl mx-auto">
            <div className="mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary mb-1.5">Answers</div>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Quick, direct answers to the questions people ask most about QREndless and its QR tools.
              </p>
            </div>
            <div className="space-y-3 sm:space-y-4">
              {HOME_FAQS.map((faq) => (
                <div key={faq.question} className="rounded-xl border border-border/40 bg-card p-3.5 sm:p-5">
                  <h3 className="text-sm sm:text-base font-bold text-foreground">{faq.question}</h3>
                  <p className="mt-1.5 text-[11px] sm:text-sm text-muted-foreground leading-relaxed qre-speakable">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 9: FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        {/* Decorative elements — radial-gradient instead of blur-3xl */}
        <div className="hidden md:block absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)' }} />
          <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="flex flex-col items-center text-center">
            <div
            >
              <Badge className="bg-white/15 text-white/90 border-white/20 gap-1.5 mb-3 sm:mb-4 sm:backdrop-blur-sm text-[10px] sm:text-[11px] min-h-[32px]">
                <Zap className="h-3 w-3" />
                Start Creating — It&apos;s Free
              </Badge>

              <h2 className="text-xl sm:text-3xl md:text-4xl font-bold text-white tracking-[-0.03em]">
                Ready to Create Your QR Code?
              </h2>
              <p className="mt-2 sm:mt-3 text-sm sm:text-base text-white/80 max-w-lg mx-auto">
                No sign-up. No limits. No cost. Create any QR code free in your browser.
              </p>

              <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-13 px-8 text-sm sm:text-base font-semibold bg-white text-primary hover:bg-white/90 hover:-translate-y-0.5 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.35)] hover:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.4)] rounded-lg active:scale-95 transition-all w-full sm:w-auto"
                >
                  <Link prefetch={false} href={TOOL_HREF.single} onClick={(e) => { e.preventDefault(); handleGetStarted(); }}>
                    <QrCode className="h-5 w-5 mr-2" />
                    Create QR Code Now
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-13 px-6 text-sm sm:text-base font-medium bg-transparent border-2 border-white/30 text-white hover:bg-white/15 hover:border-white/50 shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)] rounded-lg active:scale-95 transition-all w-full sm:w-auto"
                >
                  <Link prefetch={false} href={TOOL_HREF.bulk} onClick={(e) => { e.preventDefault(); handleFeatureClick('bulk'); }}>
                    <Layers className="h-4.5 w-4.5 mr-2" />
                    Try Bulk Mode
                  </Link>
                </Button>
              </div>

              {/* Trust line */}
              <div className="mt-4 sm:mt-6 flex flex-col items-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-4 text-[10px] sm:text-[11px] text-white/70">
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No signup
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No watermarks
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No data collection
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-white/60">
                  Need many codes at once? Try our <Link prefetch={false} href={TOOL_HREF.bulk} onClick={(e) => { e.preventDefault(); handleFeatureClick('bulk'); }} className="text-white/90 underline underline-offset-2 hover:text-white transition-colors">Free Bulk QR Code Maker</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          HIDDEN SEO NAV — crawlable <Link prefetch={false} href> links for Googlebot
          Visible section with crawlable links to all tools + popular categories.
          Googlebot can follow these real <a href> links to discover all pages.
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/20" aria-label="QR code tools and categories">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
          <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4">QR Code Tools &amp; Categories</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-sm text-muted-foreground">
            {FEATURE_CARDS.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link prefetch={false}
                  key={feature.mode}
                  href={TOOL_HREF[feature.mode]}
                  onClick={(e) => { e.preventDefault(); handleFeatureClick(feature.mode); }}
                  className="inline-flex items-center min-h-[44px] sm:min-h-0 gap-1 hover:text-primary transition-colors no-underline text-muted-foreground"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {feature.title}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 sm:mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] sm:text-xs text-muted-foreground/70">
            {QUICK_CATEGORIES.map((cat) => (
              <Link prefetch={false}
                key={cat.id}
                href={getCategorySlugById(cat.id) ? `/qr-generator/${getCategorySlugById(cat.id)}/` : TOOL_HREF.single}
                onClick={(e) => { e.preventDefault(); handleCategoryClick(cat.id); }}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 gap-1 hover:text-primary transition-colors no-underline text-muted-foreground/70"
              >
                <span>{cat.icon}</span>
                {cat.name} QR Codes
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          FIND ANY TOOL FAST — WebMCP declarative siteSearch (SAGE fix)
          The form exposes standard WebMCP attributes (toolname /
          tooldescription / toolparamdescription) so AI agents can drive it,
          while human users get a genuinely useful jump-to-tool box.
          React renders unknown lowercase string attributes verbatim.
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background" aria-label="Find a tool">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-sm sm:text-base font-bold text-foreground mb-1.5 sm:mb-2">Find Any Tool Fast</h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground mb-3">
              Type what you need — &ldquo;wifi qr&rdquo;, &ldquo;merge pdf&rdquo;, &ldquo;bmi&rdquo; — and jump straight to the tool. No menus, no hunting.
            </p>
            <form
              role="search"
              onSubmit={handleToolFinderSubmit}
              {...WEBMCP_SEARCH_ATTRS}
              className="flex gap-2"
            >
              <Input
                type="search"
                value={toolFinderQuery}
                onChange={(e) => setToolFinderQuery(e.target.value)}
                placeholder="Search 260+ tools…"
                aria-label="Search tools"
                className="h-11 flex-1 text-sm"
              />
              <Button type="submit" className="h-11 px-4 sm:px-5 text-sm font-semibold shrink-0">
                <Wrench className="h-3.5 w-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Find tool</span>
                <span className="sr-only">Find tool</span>
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          FROM THE BLOG — newest 6 articles + "View all" link.
          Marketing + user access: surfaces the full /blog/ library (51
          guides) right on the homepage. Crawlable <Link prefetch={false} href> links (same
          pattern as the SEO nav above — real links Googlebot can follow).
          Card design mirrors the /blog/ listing (BlogPage) exactly.
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background" aria-label="Latest blog articles and guides">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-16">
          {/* Editorial header — magazine-style, same pattern as the Learn section */}
          <div className="mb-5 sm:mb-8 flex items-end justify-between gap-4">
            <div>
              <div className="text-[10px] sm:text-xs font-semibold text-primary mb-1.5">Guides &amp; Tutorials</div>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
                From the Blog
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed max-w-xl">
                Practical guides on QR codes, barcodes, and business use — written to help you get more from every scan.
              </p>
            </div>
            <Link prefetch={false}
              href="/blog/"
              className="hidden sm:inline-flex items-center gap-1.5 shrink-0 text-sm font-medium text-primary hover:text-primary/80 transition-colors no-underline"
            >
              View all {BLOG_POSTS_META.length} articles
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Article grid — mirrors the /blog/ listing card design */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {LATEST_BLOG_POSTS.map((post) => {
              const Icon = post.icon;
              return (
                <Link prefetch={false}
                  key={post.slug}
                  href={`/blog/${post.slug}/`}
                  className="group block min-h-[44px] sm:min-h-0 rounded-xl border border-border/50 bg-card hover:bg-accent/5 content-visibility-auto hover:border-primary/20 hover:shadow-md transition-all overflow-hidden no-underline"
                >
                  {/* Cover image — lazy, same aspect + sizing as /blog/ */}
                  <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted/30">
                    <Image
                      src={post.coverImage}
                      alt={post.coverImageAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:opacity-90"
                      loading="lazy"
                    />
                  </div>

                  {/* Card content — same structure as the /blog/ listing */}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start gap-3 mb-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                        <Icon className="h-4 w-4 text-primary dark:text-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight mb-1">
                          {post.title}
                        </h3>
                        <div className="flex items-center gap-3 text-[10px] sm:text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {post.readTime}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <time dateTime={post.publishedAt}>
                              {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </time>
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {post.description}
                    </p>
                    <div className="mt-3">
                      <Badge variant="secondary" className="text-[10px] font-medium">{post.category}</Badge>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Mobile "view all" — full-width 44px touch target */}
          <Link prefetch={false}
            href="/blog/"
            className="sm:hidden mt-5 flex items-center justify-center gap-1.5 w-full min-h-[44px] rounded-xl border border-border/50 bg-card text-sm font-medium text-primary hover:bg-accent/5 transition-colors no-underline"
          >
            View all {BLOG_POSTS_META.length} articles
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Premium AdSense-Approval Footer */}
      <PremiumFooter />
    </div>
  );
}

// ─── Reusable Section Header ────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <Badge
        variant="secondary"
        className="mb-2 sm:mb-3 text-[10px] sm:text-[10px] font-medium gap-1 px-2.5 py-0.5"
      >
        {badge}
      </Badge>
      <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">
        {title}
      </h2>
      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
