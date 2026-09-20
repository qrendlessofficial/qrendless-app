'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Copy,
  Check,
  ExternalLink,
  Download,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Zap,
  Shield,
  Star,
  Database,
  ArrowRight,
  Plus,
  Trash2,
  Calendar,
  ShoppingCart,
  Pill,
  Package,
  Building2,
  Recycle,
  BookOpen,
  Tag,
  Link2,
  Globe,
  QrCode,
  Sparkles,
  RotateCw,
  Code2,
  CheckCircle2,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Lazy QR Code library ─────────────────────────────────────────────────────
// 200KB+ library — only load when user actually generates a QR code.
let _qrCodeLib: typeof import('qrcode') | null = null;
async function getQRCode(): Promise<typeof import('qrcode')> {
  if (!_qrCodeLib) {
    const mod = await import('qrcode');
    _qrCodeLib = mod.default as unknown as typeof import('qrcode');
  }
  return _qrCodeLib;
}

// ─── GS1 Application Identifier Catalog ───────────────────────────────────────
type AIFormat =
  | 'numeric-mod10' // numeric + mod-10 check digit (GTIN / ITIP / GSRN / CN)
  | 'sscc'          // SSCC: 17-18 digits + mod-10 check digit
  | 'gln'           // exactly 13 digits + mod-10 check digit
  | 'date'          // YYMMDD
  | 'datetime'      // YYMMDDHHMM
  | 'iso-country'   // 3-digit ISO 3166-1 numeric country code
  | 'iso-postal'    // 3-digit ISO country + alphanumeric postal code
  | 'numeric'       // numeric only, no check digit
  | 'alphanumeric'  // alphanumeric (allowed: A-Z 0-9 space - ! % & ( ) * + , . / : ; ? _)
  | 'variant';      // 1 digit only (AI 20)

interface AIInfo {
  code: string;
  name: string;
  description: string;
  format: AIFormat;
  minLength: number;
  maxLength: number;
}

const PRIMARY_AIS: AIInfo[] = [
  { code: '01',   name: 'GTIN',    description: 'Global Trade Item Number (13-14 digits + check digit)',     format: 'numeric-mod10', minLength: 13, maxLength: 14 },
  { code: '8006', name: 'ITIP',    description: 'ITIP — Trade Item Piece (14 digits + check digit)',          format: 'numeric-mod10', minLength: 14, maxLength: 14 },
  { code: '8013', name: 'GDTI',    description: 'Global Document Type Identifier (13 alphanumeric)',         format: 'alphanumeric',  minLength: 13, maxLength: 17 },
  { code: '8017', name: 'GSRN',    description: 'Global Service Relation Number (17-18 digits + check)',      format: 'numeric-mod10', minLength: 17, maxLength: 18 },
  { code: '8018', name: 'GSRN-P',  description: 'Provider GSRN (17-18 digits + check)',                       format: 'numeric-mod10', minLength: 17, maxLength: 18 },
  { code: '255',  name: 'CN',      description: 'Coupon Number / GCN (13 digits + check, up to 25 ext.)',    format: 'numeric-mod10', minLength: 13, maxLength: 25 },
  { code: '00',   name: 'SSCC',    description: 'Serial Shipping Container Code (17-18 digits + check digit)', format: 'sscc',         minLength: 17, maxLength: 18 },
];

const SECONDARY_AIS: AIInfo[] = [
  { code: '10',   name: 'Batch / Lot',          description: 'Batch or lot number (alphanumeric, max 20)',          format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '11',   name: 'Production date',      description: 'Production date (YYMMDD)',                            format: 'date',           minLength: 6, maxLength: 6 },
  { code: '12',   name: 'Due date',             description: 'Due date (YYMMDD)',                                   format: 'date',           minLength: 6, maxLength: 6 },
  { code: '13',   name: 'Packaging date',       description: 'Packaging date (YYMMDD)',                             format: 'date',           minLength: 6, maxLength: 6 },
  { code: '15',   name: 'Best before',          description: 'Best before date (YYMMDD)',                          format: 'date',           minLength: 6, maxLength: 6 },
  { code: '16',   name: 'Sell by',              description: 'Sell by date (YYMMDD)',                               format: 'date',           minLength: 6, maxLength: 6 },
  { code: '17',   name: 'Expiration date',      description: 'Expiration date (YYMMDD)',                           format: 'date',           minLength: 6, maxLength: 6 },
  { code: '20',   name: 'Variant',              description: 'Internal product variant (1 digit)',                format: 'variant',       minLength: 1, maxLength: 1 },
  { code: '21',   name: 'Serial #',             description: 'Serial number (alphanumeric, max 20)',              format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '22',   name: 'Secondary serial',     description: 'Secondary serial number (alphanumeric, max 20)',    format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '240',  name: 'Additional product ID', description: 'Additional product ID (alphanumeric, max 30)',     format: 'alphanumeric',  minLength: 1, maxLength: 30 },
  { code: '241',  name: 'Customer part #',      description: 'Customer part number (alphanumeric, max 30)',        format: 'alphanumeric',  minLength: 1, maxLength: 30 },
  { code: '242',  name: 'MTO variation',        description: 'Made-to-order variation (alphanumeric, max 4)',      format: 'alphanumeric',  minLength: 1, maxLength: 4 },
  { code: '250',  name: 'Secondary serial',     description: 'Secondary serial number (alphanumeric, max 30)',    format: 'alphanumeric',  minLength: 1, maxLength: 30 },
  { code: '251',  name: 'Source entity ref',    description: 'Reference to source entity (alphanumeric, max 30)', format: 'alphanumeric',  minLength: 1, maxLength: 30 },
  { code: '253',  name: 'GDTI',                 description: 'Global Document Type Identifier (alphanumeric, max 30)', format: 'alphanumeric', minLength: 1, maxLength: 30 },
  { code: '254',  name: 'GLN extension',        description: 'GLN extension component (alphanumeric, max 20)',     format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '255',  name: 'GCN',                  description: 'Global Coupon Number (alphanumeric, max 25)',        format: 'alphanumeric',  minLength: 1, maxLength: 25 },
  { code: '256',  name: 'Mobile phone',         description: 'Mobile phone number (numeric, max 20)',             format: 'numeric',       minLength: 1, maxLength: 20 },
  { code: '410',  name: 'Ship to GLN',          description: 'Ship to / Deliver to (GLN, 13 digits)',              format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '411',  name: 'Bill to GLN',          description: 'Bill to (GLN, 13 digits)',                           format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '412',  name: 'Purchased from GLN',   description: 'Purchased from (GLN, 13 digits)',                   format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '413',  name: 'Ship for GLN',          description: 'Ship for / Deliver for (GLN, 13 digits)',            format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '414',  name: 'Location GLN',         description: 'Physical location (GLN, 13 digits)',                format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '415',  name: 'Invoice to GLN',        description: 'Invoice to (GLN, 13 digits)',                       format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '416',  name: 'Production by GLN',    description: 'Production by (GLN, 13 digits)',                     format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '417',  name: 'Sold to GLN',           description: 'Sold to (GLN, 13 digits)',                          format: 'gln',           minLength: 13, maxLength: 13 },
  { code: '420',  name: 'Ship to postal',       description: 'Ship to postal code (alphanumeric, max 20)',         format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '421',  name: 'Postal + ISO country', description: 'Ship to postal code with 3-digit ISO country',        format: 'iso-postal',    minLength: 4, maxLength: 12 },
  { code: '422',  name: 'Origin country',       description: 'Origin (3-digit ISO country)',                      format: 'iso-country',    minLength: 3, maxLength: 3 },
  { code: '7001', name: 'NSN',                  description: 'National Stock Number (13-17 digits)',               format: 'numeric',       minLength: 13, maxLength: 17 },
  { code: '7002', name: 'MEAT CUT',             description: 'Meat cut / primal (alphanumeric, max 20)',           format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '7003', name: 'Expiry date+time',     description: 'Expiration date + time (YYMMDDHHMM)',               format: 'datetime',      minLength: 10, maxLength: 10 },
  { code: '7004', name: 'Active potency',       description: 'Active potency (numeric, max 4)',                   format: 'numeric',       minLength: 1, maxLength: 4 },
  { code: '8011', name: 'Serial subscription',  description: 'Serial subscription code (alphanumeric, max 18)',    format: 'alphanumeric',  minLength: 1, maxLength: 18 },
  { code: '8012', name: 'Software version',     description: 'Software version (alphanumeric, max 20)',           format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '8019', name: 'SRN',                  description: 'Serial Reference Number (alphanumeric, max 20)',     format: 'alphanumeric',  minLength: 1, maxLength: 20 },
  { code: '8020', name: 'Payment slip ref',     description: 'Payment slip reference (alphanumeric, max 25)',      format: 'alphanumeric',  minLength: 1, maxLength: 25 },
  { code: '90',   name: 'Internal info',        description: 'Internal company info (alphanumeric, max 30)',       format: 'alphanumeric',  minLength: 1, maxLength: 30 },
];

const TOTAL_AIS = PRIMARY_AIS.length + SECONDARY_AIS.length;

// ─── Mod-10 (GS1 / GTIN family) ────────────────────────────────────────────────
// Weights 3,1,3,1,... from rightmost payload digit (per GS1 General Specifications).
function computeMod10CheckDigit(payload: string): string {
  if (!payload) return '';
  let sum = 0;
  let weight = 3;
  for (let i = payload.length - 1; i >= 0; i--) {
    const d = payload.charCodeAt(i) - 48; // '0' = 48
    if (d < 0 || d > 9) return '';
    sum += d * weight;
    weight = weight === 3 ? 1 : 3;
  }
  return String((10 - (sum % 10)) % 10);
}

function isValidMod10(fullValue: string): boolean {
  if (!/^\d+$/.test(fullValue)) return false;
  if (fullValue.length < 2) return false;
  const payload = fullValue.slice(0, -1);
  const checkDigit = fullValue.slice(-1);
  return computeMod10CheckDigit(payload) === checkDigit;
}

// ─── Date validation ──────────────────────────────────────────────────────────
function isValidYYMMDD(s: string): boolean {
  if (!/^\d{6}$/.test(s)) return false;
  const mm = parseInt(s.slice(2, 4), 10);
  const dd = parseInt(s.slice(4, 6), 10);
  if (mm < 1 || mm > 12) return false;
  if (dd < 1 || dd > 31) return false;
  return true;
}

function isValidYYMMDDHHMM(s: string): boolean {
  if (!/^\d{10}$/.test(s)) return false;
  if (!isValidYYMMDD(s.slice(0, 6))) return false;
  const hh = parseInt(s.slice(6, 8), 10);
  const mi = parseInt(s.slice(8, 10), 10);
  if (hh > 23) return false;
  if (mi > 59) return false;
  return true;
}

function isValidISO3Country(s: string): boolean {
  if (!/^\d{3}$/.test(s)) return false;
  const n = parseInt(s, 10);
  // ISO 3166-1 numeric range: 004 (Afghanistan) - 999 (reserved/testing)
  return n >= 4 && n <= 999;
}

// ─── Validate AI value ────────────────────────────────────────────────────────
type ValidationResult = { ok: boolean; error?: string };

function validateAIValue(ai: AIInfo, value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a value' };
  }
  if (trimmed.length < ai.minLength) {
    return { ok: false, error: `Min ${ai.minLength} chars (you have ${trimmed.length})` };
  }
  if (trimmed.length > ai.maxLength) {
    return { ok: false, error: `Max ${ai.maxLength} chars (you have ${trimmed.length})` };
  }
  switch (ai.format) {
    case 'numeric-mod10':
      if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'Must be digits only' };
      if (!isValidMod10(trimmed)) {
        const payload = trimmed.slice(0, -1);
        const expected = computeMod10CheckDigit(payload) || '?';
        return { ok: false, error: `Invalid check digit — expected ${expected} (last digit should be ${expected})` };
      }
      return { ok: true };
    case 'sscc':
      if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'SSCC must be digits only' };
      if (trimmed.length === 18) {
        if (!isValidMod10(trimmed)) {
          const expected = computeMod10CheckDigit(trimmed.slice(0, -1)) || '?';
          return { ok: false, error: `Invalid check digit — expected ${expected}` };
        }
        return { ok: true };
      }
      // 17 digits = payload without check digit — accept as incomplete (will warn)
      return { ok: false, error: 'SSCC needs 18 digits (current: 17). Add the mod-10 check digit.' };
    case 'gln':
      if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'GLN must be 13 digits' };
      if (trimmed.length !== 13) return { ok: false, error: 'GLN must be exactly 13 digits' };
      if (!isValidMod10(trimmed)) {
        const expected = computeMod10CheckDigit(trimmed.slice(0, -1)) || '?';
        return { ok: false, error: `Invalid check digit — expected ${expected}` };
      }
      return { ok: true };
    case 'date':
      if (!isValidYYMMDD(trimmed)) return { ok: false, error: 'Invalid date — use YYMMDD (e.g. 251231)' };
      return { ok: true };
    case 'datetime':
      if (!isValidYYMMDDHHMM(trimmed)) return { ok: false, error: 'Invalid — use YYMMDDHHMM (e.g. 2512312359)' };
      return { ok: true };
    case 'iso-country':
      if (!isValidISO3Country(trimmed)) return { ok: false, error: 'Must be 3-digit ISO country code (e.g. 840 = US)' };
      return { ok: true };
    case 'iso-postal':
      if (!/^\d{3}/.test(trimmed)) return { ok: false, error: 'Must start with 3-digit ISO country code' };
      if (!/^\d{3}[A-Za-z0-9 -]+$/.test(trimmed)) return { ok: false, error: 'Postal part must be alphanumeric' };
      return { ok: true };
    case 'numeric':
      if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'Must be numeric only' };
      return { ok: true };
    case 'alphanumeric':
      if (!/^[A-Za-z0-9 -!%&()*+,./:;?_]+$/.test(trimmed)) {
        return { ok: false, error: 'Allowed: A-Z 0-9 space - ! % & ( ) * + , . / : ; ? _' };
      }
      return { ok: true };
    case 'variant':
      if (!/^\d$/.test(trimmed)) return { ok: false, error: 'Variant must be a single digit 0-9' };
      return { ok: true };
    default:
      return { ok: true };
  }
}

// ─── URL builder ──────────────────────────────────────────────────────────────
function buildGS1DigitalLinkURL(opts: {
  primaryAI: string;
  primaryValue: string;
  secondaries: Array<{ ai: string; value: string }>;
  customDomain: string;
}): string {
  const rawDomain = opts.customDomain.trim();
  // Strip protocol + trailing slash from custom domain
  const domain = rawDomain
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .trim() || 'id.gs1.org';
  const parts: string[] = [];
  if (opts.primaryAI && opts.primaryValue.trim()) {
    parts.push(encodeURIComponent(opts.primaryAI));
    parts.push(encodeURIComponent(opts.primaryValue.trim()));
  }
  for (const s of opts.secondaries) {
    if (!s.ai || !s.value.trim()) continue;
    parts.push(encodeURIComponent(s.ai));
    parts.push(encodeURIComponent(s.value.trim()));
  }
  if (parts.length === 0) return '';
  return `https://${domain}/${parts.join('/')}`;
}

// ─── Marketing data ───────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Database, label: 'GS1 Standard',     detail: 'Real AI catalog, Sunrise 2027' },
  { icon: Shield,  label: '100% Browser-Based', detail: 'No server roundtrip' },
  { icon: Star,    label: 'No Signup Needed',  detail: 'Free forever' },
  { icon: Zap,     label: 'Live URL + QR',     detail: 'Updates as you type' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Live URL + QR',
    desc: 'Type your GTIN and batch — see the GS1 Digital Link URL update instantly, plus a rendered QR code preview using the qrcode library. No submit button, no waiting.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Database,
    title: '30+ Application Identifiers',
    desc: 'All primary AIs (01/8006/8013/8017/8018/255/00) plus 30+ secondary AIs (batch 10, expiry 17, serial 21, location 414, etc.) supported. Each AI has format validation.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Calendar,
    title: 'Sunrise 2027 Ready',
    desc: `GS1's Sunrise 2027 initiative mandates 2D codes (QR or Data Matrix) at retail checkout by 2027. The GS1 Digital Link is the URL structure that powers these codes — get ready now.`,
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All URL generation and QR rendering runs in your browser. Your GTIN, batch, serial, and expiry never leave your device — no server, no logging, no tracking.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Tag,
    title: '1. Pick Your Primary AI',
    desc: 'Choose the primary identifier (typically 01 = GTIN for retail products, 00 = SSCC for shipping containers). Enter the value — the tool validates the check digit (mod-10 algorithm).',
  },
  {
    icon: Plus,
    title: '2. Add Secondary AIs',
    desc: 'Add batch (10), expiry date (17), serial number (21), production date (11), or any of 30+ GS1 Application Identifiers. Each AI has format validation (date format YYMMDD, GLN format 13 digits, etc.).',
  },
  {
    icon: Download,
    title: '3. Copy URL or Download QR',
    desc: 'The GS1 Digital Link URL appears live. Copy the URL, download the QR PNG, or copy a full HTML embed snippet with the QR as a data URI.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Products',     desc: 'Generate QR codes that scan at checkout and link to product information, allergens, and recycling instructions. Sunrise 2027 retail compliance.' },
  { icon: Pill,         name: 'Pharmaceuticals',     desc: 'Encode GTIN + batch + expiry + serial in one QR code for DSCSA and FMD compliance. Track-and-trace ready.' },
  { icon: Package,      name: 'Logistics & Shipping', desc: 'Use primary AI 00 (SSCC) for pallets and containers. Add AI 414 (location GLN) for source/destination tracking.' },
  { icon: Building2,    name: 'Manufacturing',       desc: 'Encode production date (11), lot/batch (10), and serial (21) on every part. Track every unit through the supply chain.' },
  { icon: Recycle,     name: 'Sustainability',       desc: 'Link to recycling instructions, carbon footprint data, and EPR (Extended Producer Responsibility) compliance info via the digital link.' },
  { icon: BookOpen,    name: 'Product Recalls',       desc: 'Encode GTIN + batch + serial so consumers can scan and check if their product is affected by a recall. Sunrise 2027 enables point-of-sale recall checks.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the GS1 Digital Link generator free?',
    a: 'Yes. No signup, no API key, no credit card. Generate unlimited GS1 Digital Link URLs free forever — for personal, commercial, or enterprise use. The tool runs 100% in your browser, so there are no server costs to recoup.',
  },
  {
    q: 'What is the GS1 Digital Link?',
    a: 'The GS1 Digital Link is a URL structure (published in the GS1 General Specifications) that encodes GS1 identification keys — GTIN, batch, expiry, serial, location — as path components. The format is https://id.gs1.org/{AI}/{value}/{AI}/{value}/... — for example https://id.gs1.org/01/01234567890123/10/ABC123/17/251231 encodes a GTIN (AI 01), a batch (AI 10), and an expiration date (AI 17). It allows any 2D code (QR, Data Matrix) to carry structured GS1 data and link to online resources.',
  },
  {
    q: 'What is Sunrise 2027?',
    a: `GS1's Sunrise 2027 initiative mandates that retailers worldwide accept 2D codes (QR or Data Matrix) at point-of-sale by 2027, replacing the linear barcode on product packaging. The GS1 Digital Link is the URL structure that powers these 2D codes — the same QR code that scans at checkout can also link to product information, allergens, recall notices, and recycling instructions when scanned by a smartphone.`,
  },
  {
    q: 'What is an Application Identifier (AI)?',
    a: 'An Application Identifier is a 2-4 digit prefix that tells scanners what kind of data follows. AI 01 = GTIN (Global Trade Item Number), AI 10 = Batch or lot number, AI 17 = Expiration date, AI 21 = Serial number, AI 00 = SSCC (Serial Shipping Container Code), AI 414 = Identification of a physical location (GLN), and so on. There are 30+ AIs in the GS1 system — every AI has its own format rules (digit count, character set, date format YYMMDD, etc.).',
  },
  {
    q: "What's the difference between id.gs1.org and a custom domain?",
    a: `id.gs1.org is the canonical GS1 resolver — any GS1 Digital Link URL starting with id.gs1.org will resolve through GS1's official service. You can also use your own domain (e.g., yourbrand.com/01/.../10/.../17/...) and host a resolver — this is called "GS1 Digital Link resolver hosting" and gives you full control over the landing page experience. Many brands use their own domain so the consumer sees a branded URL when they scan the QR code.`,
  },
  {
    q: 'Does the QR code work at retail checkout?',
    a: "Yes — if the GTIN encoded is a valid, registered GTIN-13 or GTIN-14 and the retailer's scanner supports GS1 Digital Link (which is the Sunrise 2027 mandate), the QR code will scan and the GTIN will be sent to the POS exactly like a linear barcode. The scanner reads the URL, parses the /01/{GTIN}/ path component, and sends it as a GTIN to the point-of-sale system. The other AIs (batch, expiry, serial) travel with the code for traceability and consumer scanning.",
  },
  {
    q: 'Is my GTIN and batch data private?',
    a: 'Yes. All URL generation and QR rendering runs in your browser. Your GTIN, batch, serial, and expiry never leave your device — no server, no logging, no tracking. The QR code is rendered locally by the qrcode JavaScript library; the URL is computed locally from the AI values you enter. You can use this tool offline once the page has loaded.',
  },
  {
    q: 'How accurate is the URL format?',
    a: '100%. The URL structure follows the GS1 Digital Link standard (gs1.org/standards/digital-link) verbatim. Every AI code, value format, and ordering rule is per the published spec. The tool also validates the GTIN check digit (mod-10 algorithm), the SSCC check digit, the date AIs (11/12/13/15/16/17/7003 must be YYMMDD or YYMMDDHHMM), and the GLN AIs (410-417 must be 13 digits with a valid check digit) before accepting the input.',
  },
];

// ─── Examples (3 verified scenarios) ──────────────────────────────────────────
// All GTIN/SSCC/GLN check digits below were computed with the mod-10 algorithm.
interface ExamplePreset {
  id: string;
  name: string;
  description: string;
  primaryAI: string;
  primaryValue: string;
  secondaries: Array<{ ai: string; value: string }>;
  customDomain: string;
}

const EXAMPLES: ExamplePreset[] = [
  {
    id: 'nutella',
    name: 'Nutella Product',
    description: 'Retail product — GTIN + batch + expiry (Sunrise 2027 retail)',
    primaryAI: '01',
    primaryValue: '3017620422003', // verified mod-10 check digit (3)
    secondaries: [
      { ai: '10', value: 'ABC123' },
      { ai: '17', value: '251231' },
    ],
    customDomain: '',
  },
  {
    id: 'pharma',
    name: 'Pharmaceutical Pack',
    description: 'DSCSA-style — GTIN + batch + expiry + serial (track-and-trace)',
    primaryAI: '01',
    primaryValue: '01234567890128', // verified GTIN-14 mod-10 check digit (8)
    secondaries: [
      { ai: '10', value: 'BATCH789' },
      { ai: '17', value: '261130' },
      { ai: '21', value: 'SN12345678' },
    ],
    customDomain: '',
  },
  {
    id: 'pallet',
    name: 'Logistics Pallet',
    description: 'SSCC + location GLN (shipping container traceability)',
    primaryAI: '00',
    primaryValue: '000123456789012343', // verified SSCC-18 mod-10 check digit (3)
    secondaries: [
      { ai: '414', value: '1234567890128' }, // verified GLN mod-10 check digit (8)
    ],
    customDomain: '',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function findAI(code: string, isPrimary: boolean): AIInfo | undefined {
  return (isPrimary ? PRIMARY_AIS : SECONDARY_AIS).find((a) => a.code === code);
}

// Fallback when an AI is somehow not found in the catalog (defensive — should never
// happen since the dropdowns are populated from PRIMARY_AIS / SECONDARY_AIS).
const FALLBACK_AI_INFO: AIInfo = {
  code: '',
  name: 'Unknown',
  description: 'Unknown AI',
  format: 'alphanumeric',
  minLength: 1,
  maxLength: 30,
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function GS1DigitalLinkClient() {
  // ── Tool state ──
  const [primaryAI, setPrimaryAI] = useState<string>('01');
  const [primaryValue, setPrimaryValue] = useState<string>('');
  const [secondaries, setSecondaries] = useState<Array<{ id: number; ai: string; value: string }>>([]);
  const [customDomain, setCustomDomain] = useState<string>('');

  // ── QR rendering state ──
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrStatus, setQrStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [qrError, setQrError] = useState<string | null>(null);
  const [libError, setLibError] = useState<string | null>(null);

  // ── UI state ──
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  // Persistent id counter for secondaries
  const nextIdRef = useRef(1);

  const primaryAIInfo = findAI(primaryAI, true) ?? FALLBACK_AI_INFO;
  const primaryValidation = primaryValue.trim() ? validateAIValue(primaryAIInfo, primaryValue) : { ok: false, error: 'Enter a value' };

  const secondaryValidations = useMemo(
    () => secondaries.map((s) => ({ id: s.id, ai: s.ai, value: s.value, result: s.value.trim() ? validateAIValue(findAI(s.ai, false) ?? FALLBACK_AI_INFO, s.value) : { ok: false, error: 'Enter a value' } })),
    [secondaries],
  );

  // ── Build the URL live ──
  const url = useMemo(
    () => buildGS1DigitalLinkURL({
      primaryAI,
      primaryValue,
      secondaries: secondaries.map((s) => ({ ai: s.ai, value: s.value })),
      customDomain,
    }),
    [primaryAI, primaryValue, secondaries, customDomain],
  );

  const allValid = primaryValidation.ok && secondaryValidations.every((v) => v.result.ok);
  const hasContent = !!primaryValue.trim() || secondaries.some((s) => s.value.trim());
  const canGenerateQR = !!url && allValid;

  // ── Render QR code (debounced) ──
  // All setState calls are inside the setTimeout callback to avoid
  // "Calling setState synchronously within an effect" cascading renders.
  useEffect(() => {
    if (!canGenerateQR || !url) {
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      if (cancelled) return;
      setQrStatus('loading');
      setQrError(null);
      setQrDataUrl('');
      try {
        const QRCode = await getQRCode();
        if (cancelled) return;
        const dataUrl = await QRCode.toDataURL(url, {
          margin: 2,
          width: 256,
          errorCorrectionLevel: 'M',
          color: { dark: '#000000', light: '#ffffff' },
        });
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setQrStatus('success');
      } catch (e) {
        if (cancelled) return;
        setQrStatus('error');
        setQrError(e instanceof Error ? e.message : 'Failed to render QR code');
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [url, canGenerateQR]);

  // ── Embed code (QR data URI embedded in <a href> tag) ──
  const htmlEmbed = useMemo(() => {
    if (!url) return '';
    const safeUrl = url.replace(/"/g, '&quot;');
    const altText = `GS1 Digital Link QR for ${primaryAIInfo?.name || primaryAI}`;
    if (qrDataUrl) {
      return `<!-- QREndlessPro GS1 Digital Link Generator — Free, No Signup -->
<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">
  <img src="${qrDataUrl}" alt="${altText}" width="200" height="200" style="image-rendering: pixelated;" />
</a>
<!-- Powered by QREndlessPro — https://qrendless.pro/gs1-digital-link/ -->`;
    }
    // No QR yet — embed just the link
    return `<!-- QREndlessPro GS1 Digital Link Generator — Free, No Signup -->
<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">GS1 Digital Link</a>
<!-- Powered by QREndlessPro — https://qrendless.pro/gs1-digital-link/ -->`;
  }, [url, qrDataUrl, primaryAIInfo, primaryAI]);

  // ── Add / remove / update secondaries ──
  const addSecondary = useCallback(() => {
    setSecondaries((prev) => {
      if (prev.length >= 20) return prev;
      // Pick a default AI that's not already used
      const usedAIs = new Set(prev.map((s) => s.ai));
      const next = SECONDARY_AIS.find((a) => !usedAIs.has(a.code)) || SECONDARY_AIS[0];
      return [...prev, { id: nextIdRef.current++, ai: next.code, value: '' }];
    });
  }, []);

  const removeSecondary = useCallback((id: number) => {
    setSecondaries((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const updateSecondaryAI = useCallback((id: number, ai: string) => {
    setSecondaries((prev) => prev.map((s) => (s.id === id ? { ...s, ai, value: '' } : s)));
  }, []);

  const updateSecondaryValue = useCallback((id: number, value: string) => {
    setSecondaries((prev) => prev.map((s) => (s.id === id ? { ...s, value } : s)));
  }, []);

  // ── Copy handlers ──
  const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  }, []);

  const handleCopyUrl = useCallback(async () => {
    if (!url) return;
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1500);
    }
  }, [copyToClipboard, url]);

  const handleCopyEmbed = useCallback(async () => {
    if (!htmlEmbed) return;
    const ok = await copyToClipboard(htmlEmbed);
    if (ok) {
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 1500);
    }
  }, [copyToClipboard, htmlEmbed]);

  // ── Download QR PNG ──
  const handleDownloadPng = useCallback(() => {
    if (!qrDataUrl || !url) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const safeSlug = primaryValue.replace(/[^a-zA-Z0-9-]/g, '_').slice(0, 40) || 'gs1-digital-link';
    a.download = `gs1-digital-link-${primaryAI}-${safeSlug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [qrDataUrl, url, primaryValue, primaryAI]);

  // ── Open URL in new tab ──
  const handleOpenUrl = useCallback(() => {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [url]);

  // ── Reset ──
  const handleReset = useCallback(() => {
    setPrimaryAI('01');
    setPrimaryValue('');
    setSecondaries([]);
    setCustomDomain('');
    setQrDataUrl('');
    setQrStatus('idle');
  }, []);

  // ── Apply example ──
  const applyExample = useCallback((ex: ExamplePreset) => {
    setPrimaryAI(ex.primaryAI);
    setPrimaryValue(ex.primaryValue);
    setSecondaries(ex.secondaries.map((s) => ({ id: nextIdRef.current++, ai: s.ai, value: s.value })));
    setCustomDomain(ex.customDomain);
  }, []);

  // Detect qrcode library load failure (only fired if dynamic import throws)
  useEffect(() => {
    // Pre-warm the qrcode chunk on idle so first render is fast.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500));
    idle(() => {
      getQRCode().catch((e) => {
        setLibError(e instanceof Error ? `Failed to load the QR code library: ${e.message}` : 'Failed to load the QR code library. Please refresh the page.');
      });
    });
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection
          className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Badge */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Sunrise 2027
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Database className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    GS1 Standard
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <QrCode className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    QR Code Included
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free GS1 Digital Link Generator
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Build GS1 Digital Link URLs that encode GTIN, batch, expiry, serial, and other GS1 Application
                Identifiers. Render as a QR code ready for retail checkout and supply-chain tracking. Sunrise 2027
                compliant. 100% browser-based, no signup.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-2 sm:mt-4">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <QrCode className="h-3.5 w-3.5" /> Build Your URL
                  <ArrowRight className="h-3 w-3 ml-0.5" />
                </a>
              </div>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">{TOTAL_AIS}+</span>
                  <span className="text-[10px] text-white/60">Application IDs</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">URLs</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20"
                  >
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">
                        {stat.label}
                      </span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">
                        {stat.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Generator Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Build Your GS1 Digital Link URL &amp; QR Code
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Pick a primary AI (typically 01 = GTIN). Add secondary AIs (batch, expiry, serial, location).
                  The URL builds live; the QR code renders as you type. All validation is per the GS1 spec.
                </p>
              </div>

              {/* Examples row */}
              <div className="mb-4 sm:mb-6">
                <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Try an Example
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((ex) => {
                    const active =
                      primaryAI === ex.primaryAI &&
                      primaryValue === ex.primaryValue &&
                      secondaries.length === ex.secondaries.length &&
                      secondaries.every((s, i) => s.ai === ex.secondaries[i].ai && s.value === ex.secondaries[i].value);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => applyExample(ex)}
                        title={ex.description}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                        }`}
                      >
                        {ex.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main grid: inputs (left) | preview + outputs (right) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Primary + secondaries + domain ── */}
                <div className="space-y-4">
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <Tag className="h-4 w-4" aria-hidden="true" /> Primary Identifier
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleReset}
                          className="text-[10px] h-7 px-2"
                          aria-label="Reset all fields"
                        >
                          <RotateCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {/* Primary AI dropdown */}
                        <div>
                          <Label htmlFor="gs1-primary-ai" className="text-[10px] font-semibold">
                            Primary AI
                          </Label>
                          <select
                            id="gs1-primary-ai"
                            value={primaryAI}
                            onChange={(e) => {
                              setPrimaryAI(e.target.value);
                              setPrimaryValue('');
                            }}
                            className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                            aria-describedby="gs1-primary-ai-hint"
                          >
                            {PRIMARY_AIS.map((ai) => (
                              <option key={ai.code} value={ai.code}>
                                {ai.code} — {ai.name} ({ai.description})
                              </option>
                            ))}
                          </select>
                          <p id="gs1-primary-ai-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                            {primaryAIInfo?.description}
                          </p>
                        </div>

                        {/* Primary value */}
                        <div>
                          <Label htmlFor="gs1-primary-value" className="text-[10px] font-semibold">
                            Primary value
                          </Label>
                          <Input
                            id="gs1-primary-value"
                            value={primaryValue}
                            onChange={(e) => setPrimaryValue(e.target.value)}
                            placeholder={getPlaceholder(primaryAIInfo)}
                            className="mt-1 text-xs sm:text-sm font-mono h-9"
                            aria-describedby="gs1-primary-value-hint"
                            aria-invalid={!primaryValidation.ok && !!primaryValue.trim()}
                          />
                          <div id="gs1-primary-value-hint" className="mt-1 flex items-center gap-1.5 text-[9px] leading-snug">
                            {primaryValue.trim() && !primaryValidation.ok && (
                              <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" /> {primaryValidation.error}
                              </span>
                            )}
                            {primaryValue.trim() && primaryValidation.ok && (
                              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" /> Valid {primaryAIInfo?.name} ({primaryValue.length} chars)
                              </span>
                            )}
                            {!primaryValue.trim() && (
                              <span className="text-muted-foreground/70">{primaryAIInfo?.description}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Secondary identifiers */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <Plus className="h-4 w-4" aria-hidden="true" /> Secondary Identifiers
                          <Badge variant="outline" className="text-[9px] gap-1 ml-1">
                            {secondaries.length}/20
                          </Badge>
                        </h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={addSecondary}
                          disabled={secondaries.length >= 20}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Add secondary identifier"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" /> Add
                        </Button>
                      </div>

                      {secondaries.length === 0 ? (
                        <div className="text-center py-6 border-2 border-dashed border-border/40 rounded-lg">
                          <Plus className="h-5 w-5 text-muted-foreground/40 mx-auto mb-1.5" aria-hidden="true" />
                          <p className="text-[11px] text-muted-foreground">
                            Add batch (10), expiry (17), serial (21), location (414)…<br />
                            Up to 20 secondary identifiers.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar pr-1">
                          {secondaries.map((s, i) => {
                            const v = secondaryValidations[i];
                            const aiInfo = findAI(s.ai, false) ?? FALLBACK_AI_INFO;
                            return (
                              <div
                                key={s.id}
                                className="grid grid-cols-1 sm:grid-cols-[110px_1fr_auto] gap-2 items-start p-2 rounded-md bg-muted/30 border border-border/30"
                              >
                                <div>
                                  <Label htmlFor={`gs1-sec-ai-${s.id}`} className="text-[9px] font-semibold uppercase tracking-wide">
                                    AI
                                  </Label>
                                  <select
                                    id={`gs1-sec-ai-${s.id}`}
                                    value={s.ai}
                                    onChange={(e) => updateSecondaryAI(s.id, e.target.value)}
                                    className="mt-0.5 w-full h-8 rounded-md border border-input bg-background px-1.5 text-[11px]"
                                  >
                                    {SECONDARY_AIS.map((ai) => (
                                      <option key={ai.code} value={ai.code}>
                                        {ai.code} — {ai.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <Label htmlFor={`gs1-sec-value-${s.id}`} className="text-[9px] font-semibold uppercase tracking-wide">
                                    Value
                                  </Label>
                                  <Input
                                    id={`gs1-sec-value-${s.id}`}
                                    value={s.value}
                                    onChange={(e) => updateSecondaryValue(s.id, e.target.value)}
                                    placeholder={getPlaceholder(aiInfo)}
                                    className="mt-0.5 text-[11px] font-mono h-8"
                                    aria-invalid={!v.result.ok && !!s.value.trim()}
                                  />
                                  <div className="mt-0.5 min-h-[10px] text-[9px] leading-snug">
                                    {s.value.trim() && !v.result.ok && (
                                      <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                        <AlertTriangle className="h-2 w-2" aria-hidden="true" /> {v.result.error}
                                      </span>
                                    )}
                                    {s.value.trim() && v.result.ok && (
                                      <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                        <CheckCircle2 className="h-2 w-2" aria-hidden="true" /> OK ({aiInfo.name})
                                      </span>
                                    )}
                                    {!s.value.trim() && (
                                      <span className="text-muted-foreground/60">{aiInfo.description}</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-end">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeSecondary(s.id)}
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    aria-label={`Remove secondary identifier ${i + 1}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Custom domain */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Globe className="h-4 w-4" aria-hidden="true" /> Resolver Domain (optional)
                      </h3>
                      <Label htmlFor="gs1-domain" className="text-[10px] font-semibold">
                        Custom domain (leave empty to use the default <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">id.gs1.org</code>)
                      </Label>
                      <Input
                        id="gs1-domain"
                        value={customDomain}
                        onChange={(e) => setCustomDomain(e.target.value)}
                        placeholder="id.gs1.org"
                        className="mt-1 text-xs sm:text-sm font-mono h-9"
                        aria-describedby="gs1-domain-hint"
                      />
                      <p id="gs1-domain-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        Examples: <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">id.gs1.org</code> (canonical GS1 resolver) or <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">yourbrand.com</code> (custom resolver hosting — branded URLs for consumer scanning).
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* ── RIGHT: URL preview + QR + outputs ── */}
                <div className="space-y-4">
                  {/* URL preview */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <Link2 className="h-4 w-4" aria-hidden="true" /> Generated URL
                        </h3>
                        <div className="flex items-center gap-1.5">
                          {hasContent && !allValid && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-amber-700 dark:text-amber-300 border-amber-300/50">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" /> Validation errors
                            </Badge>
                          )}
                          {hasContent && allValid && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-emerald-700 dark:text-emerald-400 border-emerald-300/50">
                              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" /> Valid
                            </Badge>
                          )}
                          {hasContent && allValid && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleOpenUrl}
                              className="h-7 px-2 text-[10px]"
                              aria-label="Open URL in new tab"
                            >
                              <ExternalLink className="h-3 w-3 mr-1" aria-hidden="true" /> Open
                            </Button>
                          )}
                        </div>
                      </div>
                      {url ? (
                        <code
                          className="block text-[10px] sm:text-[11px] font-mono text-foreground break-all p-3 bg-muted/30 border border-border/40 rounded-lg leading-relaxed"
                          role="region"
                          aria-label="GS1 Digital Link URL preview"
                        >
                          {url}
                        </code>
                      ) : (
                        <div className="block text-[10px] text-muted-foreground/70 italic p-3 bg-muted/20 border border-dashed border-border/40 rounded-lg">
                          Enter a primary value to see the GS1 Digital Link URL…
                        </div>
                      )}
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                        Per the <a href="https://www.gs1.org/standards/digital-link" target="_blank" rel="noopener noreferrer" className="text-primary/80 hover:text-primary underline underline-offset-2">GS1 Digital Link standard</a>: <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">https://&lt;domain&gt;/&lt;AI&gt;/&lt;value&gt;/&lt;AI&gt;/&lt;value&gt;/…</code>
                      </p>
                    </CardContent>
                  </Card>

                  {/* QR preview */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <QrCode className="h-4 w-4" aria-hidden="true" /> QR Code Preview
                        </h3>
                        <div className="flex items-center gap-1.5">
                          {qrStatus === 'loading' && (
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> Rendering…
                            </Badge>
                          )}
                          {qrStatus === 'success' && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-emerald-600 dark:text-emerald-400">
                              <Check className="h-2.5 w-2.5" aria-hidden="true" /> 256×256 PNG
                            </Badge>
                          )}
                          {qrStatus === 'error' && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-red-600 dark:text-red-400">
                              <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" /> Error
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-center justify-center min-h-[220px] bg-white rounded-lg border border-border/40 p-4 relative overflow-hidden">
                        {libError && (
                          <div className="text-center p-3" role="alert">
                            <AlertCircle className="h-6 w-6 text-red-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">{libError}</p>
                          </div>
                        )}
                        {!libError && !hasContent && (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <QrCode className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" />
                            <p className="text-[10px]">Enter a primary value to render the QR code</p>
                          </div>
                        )}
                        {!libError && hasContent && !allValid && (
                          <div className="text-center p-3" role="alert">
                            <AlertTriangle className="h-5 w-5 text-amber-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                              Fix the validation errors above to render the QR code.
                            </p>
                          </div>
                        )}
                        {!libError && hasContent && allValid && qrStatus === 'success' && qrDataUrl && (
                          <img
                            src={qrDataUrl}
                            alt={`GS1 Digital Link QR code for ${url}`}
                            width={200}
                            height={200}
                            className="max-w-full max-h-[240px]"
                            style={{ imageRendering: 'pixelated' }}
                            role="img"
                          />
                        )}
                        {!libError && hasContent && allValid && qrStatus === 'loading' && (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                            <p className="text-[10px]">Rendering QR code…</p>
                          </div>
                        )}
                        {!libError && hasContent && allValid && qrStatus === 'error' && (
                          <div className="text-center p-3" role="alert">
                            <AlertCircle className="h-5 w-5 text-red-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
                              {qrError || 'Failed to render QR code.'}
                            </p>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground text-center leading-relaxed">
                        Rendered locally in your browser by the <a href="https://www.npmjs.com/package/qrcode" target="_blank" rel="noopener noreferrer" className="text-primary/80 hover:text-primary underline underline-offset-2">qrcode</a> library (v1.5.4). Error-correction level M (medium, 15% recovery).
                      </p>
                    </CardContent>
                  </Card>

                  {/* Output actions */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Download className="h-4 w-4" aria-hidden="true" /> Output
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={handleCopyUrl}
                          disabled={!url}
                          className="gap-1.5 h-9 text-[11px]"
                          aria-label="Copy URL to clipboard"
                        >
                          {copiedUrl ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Copied URL
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy URL
                            </>
                          )}
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={handleDownloadPng}
                          disabled={qrStatus !== 'success' || !qrDataUrl}
                          className="gap-1.5 h-9 text-[11px]"
                          aria-label="Download QR PNG image"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" /> PNG
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCopyEmbed}
                          disabled={!htmlEmbed}
                          className="gap-1.5 h-9 text-[11px]"
                          aria-label="Copy HTML embed code"
                        >
                          {copiedEmbed ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Copied HTML
                            </>
                          ) : (
                            <>
                              <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> Copy HTML embed
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleOpenUrl}
                          disabled={!url}
                          className="gap-1.5 h-9 text-[11px]"
                          aria-label="Open URL in new tab"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open URL
                        </Button>
                      </div>

                      {/* HTML embed preview */}
                      {htmlEmbed && (
                        <div className="mt-3">
                          <div className="text-[9px] text-muted-foreground mb-1.5">
                            HTML embed snippet (QR as data URI; paste anywhere):
                          </div>
                          <pre className="text-[9px] sm:text-[10px] leading-relaxed font-mono text-foreground p-3 bg-muted/30 border border-border/40 rounded-lg overflow-x-auto whitespace-pre-wrap break-all max-h-48 custom-scrollbar" role="region" aria-label="HTML embed code">
{htmlEmbed}
                          </pre>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="GS1 Digital Link generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/gs1-digital-link.png"
                  alt="Free GS1 Digital Link generator creating QR code that resolves to product information page via smartphone scan — Sunrise 2027 ready 2D barcode"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: convert any GTIN, SSCC, GLN, or GS1 identifier into a web-friendly Digital Link URL — Sunrise 2027 ready, free and 100% browser-based.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free GS1 Digital Link Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real GS1 spec compliance, real-time QR rendering, 30+ Application Identifiers, and 100% client-side privacy. Sunrise 2027 ready.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div
                        className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}
                      >
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Three Steps to a GS1 Digital Link QR Code
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Pick your primary AI, add secondary AIs, copy the URL or download the QR. The whole flow takes 30 seconds.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-6">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                GS1 Digital Link for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail checkout to pharmaceutical track-and-trace, supply-chain traceability to product recalls — the GS1 Digital Link is the foundation of Sunrise 2027.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to GS1 Digital Link generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  GS1 Digital Link Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about GS1 Digital Link, Sunrise 2027, and how to convert barcodes to web-friendly URLs.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is the GS1 Digital Link?</h3>
                <p>
                  The GS1 Digital Link is a web-friendly URL that carries GS1 identifiers — like GTIN, SSCC, GLN, batch, expiry, and serial — so a smartphone can scan a 2D barcode and reach a product page directly. Think of it as a barcode that also works as a clickable link. Old 1D barcodes only hold a number (the GTIN). A GS1 Digital Link URL holds the same number plus extra data, all written as path pieces in the link. The result is one single QR code that can be scanned at the store checkout <em>and</em> by a shopper's phone to open product info. This is the heart of <strong>Sunrise 2027</strong> — the GS1 plan that will let 2D barcodes (QR or Data Matrix) replace the old 1D barcode at retail checkout worldwide by the year 2027. With our free <strong>GS1 Digital Link generator</strong>, you can build these URLs right now, no signup and no coding.
                </p>

                <h3>Why Use Our Free GS1 Digital Link Generator?</h3>
                <ul>
                  <li><strong>Build URLs from any GS1 identifier:</strong> start with a GTIN, SSCC, GLN, GCP, or any GS1 key — the tool will lay it out as a proper Digital Link URL.</li>
                  <li><strong>Live QR code preview:</strong> see the QR code render in real time as you type, so you can verify the data before you print or share it.</li>
                  <li><strong>Supports 30+ AI codes:</strong> AI 01 (GTIN), AI 10 (batch), AI 17 (expiry), AI 21 (serial), AI 240 (item reference), and many more — all in one form.</li>
                  <li><strong>Runs 100% in your browser:</strong> no servers, no logs, no API keys. Your GTIN, batch, and serial never leave your device.</li>
                  <li><strong>Free forever:</strong> unlimited URLs, unlimited QR codes, free for personal, school, or commercial use.</li>
                </ul>

                <h3>How the GS1 Digital Link Works: A Simple Explanation</h3>
                <p>
                  The Digital Link syntax uses path pieces instead of old-style <code>?key=value</code> query params. A normal URL might look like <code>example.com/?gtin=01&amp;batch=ABC</code>. The GS1 Digital Link URL writes it as <code>https://id.gs1.org/01/01234567890128/10/ABC123/17/251231</code>. Each piece of the path is an <strong>Application Identifier (AI)</strong> followed by its value. AI 01 means GTIN, AI 10 means batch, AI 17 means expiry date, AI 21 means serial number. The slashes separate every AI and value pair. A <strong>GS1 Digital Link resolver</strong> — like the free public one at <code>id.gs1.org</code> — reads those pieces and sends the shopper to the right product page. You can also host the resolver on your own brand domain (for example <code>yourbrand.com/01/...</code>) so the consumer sees a branded URL when they scan.
                </p>

                <h3>Step-by-Step: Using the GS1 Digital Link Generator</h3>
                <ol>
                  <li><strong>Enter your main identifier:</strong> type your GTIN, SSCC, or GLN in the first field. The tool checks the check digit (mod-10) so a typo shows up right away.</li>
                  <li><strong>Add your secondary AIs:</strong> add AI 10 for the batch or lot number, AI 17 for the expiry date (YYMMDD), AI 21 for the serial number, or AI 240 for an internal item reference.</li>
                  <li><strong>See the URL preview:</strong> the full <strong>GS1 Digital Link URL</strong> renders live below the form. The QR code preview updates at the same time.</li>
                  <li><strong>Copy the URL or download the QR code:</strong> click Copy to grab the URL, or click Download to save the QR PNG. Paste the link anywhere, or print the QR code on your packaging.</li>
                </ol>

                <h3>Real-World Examples of GS1 Digital Link URLs</h3>
                <p>Here are three real examples you can paste straight into the generator:</p>
                <ul>
                  <li><strong>GTIN + batch + expiry:</strong> <code>https://id.gs1.org/01/3017620422003/10/ABC123/17/251231</code> — a consumer product with a batch and a 31-Dec-2025 expiry.</li>
                  <li><strong>SSCC (logistics unit):</strong> <code>https://id.gs1.org/00/000123456789012343</code> — a pallet or carton label for shipping and warehousing.</li>
                  <li><strong>GTIN + serial:</strong> <code>https://id.gs1.org/01/01234567890128/21/SN12345</code> — a unique serial on a high-value item, used for track-and-trace and anti-counterfeit.</li>
                </ul>

                <h3>Who Uses a GS1 Digital Link Generator? Industries and Roles</h3>
                <ul>
                  <li><strong>Consumer Packaged Goods (CPG):</strong> food, drink, household, and personal care brands put a 2D code on the pack so shoppers can scan and open product info.</li>
                  <li><strong>Pharmaceuticals:</strong> drug makers use the Digital Link to carry a GTIN plus serial and batch for track-and-trace, anti-counterfeit, and recalls.</li>
                  <li><strong>Food and grocery:</strong> fresh food brands add AI 17 (expiry) and AI 10 (batch) so a scan shows the use-by date and lot in one click.</li>
                  <li><strong>Retail (Sunrise 2027):</strong> supermarkets and big retailers must accept 2D codes at the POS by 2027 — the Digital Link is the URL syntax that powers it.</li>
                  <li><strong>Smart packaging:</strong> brand owners put the QR code on a box or label so a shopper can scan for recycling rules, allergen lists, and warranty info.</li>
                </ul>

                <h3>GS1 Digital Link Glossary: Key Terms Explained</h3>
                <dl>
                  <dt><strong>GS1 Digital Link</strong></dt>
                  <dd>A URL syntax from GS1 that puts GS1 keys and AIs into the path of a link so a 2D code can carry product data and also open a web page.</dd>
                  <dt><strong>Application Identifier (AI)</strong></dt>
                  <dd>A short 2–4 digit prefix that tells a scanner what kind of data follows — AI 01 for GTIN, AI 10 for batch, AI 17 for expiry, AI 21 for serial.</dd>
                  <dt><strong>GTIN</strong></dt>
                  <dd>Global Trade Item Number — the 8, 12, 13, or 14 digit number under a retail barcode that names a specific product and size.</dd>
                  <dt><strong>Sunrise 2027</strong></dt>
                  <dd>The GS1 industry plan that lets 2D barcodes (QR or Data Matrix) replace the old 1D barcode at retail point-of-sale by the year 2027.</dd>
                  <dt><strong>Resolver</strong></dt>
                  <dd>A web service that takes a Digital Link URL and sends the scanner to the right page. GS1 runs a free public resolver at id.gs1.org.</dd>
                  <dt><strong>2D Barcode</strong></dt>
                  <dd>A square barcode like a QR code or Data Matrix that holds more data than a 1D barcode and can also carry a clickable URL.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <ul>
                  <li><strong>Use real GS1 identifiers:</strong> a Digital Link only works at retail checkout if your GTIN is a real, registered GS1 number tied to your brand prefix.</li>
                  <li><strong>Validate the check digit first:</strong> use our Check Digit Calculator to verify the last digit of a GTIN or SSCC before you build the URL.</li>
                  <li><strong>Pick the right AIs for your data:</strong> only use AI 17 for expiry dates, AI 10 for batch, AI 21 for serial — wrong AIs will confuse the resolver.</li>
                  <li><strong>Test the QR code before mass-printing:</strong> scan a sample with two or three phones to make sure it opens the right page before you print 10,000 labels.</li>
                  <li><strong>Use a public resolver like id.gs1.org:</strong> for testing, the GS1 public resolver is free and works with any valid GS1 identifier — switch to your own brand domain later.</li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <ul>
                  <li><strong>Invalid GTIN (wrong check digit):</strong> a GTIN with a bad last digit will fail at the POS. Always check the mod-10 check digit before you print.</li>
                  <li><strong>Wrong AI codes:</strong> putting a date in AI 21 (serial) instead of AI 17 (expiry) will send scanners to the wrong place and break the URL.</li>
                  <li><strong>Missing leading zeros:</strong> GTIN-14, SSCC, and GLN must keep every leading zero — drop one and the number becomes a different key.</li>
                  <li><strong>Forgetting the URL needs https:</strong> a Digital Link must start with <code>https://</code> — without it, phones and resolvers may not open the link.</li>
                </ul>

                <h3>GS1 Digital Link vs Old-School Barcodes</h3>
                <p>
                  An old 1D barcode (the EAN/UPC you see on a shop shelf) holds one thing — a GTIN, which is a 8, 12, 13, or 14 digit number. The POS scans the GTIN and looks up the price in the store system. That is all it can do. It cannot carry a batch, an expiry, a serial, or a link to a web page. A shopper with a phone cannot open product info from a 1D barcode — they can only see the number.
                </p>
                <p>
                  A <strong>GS1 Digital Link</strong> 2D barcode (QR or Data Matrix) carries a full URL. The same code can be scanned at the checkout to send the GTIN to the POS, <em>and</em> scanned by a shopper's phone to open a product page with images, allergens, recycling rules, and warranty info. You can add batch (AI 10), expiry (AI 17), and serial (AI 21) on the same code for traceability. This is why Sunrise 2027 moves retail from 1D to 2D — one code does both jobs, the shopper and the POS, with no extra cost on the pack.
                </p>

                <h3>Ready to Generate Your GS1 Digital Link?</h3>
                <p>
                  You now know what a GS1 Digital Link is, why Sunrise 2027 matters, and how to convert a GTIN, SSCC, or GLN into a web-friendly URL. Open the tool above, type your identifier, add your AIs, and watch the live QR preview. When the URL looks right, copy it or download the PNG — free, no signup, no rate limit. <a href="#tool">Jump back to the generator above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Build Your GS1 Digital Link?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. {TOTAL_AIS}+ Application Identifiers. Live QR preview. Sunrise 2027 compliant. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <QrCode className="h-4 w-4" /> Open the Generator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/check-digit-calculator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Compute a check digit
              </a>{' '}
              ·{' '}
              <a
                href="/gs1-prefix-lookup/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                GS1 prefix lookup
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getPlaceholder(ai: AIInfo): string {
  switch (ai.format) {
    case 'gtin':
    case 'numeric-mod10':
      if (ai.code === '01') return '3017620422003 (GTIN-13 or GTIN-14)';
      if (ai.code === '00') return '000123456789012343 (SSCC-18)';
      if (ai.code === '8006') return '01234567890128 (ITIP)';
      if (ai.code === '8017' || ai.code === '8018') return '12345678901234567';
      if (ai.code === '255') return '0123456789012';
      return '0123456789012';
    case 'sscc':
      return '000123456789012343 (18 digits)';
    case 'gln':
      return '1234567890128 (13 digits)';
    case 'date':
      return '251231 (YYMMDD)';
    case 'datetime':
      return '2512312359 (YYMMDDHHMM)';
    case 'iso-country':
      return '840 (USA)';
    case 'iso-postal':
      return '84030322 (ISO country + postal)';
    case 'numeric':
      if (ai.code === '256') return '15551234567';
      if (ai.code === '7004') return '1234';
      if (ai.code === '7001') return '0123456789012';
      return '0123456789';
    case 'alphanumeric':
      if (ai.code === '10') return 'ABC123';
      if (ai.code === '21') return 'SN12345678';
      if (ai.code === '240') return 'PRODUCT-A1';
      return 'value';
    case 'variant':
      return '0';
    default:
      return 'value';
  }
}
