'use client';

/**
 * BCardLandingPage — Smart Digital Business Card & Bio-Link QR Studio
 *
 * ARCHITECTURE NOTES:
 * - This is a SINGLE digital business card with social links, NOT a multi-link
 *   Linktree-style landing page. Each social platform gets one icon link.
 * - The QR code encodes the entire card as a data:text/html;base64 URI.
 *   It is self-contained and works offline without any server.
 * - Web NFC API is NOT implemented. The vCard (.vcf) export serves as the
 *   physical sharing alternative (NFC tag writers, email, Airdrop, Bluetooth).
 * - QR capacity is limited to ~2,953 bytes (version 40, EC level M).
 *   The Minimal theme produces the smallest HTML output.
 */

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import * as QRCode from 'qrcode-generator';
import { useBCardStore, type BCardData } from '@/lib/bcard-store';
import { getTemplate, getTemplatesByCategory, TEMPLATE_CATEGORIES, type TemplateConfig } from '@/lib/bcard-templates';

import { useInViewViewport } from '@/lib/scroll-root-context';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  User,
  Phone,
  Globe,
  Camera,
  Link2,
  Plus,
  Trash2,
  Palette,
  QrCode,
  Download,
  Copy,
  Eye,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Smartphone,
  Share2,
  Shield,
  Zap,
  Layers,
  Linkedin,
  Twitter,
  Github,
  Instagram,
  Facebook,
  Youtube,
  FileDown,
  Wand2,
  MonitorSmartphone,
} from 'lucide-react';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── Constants ────────────────────────────────────────────────────────────────

const QR_MAX_BYTES = 2953;
const DATA_URI_PREFIX = 'data:text/html;charset=utf-8;base64,';

/**
 * Generate a vCard 3.0 string from BCardData.
 * Standard format: https://datatracker.ietf.org/doc/html/rfc2426
 * NOTE: Web NFC API is not implemented in this tool. The vCard (.vcf) export
 * serves as the physical sharing alternative — users can beam the .vcf file
 * via NFC tag writers, email attachments, or Airdrop/Bluetooth.
 */

/** Escape vCard values per RFC 2426: backslashes, semicolons, commas, newlines */
function escapeVCard(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Fold a vCard line per RFC 2426 §5: any line exceeding 75 octets (bytes)
 * must be split, with continuation lines starting with a space.
 * CRLF (\r\n) is the line separator per RFC 2426 §2.
 */
function foldVCardLine(line: string): string {
  const MAX_OCTETS = 75;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(line);
  if (bytes.length <= MAX_OCTETS) return line;

  const chunks: string[] = [];
  let offset = 0;
  while (offset < bytes.length) {
    const end = offset === 0 ? MAX_OCTETS : MAX_OCTETS - 1; // continuation lines: " " + up to 74 octets
    const slice = bytes.slice(offset, offset + end);
    chunks.push(new TextDecoder().decode(slice));
    offset += end;
  }
  return chunks.join('\r\n ');
}

function generateVCard(data: BCardData): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  // FN is REQUIRED per RFC 2426 §3.1.1 — always emit it
  lines.push(`FN:${escapeVCard(data.fullName || 'Unknown')}`);
  if (data.fullName) {
    // N: LastName;FirstName;Middle;Prefix;Suffix — best-effort split
    const parts = data.fullName.trim().split(/\s+/);
    const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
    const firstName = parts[0] || '';
    lines.push(`N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`);
  }
  if (data.jobTitle) lines.push(`TITLE:${escapeVCard(data.jobTitle)}`);
  if (data.company) lines.push(`ORG:${escapeVCard(data.company)}`);
  if (data.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(data.phone)}`);
  if (data.email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(data.email)}`);
  if (data.website) lines.push(`URL:${escapeVCard(data.website)}`);
  if (data.bio) lines.push(`NOTE:${escapeVCard(data.bio)}`);
  if (data.photoUrl) lines.push(`PHOTO;VALUE=URI:${escapeVCard(data.photoUrl)}`);
  for (const sl of data.socialLinks) {
    if (sl.url) {
      const type = sl.platform.toUpperCase();
      lines.push(`X-SOCIALPROFILE;TYPE=${type}:${escapeVCard(sl.url)}`);
    }
  }
  lines.push('END:VCARD');
  // RFC 2426 §2: CRLF line endings; §5: line folding at 75 octets
  return lines.map(foldVCardLine).join('\r\n');
}

function downloadVCard(data: BCardData) {
  const vcf = generateVCard(data);
  const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  // Preserve Unicode in filename — modern browsers support it
  a.download = `${(data.fullName || 'contact').replace(/[^\p{L}\p{N}-]/gu, '_')}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
const THEMES: Array<{ id: BCardData['theme']; label: string; desc: string }> = [
  { id: 'modern', label: 'Modern', desc: 'Clean white with accent header' },
  { id: 'gradient', label: 'Gradient', desc: 'Gradient bg, white text' },
  { id: 'minimal', label: 'Minimal', desc: 'Black on white, thin accent line' },
  { id: 'dark', label: 'Dark', desc: 'Dark bg, light text, accent pops' },
];

const ACCENT_COLORS = [
  '#2224d4', '#6366f1', '#3b82f6', '#8b5cf6', '#ec4899',
  '#f59e0b', '#ef4444', '#06b6d4', '#f97316', '#84cc16',
];

const PLATFORMS = [
  { value: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { value: 'twitter', label: 'X / Twitter', icon: Twitter },
  { value: 'github', label: 'GitHub', icon: Github },
  { value: 'instagram', label: 'Instagram', icon: Instagram },
  { value: 'facebook', label: 'Facebook', icon: Facebook },
  { value: 'youtube', label: 'YouTube', icon: Youtube },
  { value: 'website', label: 'Website', icon: Globe },
] as const;

// Compact Unicode icons for the HTML card — saves ~2,400 bytes vs inline SVGs
// This ensures the QR code fits within the 2,953 byte limit even with all fields filled.
const CARD_ICONS: Record<string, string> = {
  phone: '📞',
  email: '✉️',
  web: '🌐',
  linkedin: '💼',
  twitter: '🐦',
  github: '💻',
  instagram: '📷',
  facebook: '📘',
  youtube: '▶️',
  website: '🔗',
};

// ─── Compact HTML Generator ──────────────────────────────────────────────────

/** HTML-escape a string for safe insertion into HTML content/attributes. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Validate URL scheme — blocks dangerous protocols for safety. */
function sanitizeUrl(url: string): string {
  const trimmed = url.trim().toLowerCase();
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('vbscript:') ||
    trimmed.startsWith('file:')
  ) return '#';
  return url;
}

/** Relative luminance of a hex color per WCAG 2.1 */
function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

/** WCAG 2.1 contrast ratio between two hex colors */
function contrastRatio(hex1: string, hex2: string): number {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Check if accent color has too-low contrast for a given theme */
function hasLowContrast(theme: BCardData['theme'], accentColor: string): boolean {
  if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) return false;
  if (theme === 'dark') {
    // Dark theme: accent color is used for name text on #151730 background
    return contrastRatio(accentColor, '#151730') < 3;
  }
  if (theme === 'modern') {
    // Modern theme: accent is the header background — white text must be readable
    return contrastRatio(accentColor, '#ffffff') < 3;
  }
  if (theme === 'minimal') {
    // Minimal theme: accent is the 3px top border on #ffffff background
    return contrastRatio(accentColor, '#ffffff') < 1.5;
  }
  if (theme === 'gradient') {
    // Gradient theme: accent is the gradient start (end is #4338ca)
    // If accent is identical or very close to #4338ca, gradient becomes invisible
    return contrastRatio(accentColor, '#4338ca') < 1.2;
  }
  return false;
}

/** Minify HTML: strip unnecessary whitespace, newlines, and comments for QR capacity */
function minifyHTML(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')        // Remove comments
    .replace(/\n\s*/g, '')                  // Remove newlines + leading whitespace
    .replace(/\s{2,}/g, ' ')                // Collapse multiple spaces to one
    .replace(/>\s+</g, '><')                // Remove whitespace between tags
    .trim();
}

function generateCompactHTML(data: BCardData): string {
  const { fullName, jobTitle, company, phone, email, website, bio, photoUrl, socialLinks, theme, accentColor, templateId } = data;
  const tpl = getTemplate(templateId) ?? getTemplate('silicon-valley')!;

  // Escape each field EXACTLY ONCE for HTML content
  const n = escapeHtml(fullName);
  const p = escapeHtml(phone);
  const e = escapeHtml(email);
  const w = escapeHtml(website);
  const b = escapeHtml(bio);
  const ac = accentColor;

  // Photo shape from template config
  const photoRadius = tpl.photoShape === 'circle' ? '50%' : tpl.photoShape === 'rounded-square' ? '8px' : '0';
  const ph = photoUrl ? `<img src="${escapeHtml(sanitizeUrl(photoUrl))}" style="width:72px;height:72px;border-radius:${photoRadius};object-fit:cover;margin:0 auto 8px">` : '';

  // Build contact links (compact) — sanitize URLs for safety
  const contactLinks: string[] = [];
  if (p) contactLinks.push(`<a href="tel:${p}" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:4px">${CARD_ICONS.phone} ${p}</a>`);
  if (e) contactLinks.push(`<a href="mailto:${e}" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:4px">${CARD_ICONS.email} ${e}</a>`);
  if (w) contactLinks.push(`<a href="${escapeHtml(sanitizeUrl(website))}" target="_blank" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:4px">${CARD_ICONS.web} ${w}</a>`);
  const alignStyle = tpl.layout === 'left-aligned' ? 'text-align:left' : 'text-align:center';
  const contactsHtml = contactLinks.length ? `<div style="display:flex;flex-direction:column;gap:6px;font-size:13px;${alignStyle}">${contactLinks.join('')}</div>` : '';

  // Build social icons row — sanitize URLs
  const socialItems: string[] = [];
  for (const sl of socialLinks) {
    if (!sl.url) continue;
    const icon = CARD_ICONS[sl.platform] || CARD_ICONS.website;
    socialItems.push(`<a href="${escapeHtml(sanitizeUrl(sl.url))}" target="_blank" style="color:inherit">${icon}</a>`);
  }
  const socialJustify = tpl.layout === 'left-aligned' ? 'justify-content:flex-start' : 'justify-content:center';
  const socialHtml = socialItems.length ? `<div style="display:flex;gap:12px;${socialJustify};margin-top:10px">${socialItems.join('')}</div>` : '';

  // Title + company line — build from RAW values, escape ONCE
  const titleParts = [jobTitle, company].filter(Boolean);
  const titleLine = titleParts.length ? escapeHtml(titleParts.join(' · ')) : '';

  // Bio
  const bioHtml = b ? `<div style="font-size:12px;opacity:.7;margin-top:8px;line-height:1.4">${b}</div>` : '';

  // Template-driven CSS variables
  const font = tpl.fontPairing;
  const pad = tpl.padding;
  const radius = tpl.cardRadius;
  const borderCSS = tpl.borderStyle !== 'none' ? `border:${tpl.borderWidth}px ${tpl.borderStyle} ${ac}` : '';
  const overflowCSS = radius > 0 ? 'overflow:hidden' : '';
  const shadowCSS = radius > 0 ? 'box-shadow:0 2px 12px rgba(0,0,0,.1)' : '';

  // Layout: name + title block
  const nameBlock = `<div style="font-size:18px;font-weight:700">${n || 'Your Name'}</div>`;
  const titleBlock = titleLine ? `<div style="font-size:13px;opacity:.85">${titleLine}</div>` : '';

  // Theme + layout specific HTML generation
  let cardInner = '';

  if (theme === 'modern') {
    // Modern: accent header + white body
    const headerAlign = tpl.layout === 'left-aligned' ? 'text-align:left' : 'text-align:center';
    if (tpl.layout === 'split-header') {
      cardInner = `<div style="background:${ac};padding:${pad}px;${headerAlign};color:#fff;flex:1">${ph}${nameBlock}${titleBlock}</div><div style="padding:${pad}px;${alignStyle}">${contactsHtml}${bioHtml}${socialHtml}</div>`;
    } else {
      cardInner = `<div style="background:${ac};padding:${pad}px;${headerAlign};color:#fff">${ph}${nameBlock}${titleBlock}</div><div style="padding:${pad}px;${alignStyle}">${contactsHtml}${bioHtml}${socialHtml}</div>`;
    }
  } else if (theme === 'gradient') {
    // Gradient: accent→#4338ca gradient background
    const bg = tpl.useGradient ? `background:linear-gradient(135deg,${ac},#4338ca)` : `background:${ac}`;
    const textAlign = tpl.layout === 'left-aligned' ? 'text-align:left' : 'text-align:center';
    if (tpl.layout === 'split-header') {
      cardInner = `${ph}${nameBlock}${titleBlock}${bioHtml}<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.2)">${contactsHtml}</div>${socialHtml}`;
      return minifyHTML(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:${font};display:flex;justify-content:center;align-items:center;min-height:100vh;padding:16px}a{transition:opacity .2s}a:hover{opacity:.7}</style></head><body><div style="${bg};border-radius:${radius}px;${overflowCSS};max-width:320px;width:100%;color:#fff;padding:${pad}px;${textAlign};${shadowCSS};${borderCSS}">${cardInner}</div></body></html>`);
    }
    cardInner = `${ph}${nameBlock}${titleBlock}${bioHtml}<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.2)">${contactsHtml}</div>${socialHtml}`;
    return minifyHTML(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:${font};display:flex;justify-content:center;align-items:center;min-height:100vh;padding:16px}a{transition:opacity .2s}a:hover{opacity:.7}</style></head><body><div style="${bg};border-radius:${radius}px;${overflowCSS};max-width:320px;width:100%;color:#fff;padding:${pad}px;${textAlign};${shadowCSS};${borderCSS}">${cardInner}</div></body></html>`);
  } else if (theme === 'minimal') {
    // Minimal: white bg, accent border-top, no shadow
    const textAlign = tpl.layout === 'left-aligned' ? 'text-align:left' : 'text-align:center';
    cardInner = `${ph}${nameBlock}${titleBlock}${bioHtml}${contactsHtml}${socialHtml}`;
    return minifyHTML(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:${font};background:#fff;display:flex;justify-content:center;align-items:center;min-height:100vh;padding:16px}a{transition:opacity .2s}a:hover{opacity:.7}</style></head><body><div style="max-width:320px;width:100%;${textAlign};padding:${pad}px;border-top:3px solid ${ac};${borderCSS}">${cardInner}</div></body></html>`);
  } else if (theme === 'dark') {
    // Dark: deep navy bg, accent for name
    const textAlign = tpl.layout === 'left-aligned' ? 'text-align:left' : 'text-align:center';
    const darkNameBlock = `<div style="font-size:18px;font-weight:700;color:${ac}">${n || 'Your Name'}</div>`;
    if (tpl.layout === 'split-header') {
      cardInner = `${ph}${darkNameBlock}${titleBlock}${bioHtml}<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)">${contactsHtml}</div>${socialHtml}`;
    } else {
      cardInner = `${ph}${darkNameBlock}${titleBlock}${bioHtml}<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)">${contactsHtml}</div>${socialHtml}`;
    }
    return minifyHTML(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:${font};background:#0d0f22;display:flex;justify-content:center;align-items:center;min-height:100vh;padding:16px}a{transition:opacity .2s}a:hover{opacity:.7}</style></head><body><div style="background:#151730;border-radius:${radius}px;${overflowCSS};max-width:320px;width:100%;color:#e0e0e0;padding:${pad}px;${textAlign};${shadowCSS};${borderCSS}">${cardInner}</div></body></html>`);
  }

  // Fallback: modern theme with template-driven styles
  return minifyHTML(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:${font};background:#f8f9ff;display:flex;justify-content:center;align-items:center;min-height:100vh;padding:16px}a{transition:opacity .2s}a:hover{opacity:.7}</style></head><body><div style="background:#fff;border-radius:${radius}px;${overflowCSS};max-width:320px;width:100%;${shadowCSS};${borderCSS}">${cardInner}</div></body></html>`);
}

// ─── QR Code Canvas Renderer ─────────────────────────────────────────────────

function generateQRCanvas(
  text: string,
  canvas: HTMLCanvasElement,
  options: { fgColor?: string; bgColor?: string; ecLevel?: string; margin?: number; size?: number } = {}
): boolean {
  if (!text) return false;
  const { fgColor = '#000000', bgColor = '#ffffff', ecLevel = 'M', margin = 2, size = 256 } = options;
  try {
    const qr = QRCode(0, ecLevel as 'L' | 'M' | 'Q' | 'H');
    qr.addData(text);
    qr.make();
    const moduleCount = qr.getModuleCount();
    const cellSize = Math.floor((size - margin * 2) / moduleCount);
    const actualSize = cellSize * moduleCount + margin * 2;
    canvas.width = actualSize;
    canvas.height = actualSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, actualSize, actualSize);
    ctx.fillStyle = fgColor;
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (qr.isDark(row, col)) {
          ctx.fillRect(margin + col * cellSize, margin + row * cellSize, cellSize, cellSize);
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge variant="outline" className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}>
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── Platform Icon Helper ────────────────────────────────────────────────────

function PlatformIcon({ platform, className }: { platform: string; className?: string }) {
  const found = PLATFORMS.find((p) => p.value === platform);
  if (found) {
    const Icon = found.icon;
    return <Icon className={className || 'h-4 w-4'} />;
  }
  return <Globe className={className || 'h-4 w-4'} />;
}

// ─── JSON-LD Schemas ─────────────────────────────────────────────────────────

function JsonLdSchemas() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is a digital business card QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A digital business card QR code encodes your complete contact information and styling into a QR code. When someone scans it with their phone camera, a beautifully designed digital business card opens directly in their mobile browser — no app install needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does the QR code contain a full business card?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The QR code encodes the entire HTML page as a data URI. When scanned, the phone opens the data URI in its browser, rendering the business card instantly. The HTML is kept extremely compact to fit within QR code capacity limits.',
        },
      },
      {
        '@type': 'Question',
        name: 'What social media platforms are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can add links to LinkedIn, X (Twitter), GitHub, Instagram, Facebook, YouTube, and custom websites. Each platform gets its own recognizable icon on the digital card.',
        },
      },
      {
        '@type': 'Question',
        name: 'Why does my QR code show a "data too large" warning?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'QR codes have a maximum data capacity (~2,953 bytes). If your business card HTML exceeds this, the QR cannot be generated. To fix this, shorten your bio, use fewer social links, or switch to the Minimal theme which uses the least HTML.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I customize the look of my digital business card?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! Choose from 4 professional themes — Modern, Gradient, Minimal, and Dark — and 10 accent colors. The live preview updates in real-time as you customize.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is my data stored on a server?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. All processing happens locally in your browser. Your business card data is auto-saved to your browser storage only. The QR code is generated entirely client-side — nothing is sent to any server.',
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
    </>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function BCardLandingPage() {
  const { cardData, setCardData, addSocialLink, removeSocialLink, updateSocialLink, resetCard } = useBCardStore();

  const [qrGenerated, setQrGenerated] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('form');
  const [_selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [templateCategory, setTemplateCategory] = useState<string>('All');

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const qrDownloadCanvasRef = useRef<HTMLCanvasElement>(null);

  // Generate the compact HTML
  const htmlContent = useMemo(() => generateCompactHTML(cardData), [cardData]);

  // Generate data URI (pure computation, no side effects)
  const dataUri = useMemo(() => {
    try {
      const base64 = typeof btoa !== 'undefined'
        ? btoa(unescape(encodeURIComponent(htmlContent)))
        : Buffer.from(htmlContent, 'utf-8').toString('base64');
      return DATA_URI_PREFIX + base64;
    } catch {
      return '';
    }
  }, [htmlContent]);

  // Derived values from dataUri
  const dataUriSize = dataUri.length;
  const dataTooLarge = dataUriSize > QR_MAX_BYTES || !dataUri;

  // Generate QR on canvas
  const generateQR = useCallback(() => {
    if (dataTooLarge || !dataUri || !qrCanvasRef.current) return;
    const success = generateQRCanvas(dataUri, qrCanvasRef.current, {
      size: 256,
      margin: 2,
      ecLevel: 'M',
    });
    // Also generate a high-res version for download
    if (success && qrDownloadCanvasRef.current) {
      generateQRCanvas(dataUri, qrDownloadCanvasRef.current, {
        size: 1024,
        margin: 4,
        ecLevel: 'M',
      });
    }
    setQrGenerated(success);
  }, [dataUri, dataTooLarge]);

  // Auto-generate QR when data changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!dataTooLarge && dataUri) {
        generateQR();
      } else {
        setQrGenerated(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [dataUri, dataTooLarge, generateQR]);

  // Download QR as PNG
  const downloadQR = useCallback(() => {
    const canvas = qrDownloadCanvasRef.current || qrCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `bcard-${cardData.fullName || 'qr'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [cardData.fullName]);

  // Copy QR to clipboard
  const copyQR = useCallback(async () => {
    const canvas = qrDownloadCanvasRef.current || qrCanvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (blob) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      }
    } catch {
      // Fallback: copy data URI text
      try {
        await navigator.clipboard.writeText(dataUri);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch {
        // Silently fail
      }
    }
  }, [dataUri]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <JsonLdSchemas />

      {/* ─── Hero Section ──────────────────────────────────────────────── */}
      <SectionWrapper className="pt-8 sm:pt-12">
        <div className="text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={useInViewViewport({ once: true })} variants={fadeUp}>
            <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-primary/10 text-primary dark:bg-primary/20">
              <Sparkles className="h-3 w-3 mr-1" />
              Smart Digital Business Card
            </Badge>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground mb-4">
              Business Card & Bio-Link
              <br />
              <span className="text-primary">QR Studio</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed mb-6">
              Create a stunning digital business card, encode it into a QR code, and share it instantly.
              When scanned, your card opens beautifully in any mobile browser — no app needed.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => setActiveTab('form')} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <User className="h-4 w-4 mr-2" />
                Start Building
              </Button>
              <Button variant="outline" onClick={() => setActiveTab('preview')}>
                <Eye className="h-4 w-4 mr-2" />
                Live Preview
              </Button>
            </div>
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ─── Main Content ──────────────────────────────────────────────── */}
      <SectionWrapper>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="form" className="text-xs sm:text-sm">
              <User className="h-3.5 w-3.5 mr-1.5 hidden sm:inline" />
              Card Details
            </TabsTrigger>
            <TabsTrigger value="preview" className="text-xs sm:text-sm">
              <Eye className="h-3.5 w-3.5 mr-1.5 hidden sm:inline" />
              Live Preview
            </TabsTrigger>
            <TabsTrigger value="qr" className="text-xs sm:text-sm">
              <QrCode className="h-3.5 w-3.5 mr-1.5 hidden sm:inline" />
              QR Code
            </TabsTrigger>
          </TabsList>

          {/* ─── Form Tab ─────────────────────────────────────────────── */}
          <TabsContent value="form" className="space-y-6">
            {/* Template Gallery — 50 Premium Designs */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <Wand2 className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Choose a Template</h3>
                  <Badge variant="outline" className="text-[10px] border-0 bg-primary/10 text-primary dark:bg-primary/20 ml-auto">
                    50 designs
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground -mt-1">Pick a style, then customize anything. Your data stays private.</p>

                {/* Category filter row */}
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setTemplateCategory(cat)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        templateCategory === cat
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Template grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-[360px] overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
                  {getTemplatesByCategory(templateCategory).map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        setCardData({ templateId: tpl.id });
                        setSelectedPreset(tpl.id);
                      }}
                      className={`relative group rounded-xl border-2 p-2 text-left transition-all ${
                        cardData.templateId === tpl.id
                          ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-sm'
                          : 'border-border hover:border-primary/40 hover:shadow-sm'
                      }`}
                    >
                      {/* Mini live preview */}
                      <div className="mb-1.5 rounded-lg overflow-hidden">
                        <TemplateMiniPreview templateConfig={tpl} accentColor={cardData.accentColor} />
                      </div>
                      <div className="text-[11px] font-semibold text-foreground leading-tight line-clamp-1">{tpl.name}</div>
                      <div className="text-[9px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">{tpl.category}</div>
                      {cardData.templateId === tpl.id && (
                        <CheckCircle2 className="absolute top-1.5 right-1.5 h-3 w-3 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Personal Info */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Personal Information</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-xs font-medium">Full Name</Label>
                    <Input
                      id="fullName"
                      placeholder="Jane Doe"
                      value={cardData.fullName}
                      onChange={(e) => setCardData({ fullName: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle" className="text-xs font-medium">Job Title</Label>
                    <Input
                      id="jobTitle"
                      placeholder="Product Designer"
                      value={cardData.jobTitle}
                      onChange={(e) => setCardData({ jobTitle: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company" className="text-xs font-medium">Company</Label>
                    <Input
                      id="company"
                      placeholder="Acme Inc."
                      value={cardData.company}
                      onChange={(e) => setCardData({ company: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="photoUrl" className="text-xs font-medium">
                      <Camera className="h-3 w-3 inline mr-1" />
                      Photo URL
                    </Label>
                    <Input
                      id="photoUrl"
                      placeholder="https://example.com/photo.jpg (direct image URL)"
                      value={cardData.photoUrl}
                      onChange={(e) => setCardData({ photoUrl: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact Info */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Contact Information</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-xs font-medium">Phone</Label>
                    <Input
                      id="phone"
                      placeholder="+1 555-123-4567"
                      value={cardData.phone}
                      onChange={(e) => setCardData({ phone: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-xs font-medium">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="jane@acme.com"
                      value={cardData.email}
                      onChange={(e) => setCardData({ email: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="website" className="text-xs font-medium">Website</Label>
                    <Input
                      id="website"
                      placeholder="https://janedoe.com"
                      value={cardData.website}
                      onChange={(e) => setCardData({ website: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-xs font-medium">Bio / Tagline</Label>
                  <Textarea
                    id="bio"
                    placeholder="Designing products that people love..."
                    value={cardData.bio}
                    onChange={(e) => setCardData({ bio: e.target.value })}
                    className="text-sm min-h-[60px]"
                    maxLength={120}
                  />
                  <p className="text-xs text-muted-foreground">{cardData.bio.length}/120 chars — keep it short to fit in QR</p>
                </div>
              </CardContent>
            </Card>

            {/* Social Links */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Social Links</h3>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addSocialLink}
                    disabled={cardData.socialLinks.length >= 5}
                    className="text-xs"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Max 5 links to keep QR scannable</p>
                <div className="space-y-3">
                  {cardData.socialLinks.map((link, idx) => (
                    <div key={idx} className="flex items-end gap-2">
                      <div className="w-36 sm:w-40 shrink-0 space-y-1">
                        <Label className="text-xs font-medium">Platform</Label>
                        <Select
                          value={link.platform}
                          onValueChange={(val) => updateSocialLink(idx, { platform: val })}
                        >
                          <SelectTrigger className="text-sm h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PLATFORMS.map((p) => (
                              <SelectItem key={p.value} value={p.value} className="text-sm">
                                <span className="flex items-center gap-2">
                                  <PlatformIcon platform={p.value} className="h-3.5 w-3.5" />
                                  {p.label}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs font-medium">URL</Label>
                        <Input
                          placeholder="https://..."
                          value={link.url}
                          onChange={(e) => updateSocialLink(idx, { url: e.target.value })}
                          className="text-sm h-9"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeSocialLink(idx)}
                        disabled={cardData.socialLinks.length <= 1}
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Theme & Color */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Palette className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Theme & Colors</h3>
                </div>

                {/* Theme selector */}
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Card Theme</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {THEMES.map((th) => (
                      <button
                        key={th.id}
                        onClick={() => setCardData({ theme: th.id })}
                        className={`relative rounded-lg border-2 p-3 text-left transition-all ${
                          cardData.theme === th.id
                            ? 'border-primary bg-primary/5 dark:bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        {/* Mini preview */}
                        <div className="mb-2 rounded overflow-hidden">
                          <ThemeMiniPreview theme={th.id} accentColor={cardData.accentColor} templateId={cardData.templateId} />
                        </div>
                        <div className="text-xs font-semibold text-foreground">{th.label}</div>
                        <div className="text-[10px] text-muted-foreground">{th.desc}</div>
                        {cardData.theme === th.id && (
                          <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accent color */}
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Accent Color</Label>
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setCardData({ accentColor: color })}
                        className={`h-8 w-8 rounded-full transition-all ${
                          cardData.accentColor === color
                            ? 'ring-2 ring-offset-2 ring-primary scale-110'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Select color ${color}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Label htmlFor="customColor" className="text-xs font-medium shrink-0">Custom:</Label>
                    <Input
                      id="customColor"
                      type="color"
                      value={cardData.accentColor}
                      onChange={(e) => setCardData({ accentColor: e.target.value })}
                      className="h-8 w-12 p-1 cursor-pointer"
                    />
                    <span className="text-xs text-muted-foreground">{cardData.accentColor}</span>
                  </div>
                  {hasLowContrast(cardData.theme, cardData.accentColor) && (
                    <div className="flex items-start gap-2 p-2 rounded-lg bg-destructive/10 dark:bg-destructive/20 border border-destructive/30">
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" />
                      <p className="text-xs text-destructive">
                        Accent color is too dark for this theme. The card text may be unreadable. Please choose a lighter color.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              <Button onClick={() => setActiveTab('preview')} variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Preview Card
              </Button>
              <Button
                onClick={() => setActiveTab('qr')}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                disabled={dataTooLarge}
              >
                <QrCode className="h-4 w-4 mr-2" />
                Generate QR
              </Button>
              <Button onClick={resetCard} variant="ghost" className="text-muted-foreground">
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset
              </Button>
            </div>
          </TabsContent>

          {/* ─── Preview Tab ──────────────────────────────────────────── */}
          <TabsContent value="preview" className="space-y-6">
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Eye className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Live Preview</h3>
                  </div>
                  <Badge variant="outline" className="text-xs border-0 bg-primary/10 text-primary dark:bg-primary/20">
                    {cardData.theme} theme
                  </Badge>
                </div>
                <div className="flex justify-center">
                  {/* Premium Phone Mockup */}
                  <div className="relative">
                    {/* Phone bezel */}
                    <div className="relative bg-gray-900 dark:bg-gray-950 rounded-[2.5rem] p-3 shadow-2xl shadow-black/20 border border-gray-700/30">
                      {/* Notch */}
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-gray-900 dark:bg-gray-950 rounded-b-2xl z-10 flex items-center justify-center">
                        <div className="w-12 h-2 bg-gray-800 rounded-full" />
                      </div>
                      {/* Screen */}
                      <div
                        className="w-[280px] sm:w-[320px] bg-white rounded-[1.75rem] overflow-hidden"
                        style={{ minHeight: 420 }}
                      >
                        <iframe
                          srcDoc={htmlContent}
                          title="Business Card Preview"
                          className="w-full border-0"
                          style={{ height: 420, pointerEvents: 'none' }}
                          sandbox="allow-same-origin"
                        />
                      </div>
                      {/* Home indicator */}
                      <div className="flex justify-center mt-2">
                        <div className="w-24 h-1 bg-gray-600 rounded-full" />
                      </div>
                    </div>
                    {/* Device label */}
                    <div className="flex items-center justify-center gap-1.5 mt-3 text-[10px] text-muted-foreground">
                      <MonitorSmartphone className="h-3 w-3" />
                      <span>Live preview — scans open exactly like this</span>
                    </div>
                  </div>
                </div>
                <div className="flex justify-center mt-4">
                  <Button onClick={() => setActiveTab('qr')} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={dataTooLarge}>
                    <QrCode className="h-4 w-4 mr-2" />
                    Generate QR Code
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick edit section */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-foreground">Quick Edit</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Name</Label>
                    <Input value={cardData.fullName} onChange={(e) => setCardData({ fullName: e.target.value })} className="text-sm h-8" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Title</Label>
                    <Input value={cardData.jobTitle} onChange={(e) => setCardData({ jobTitle: e.target.value })} className="text-sm h-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ─── QR Tab ──────────────────────────────────────────────── */}
          <TabsContent value="qr" className="space-y-6">
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <QrCode className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Your Business Card QR</h3>
                </div>

                {/* Size warning */}
                {dataTooLarge && (
                  <div className="mb-4 p-3 rounded-lg bg-destructive/10 dark:bg-destructive/20 border border-destructive/30">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-destructive">
                          Data too large for QR code
                        </p>
                        <p className="text-xs text-destructive/80 mt-1">
                          Your card HTML is {dataUriSize.toLocaleString()} bytes (max {QR_MAX_BYTES.toLocaleString()}).
                          Please shorten your bio, remove social links, or switch to the Minimal theme to reduce size.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* QR Display */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative bg-white p-4 rounded-xl shadow-md">
                    <canvas
                      ref={qrCanvasRef}
                      width={256}
                      height={256}
                      className="block"
                      style={{ width: 256, height: 256, imageRendering: 'pixelated' }}
                    />
                    {!qrGenerated && !dataTooLarge && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl">
                        <p className="text-sm text-muted-foreground">Generating QR...</p>
                      </div>
                    )}
                    {dataTooLarge && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl">
                        <QrCode className="h-12 w-12 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>

                  {/* Hidden high-res canvas for download */}
                  <canvas ref={qrDownloadCanvasRef} className="hidden" />

                  {/* Size info */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {dataUriSize.toLocaleString()} / {QR_MAX_BYTES.toLocaleString()} bytes
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {Math.round((dataUriSize / QR_MAX_BYTES) * 100)}% capacity
                    </Badge>
                    {dataUriSize > QR_MAX_BYTES * 0.8 && !dataTooLarge && (
                      <Badge variant="outline" className="text-xs border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400">
                        ⚠ Near limit
                      </Badge>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap gap-3 justify-center">
                    <Button
                      onClick={downloadQR}
                      disabled={!qrGenerated}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download PNG
                    </Button>
                    <Button
                      onClick={() => downloadVCard(cardData)}
                      variant="outline"
                    >
                      <FileDown className="h-4 w-4 mr-2" />
                      Download vCard (.vcf)
                    </Button>
                    <Button
                      onClick={copyQR}
                      disabled={!qrGenerated}
                      variant="outline"
                    >
                      {copySuccess ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2 text-primary" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy to Clipboard
                        </>
                      )}
                    </Button>
                    <Button onClick={() => setActiveTab('form')} variant="ghost" className="text-muted-foreground">
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Edit Card
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Inline preview on QR tab */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Eye className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Card Preview</h3>
                </div>
                <div className="flex justify-center">
                  {/* Compact phone mockup */}
                  <div className="relative bg-gray-900 dark:bg-gray-950 rounded-[2rem] p-2 shadow-xl shadow-black/15 border border-gray-700/30">
                    <div className="w-[220px] sm:w-[260px] bg-white rounded-[1.25rem] overflow-hidden" style={{ minHeight: 340 }}>
                      <iframe
                        srcDoc={htmlContent}
                        title="Card Preview"
                        className="w-full border-0"
                        style={{ height: 340, pointerEvents: 'none' }}
                        sandbox="allow-same-origin"
                      />
                    </div>
                    <div className="flex justify-center mt-1.5">
                      <div className="w-16 h-0.5 bg-gray-600 rounded-full" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </SectionWrapper>

      {/* ─── How It Works ─────────────────────────────────────────────── */}
      <SectionWrapper>
        <SectionHeader
          badge="How It Works"
          badgeColor="bg-primary/10 text-primary dark:bg-primary/20"
          title="3 Steps to Your Digital Card QR"
          description="Create, preview, and share — it's that simple."
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={useInViewViewport({ once: true })}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          {[
            {
              icon: User,
              title: 'Fill Your Details',
              desc: 'Enter your name, title, contacts, bio, and social links. Pick a theme and accent color.',
              color: 'text-primary',
              bg: 'bg-primary/10 dark:bg-primary/20',
            },
            {
              icon: Eye,
              title: 'Preview Live',
              desc: 'See your digital business card rendered in real-time as you type. Switch themes instantly.',
              color: 'text-primary',
              bg: 'bg-primary/10 dark:bg-primary/20',
            },
            {
              icon: Share2,
              title: 'Share via QR',
              desc: 'Download the QR code or copy it. Anyone who scans it sees your card in their browser.',
              color: 'text-primary',
              bg: 'bg-primary/10 dark:bg-primary/20',
            },
          ].map((step, i) => (
            <motion.div key={i} variants={staggerChild}>
              <Card className="h-full hover:shadow-lg transition-shadow">
                <CardContent className="p-5 text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${step.bg}`}>
                    <step.icon className={`h-6 w-6 ${step.color}`} />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </SectionWrapper>

      {/* ─── Features Grid ─────────────────────────────────────────────── */}
      <SectionWrapper className="bg-muted/30">
        <SectionHeader
          badge="Features"
          badgeColor="bg-primary/10 text-primary dark:bg-primary/20"
          title="Why Choose Our Business Card QR?"
          description="Professional digital cards that work everywhere, no app required."
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={useInViewViewport({ once: true })}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {[
            { icon: Smartphone, title: 'No App Needed', desc: 'Scanned QR opens directly in any mobile browser. Zero friction.' },
            { icon: Palette, title: '4 Beautiful Themes', desc: 'Modern, Gradient, Minimal, and Dark — each with 10 accent colors.' },
            { icon: Zap, title: 'Instant Updates', desc: 'Edit your details and see changes live in real-time preview.' },
            { icon: Shield, title: '100% Private', desc: 'All data stays in your browser. Nothing is sent to any server.' },
            { icon: Layers, title: 'Social Links', desc: 'Add LinkedIn, X, GitHub, Instagram, Facebook, YouTube, and more.' },
            { icon: Download, title: 'Export Anywhere', desc: 'Download high-res PNG or copy QR to clipboard for sharing.' },
          ].map((feat, i) => (
            <motion.div key={i} variants={staggerChild}>
              <Card className="h-full hover:shadow-lg transition-shadow">
                <CardContent className="p-5">
                  <feat.icon className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-1">{feat.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </SectionWrapper>

      {/* ─── FAQ Section ───────────────────────────────────────────────── */}
      <SectionWrapper>
        <SectionHeader
          badge="FAQ"
          badgeColor="bg-primary/10 text-primary dark:bg-primary/20"
          title="Frequently Asked Questions"
          description="Everything you need to know about digital business card QR codes."
        />
        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="q1">
              <AccordionTrigger>What is a digital business card QR code?</AccordionTrigger>
              <AccordionContent>
                A digital business card QR code encodes your complete contact information and professional branding
                into a scannable QR code. When someone scans it with their phone camera, a beautifully designed
                digital business card opens directly in their mobile browser — no app install or account needed.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q2">
              <AccordionTrigger>How does the QR code contain a full business card?</AccordionTrigger>
              <AccordionContent>
                The QR code encodes the entire HTML page as a data URI (data:text/html;base64,...). When scanned,
                the phone opens this data URI in its browser, rendering the business card instantly. The HTML is
                carefully optimized to stay within QR code capacity limits (~2,953 bytes).
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q3">
              <AccordionTrigger>What social media platforms are supported?</AccordionTrigger>
              <AccordionContent>
                You can add links to LinkedIn, X (Twitter), GitHub, Instagram, Facebook, YouTube, and custom
                websites. Each platform gets its own recognizable SVG icon on the digital card, and they all
                open as clickable links when the card is viewed.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q4">
              <AccordionTrigger>Why does my QR code show a &quot;data too large&quot; warning?</AccordionTrigger>
              <AccordionContent>
                QR codes have a maximum data capacity of approximately 2,953 bytes for the data URI. If your
                business card HTML exceeds this after base64 encoding, the QR code cannot be generated. To fix
                this, try shortening your bio, removing social links, using a shorter website URL, or switching
                to the Minimal theme which uses the least HTML markup.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q5">
              <AccordionTrigger>Can I customize the look of my digital business card?</AccordionTrigger>
              <AccordionContent>
                Absolutely! You can choose from 4 professional themes — Modern (clean white with accent header),
                Gradient (vibrant gradient background), Minimal (ultra-compact black on white), and Dark (dark
                background with accent highlights). Each theme can be paired with any of 10 preset accent colors
                or a custom color of your choice.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q6">
              <AccordionTrigger>Is my data stored on a server?</AccordionTrigger>
              <AccordionContent>
                No. All processing happens entirely in your browser. Your business card data is auto-saved to
                your browser&apos;s local storage for convenience, but nothing is ever sent to any server. The QR
                code generation is 100% client-side using the qrcode-generator library.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q7">
              <AccordionTrigger>What happens when someone scans my QR code?</AccordionTrigger>
              <AccordionContent>
                Their phone camera app recognizes the QR code, detects the data URI, and opens it in their
                default browser. The browser renders the HTML business card directly — showing your photo, name,
                title, company, contact details, bio, and social link icons. They can tap phone numbers to call,
                emails to compose, or social icons to visit your profiles.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q8">
              <AccordionTrigger>Can I update my card after creating the QR?</AccordionTrigger>
              <AccordionContent>
                Since the QR code contains the card data directly (not a link to a server), changing your
                information requires generating a new QR code. This also means your card works forever without
                a server — it&apos;s truly self-contained and offline-capable.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </SectionWrapper>

      {/* ─── Related Tools ─────────────────────────────────────────────── */}
      <RelatedToolsSection currentMode="bcard" />

      {/* ─── Footer ────────────────────────────────────────────────────── */}
      <PremiumFooter />
    </div>
  );
}

// ─── Theme Mini Preview Component ────────────────────────────────────────────

function ThemeMiniPreview({ theme, accentColor, templateId }: { theme: BCardData['theme']; accentColor: string; templateId?: string }) {
  const previewHtml = useMemo(() => {
    const sampleData: BCardData = {
      fullName: 'Jane Doe',
      jobTitle: 'Designer',
      company: 'Acme',
      phone: '',
      email: '',
      website: '',
      bio: '',
      photoUrl: '',
      socialLinks: [],
      theme,
      accentColor,
      templateId: templateId || 'silicon-valley',
    };
    return generateCompactHTML(sampleData);
  }, [theme, accentColor, templateId]);

  return (
    <div className="w-full h-16 overflow-hidden bg-muted/50">
      <iframe
        srcDoc={previewHtml}
        title={`Theme ${theme} preview`}
        className="w-full border-0 pointer-events-none"
        style={{ height: 80, transform: 'scale(0.6)', transformOrigin: 'top left', width: '166.67%' }}
        sandbox="allow-same-origin"
      />
    </div>
  );
}

// ─── Template Mini Preview (for 50-template gallery) ────────────────────────

function TemplateMiniPreview({ templateConfig, accentColor }: { templateConfig: TemplateConfig; accentColor: string }) {
  const previewHtml = useMemo(() => {
    // Derive theme from template config for the preview
    const theme: BCardData['theme'] = templateConfig.useGradient
      ? 'gradient'
      : templateConfig.id.includes('dark') || templateConfig.id === 'dark-force' || templateConfig.id === 'cyber-punk'
        ? 'dark'
        : templateConfig.category === 'Minimal'
          ? 'minimal'
          : 'modern';
    const sampleData: BCardData = {
      fullName: 'Jane Doe',
      jobTitle: 'Designer',
      company: 'Acme',
      phone: '',
      email: '',
      website: '',
      bio: '',
      photoUrl: '',
      socialLinks: [],
      theme,
      accentColor,
      templateId: templateConfig.id,
    };
    return generateCompactHTML(sampleData);
  }, [templateConfig, accentColor]);

  return (
    <div className="w-full h-14 overflow-hidden bg-muted/50">
      <iframe
        srcDoc={previewHtml}
        title={`${templateConfig.name} preview`}
        className="w-full border-0 pointer-events-none"
        style={{ height: 70, transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%' }}
        sandbox="allow-same-origin"
      />
    </div>
  );
}

export default BCardLandingPage;
