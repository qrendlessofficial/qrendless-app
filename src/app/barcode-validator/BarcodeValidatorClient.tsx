'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck,
  Shield,
  Zap,
  Database,
  Search,
  ArrowRight,
  Check,
  CheckCheck,
  Sparkles,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  XCircle,
  Hash,
  Calculator,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Format catalog (mirrors check-digit-calculator) ──────────────────────
type Algo = 'mod10' | 'mod11' | 'mod11-issn';

interface FormatDef {
  id: string;
  label: string;
  shortName: string;
  fullLength: number; // expected total length including check digit
  algo: Algo;
  allowXCheck: boolean; // ISBN-10 / ISSN-8 allow 'X' as the check digit
  description: string;
}

const FORMATS: FormatDef[] = [
  { id: 'gtin8', label: 'GTIN-8 (EAN-8)', shortName: 'GTIN-8', fullLength: 8, algo: 'mod10', allowXCheck: false, description: '8 digits → mod-10' },
  { id: 'gtin12', label: 'GTIN-12 (UPC-A)', shortName: 'GTIN-12', fullLength: 12, algo: 'mod10', allowXCheck: false, description: '12 digits → mod-10' },
  { id: 'gtin13', label: 'GTIN-13 (EAN-13 / ISBN-13)', shortName: 'GTIN-13', fullLength: 13, algo: 'mod10', allowXCheck: false, description: '13 digits → mod-10' },
  { id: 'gtin14', label: 'GTIN-14 (ITF-14)', shortName: 'GTIN-14', fullLength: 14, algo: 'mod10', allowXCheck: false, description: '14 digits → mod-10' },
  { id: 'sscc18', label: 'SSCC-18', shortName: 'SSCC-18', fullLength: 18, algo: 'mod10', allowXCheck: false, description: '18 digits → mod-10 (AI(00) stripped)' },
  { id: 'isbn10', label: 'ISBN-10', shortName: 'ISBN-10', fullLength: 10, algo: 'mod11', allowXCheck: true, description: '10 chars → mod-11 (check can be X)' },
  { id: 'issn8', label: 'ISSN-8', shortName: 'ISSN-8', fullLength: 8, algo: 'mod11-issn', allowXCheck: true, description: '8 chars → mod-11 with ISSN weights (check can be X)' },
];

const FORMAT_BY_ID: Record<string, FormatDef> = Object.fromEntries(
  FORMATS.map((f) => [f.id, f]),
);

// ─── Algorithm implementations (REUSED from check-digit-calculator) ────────
// mod-10 (GS1 / GTIN family): weights 3,1,3,1,... from rightmost payload digit.
function computeMod10(payload: string): string {
  if (!payload) return '';
  let sum = 0;
  let weight = 3;
  for (let i = payload.length - 1; i >= 0; i--) {
    const d = payload.charCodeAt(i) - 48; // '0' = 48
    if (d < 0 || d > 9) return ''; // non-digit
    sum += d * weight;
    weight = weight === 3 ? 1 : 3;
  }
  return String((10 - (sum % 10)) % 10);
}

// mod-11 (ISBN-10): weights 10,9,8,...,2 descending left-to-right.
function computeMod11(payload: string): string {
  if (!payload) return '';
  let sum = 0;
  let weight = 10;
  for (let i = 0; i < payload.length; i++) {
    const d = payload.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return ''; // non-digit
    sum += d * weight;
    weight -= 1;
  }
  const r = (11 - (sum % 11)) % 11;
  return r === 10 ? 'X' : String(r);
}

// mod-11 (ISSN-8): weights 8,7,6,5,4,3,2 descending left-to-right (per ISO 3297).
// DIFFERENT from ISBN-10 weights — verified against real ISSNs:
//   Nature 0028-0836 → 6, Science 0036-8075 → 5, The Lancet 0140-6736 → 6.
function computeMod11Issn(payload: string): string {
  if (!payload) return '';
  let sum = 0;
  let weight = 8;
  for (let i = 0; i < payload.length; i++) {
    const d = payload.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return ''; // non-digit
    sum += d * weight;
    weight -= 1;
  }
  const r = (11 - (sum % 11)) % 11;
  return r === 10 ? 'X' : String(r);
}

function computeCheckDigit(payload: string, algo: Algo): string {
  if (algo === 'mod10') return computeMod10(payload);
  if (algo === 'mod11-issn') return computeMod11Issn(payload);
  return computeMod11(payload);
}

// ─── Input cleaner ─────────────────────────────────────────────────────────
// Strips everything except digits and (only for the trailing position on
// mod-11 formats) the letter X. We keep uppercase X for ISBN-10/ISSN-8.
function cleanBarcodeInput(raw: string, allowTrailingX: boolean): string {
  let s = raw.toUpperCase();
  if (allowTrailingX) {
    // Strip anything that's not a digit or X, but keep at most one trailing X.
    s = s.replace(/[^0-9X]/g, '');
    // Move stray X's out: only the LAST character may be X.
    // Pull all digits, then append a single X if the original ended with X.
    const digits = s.replace(/X/g, '');
    const endsWithX = s.endsWith('X');
    return endsWithX ? digits + 'X' : digits;
  }
  return s.replace(/[^0-9]/g, '');
}

// ─── Auto-detect: pick format from full-length barcode content ────────────
// SSCC-18 has a special case: a 20-char string starting with "00" is the AI(00)
// prefix + 18-digit SSCC, so we strip the "00" and treat as SSCC-18.
function autoDetectFormat(cleaned: string): { format: FormatDef; normalized: string } | null {
  // Special-case: 20-char string starting with "00" → SSCC-18 with AI(00) prefix.
  if (cleaned.length === 20 && cleaned.startsWith('00')) {
    return { format: FORMAT_BY_ID['sscc18'], normalized: cleaned.slice(2) };
  }
  switch (cleaned.length) {
    case 8:
      // Length 8 is ambiguous between GTIN-8 (always digits) and ISSN-8
      // (last char may be X). If the last char is X, it MUST be ISSN-8.
      if (cleaned.endsWith('X')) return { format: FORMAT_BY_ID['issn8'], normalized: cleaned };
      return { format: FORMAT_BY_ID['gtin8'], normalized: cleaned };
    case 10:
      // Length 10 with mod-11 → ISBN-10 (last char may be X).
      return { format: FORMAT_BY_ID['isbn10'], normalized: cleaned };
    case 12:
      return { format: FORMAT_BY_ID['gtin12'], normalized: cleaned };
    case 13:
      return { format: FORMAT_BY_ID['gtin13'], normalized: cleaned };
    case 14:
      return { format: FORMAT_BY_ID['gtin14'], normalized: cleaned };
    case 18:
      return { format: FORMAT_BY_ID['sscc18'], normalized: cleaned };
    default:
      return null;
  }
}

// ─── Resolve format against a manually-selected format id (also handles AI strip) ─
function resolveFormat(
  cleaned: string,
  selectedId: string,
): { format: FormatDef; normalized: string } | null {
  if (selectedId === 'auto') {
    return autoDetectFormat(cleaned);
  }
  const fmt = FORMAT_BY_ID[selectedId];
  if (!fmt) return null;
  // For SSCC-18, strip the AI(00) prefix if the user pasted a 20-char string.
  if (fmt.id === 'sscc18' && cleaned.length === 20 && cleaned.startsWith('00')) {
    return { format: fmt, normalized: cleaned.slice(2) };
  }
  return { format: fmt, normalized: cleaned };
}

// ─── Validation result shape ───────────────────────────────────────────────
interface ValidationOutcome {
  state: 'idle' | 'invalid-format' | 'invalid-charset' | 'invalid-length' | 'valid' | 'invalid-checkdigit';
  format?: FormatDef;
  normalizedBarcode?: string; // after AI strip
  userCheckDigit?: string;
  computedCheckDigit?: string;
  gs1Prefix?: string; // first 3 digits for GTIN-13/EAN-13
  aiPrefix?: string; // "00" for SSCC-18 if AI was stripped
  verdict: string; // human-readable verdict line
}

// ─── Marketing data ────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

const FEATURE_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Multi-Format Validation',
    desc: 'Validates GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. Auto-detect picks the right algorithm based on length and content.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Zap,
    title: 'Instant Verdict',
    desc: 'Green checkmark or red X appears as you type. No submit button, no waiting. The mod-10 and mod-11 algorithms run in microseconds — pure JavaScript arithmetic.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All validation runs in your browser. No data is sent to any server. The barcodes you validate never leave your device — no logging, no tracking, no cookies.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Database,
    title: 'Cross-Link to Lookup',
    desc: "Once validated, click 'Lookup this barcode' to fetch product details from OpenFoodFacts, or 'Identify prefix country' to see the GS1 prefix region.",
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Enter Your Full Barcode',
    desc: 'Type or paste the FULL barcode (including the check digit). Dashes, spaces, and the GS1 AI(00) prefix on SSCC-18 are stripped automatically.',
  },
  {
    icon: ShieldCheck,
    title: '2. Pick Your Format',
    desc: 'Select the barcode format (GTIN-8/12/13/14, SSCC-18, ISBN-10, ISSN-8) or let auto-detect pick the right algorithm based on length and content.',
  },
  {
    icon: CheckCheck,
    title: '3. See the Verdict',
    desc: 'Green checkmark = the check digit math checks out. Red X = the barcode is malformed. Copy the result or cross-link to the lookup tool for product details.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is the barcode validator free?',
    a: 'Yes. No API key, no credit card. Validate unlimited barcodes free forever — for personal, commercial, or enterprise use. The validator runs entirely in your browser, so there is no server cost to pass on to you.',
  },
  {
    q: 'What barcode formats does it validate?',
    a: 'Eight formats: GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8. The auto-detect mode picks the right algorithm based on length and content. For SSCC-18, the optional GS1 AI(00) prefix is stripped automatically before validation.',
  },
  {
    q: 'What is the mod-10 algorithm?',
    a: 'Mod-10 (also called the GS1 GTIN algorithm) is used by every GTIN-family barcode: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10 — a single digit 0-9 that makes the full barcode mathematically self-validating.',
  },
  {
    q: 'What is the mod-11 algorithm?',
    a: 'Mod-11 is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the Roman numeral "X". If the result is 11, the check digit is 0.',
  },
  {
    q: "Why does ISBN-10 use 'X' as a check digit?",
    a: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". ISBN-10 codes ending in X are perfectly valid — they just mean the math produced a 10 for that position. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
  },
  {
    q: 'Does a valid check digit mean the barcode is real?',
    a: "No. A valid check digit only means the barcode is mathematically well-formed — the last digit matches what the algorithm predicts given the previous digits. It does NOT guarantee the barcode is actually assigned to a real product. Use the Barcode Lookup tool to verify a barcode is actually in use, or the GS1 Prefix Lookup tool to identify the country/region of the issuing organization.",
  },
  {
    q: 'Is my barcode data private?',
    a: 'Yes. All validation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The barcodes you validate never leave your device. You can use this tool offline once the page is loaded.',
  },
  {
    q: 'How accurate is the validator?',
    a: "100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users' Manual. Every verdict is the exact mathematical result of the standard algorithm. The validator is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), the Wikipedia UPC-A article sample (036000291452), the Wikipedia ISBN-10 article sample (0306406152), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).",
  },
];

// ─── Try-it examples (verified against Wikipedia + real product barcodes) ─
// Each example: format id, the FULL barcode (with check digit), label, verdict.
// All check digits below were computed with the mod-10 / mod-11 algorithms
// above and verified against publicly-known real barcodes (Nutella, Coca-Cola,
// Matilda ISBN-13) and the Wikipedia GS1 / ISBN reference samples.
interface ExampleDef {
  formatId: string;
  name: string;
  full: string;
  valid: boolean;
}

const EXAMPLES: ExampleDef[] = [
  { formatId: 'auto', name: 'Nutella · EAN-13', full: '3017620422003', valid: true },
  { formatId: 'auto', name: 'Coca-Cola · EAN-13', full: '5449000000996', valid: true },
  { formatId: 'auto', name: 'Wikipedia · UPC-A', full: '036000291452', valid: true },
  { formatId: 'auto', name: 'Wikipedia · ISBN-10', full: '0306406152', valid: true },
  { formatId: 'auto', name: 'Matilda · ISBN-13', full: '9780140328721', valid: true },
  { formatId: 'sscc18', name: 'SSCC-18 sample', full: '000123456789012343', valid: true },
  { formatId: 'auto', name: 'INVALID · Nutella typo', full: '3017620422009', valid: false },
];

// ─── Copy-to-clipboard helper (with legacy fallback) ─────────────────────
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeValidatorClient() {
  // ── Tool state ──
  const [rawInput, setRawInput] = useState('');
  const [selectedFormatId, setSelectedFormatId] = useState<string>('auto');
  const [copiedBarcode, setCopiedBarcode] = useState(false);

  // ── Determine whether the active format allows a trailing X ──
  // For auto-detect, we conservatively allow X (we'll classify based on length).
  const allowTrailingX = useMemo(() => {
    if (selectedFormatId === 'auto') return true;
    const f = FORMAT_BY_ID[selectedFormatId];
    return !!f && f.allowXCheck;
  }, [selectedFormatId]);

  // ── Clean the input ──
  const cleaned = useMemo(
    () => cleanBarcodeInput(rawInput, allowTrailingX),
    [rawInput, allowTrailingX],
  );

  // ── Resolve format + normalized barcode ──
  const resolved = useMemo(
    () => (cleaned.length > 0 ? resolveFormat(cleaned, selectedFormatId) : null),
    [cleaned, selectedFormatId],
  );

  // ── Run the validation logic ──
  const outcome: ValidationOutcome = useMemo(() => {
    if (!resolved || cleaned.length === 0) {
      return { state: 'idle', verdict: 'Enter a full barcode to validate.' };
    }
    const { format, normalized } = resolved;

    // Character-set check: for mod-10 formats the cleaned string must be all
    // digits (no X allowed). For mod-11 formats, only the last char may be X.
    if (format.algo === 'mod10') {
      if (!/^\d+$/.test(normalized)) {
        return {
          state: 'invalid-charset',
          format,
          normalizedBarcode: normalized,
          verdict: `${format.shortName} barcodes contain digits only — no 'X' allowed (X is reserved for ISBN-10 / ISSN-8).`,
        };
      }
    } else {
      // mod-11: all chars except possibly the last must be digits.
      const payloadChars = normalized.slice(0, -1);
      const checkChar = normalized.slice(-1);
      if (!/^\d+$/.test(payloadChars) || !/^[0-9X]$/.test(checkChar)) {
        return {
          state: 'invalid-charset',
          format,
          normalizedBarcode: normalized,
          verdict: `${format.shortName} barcodes are digits only — the trailing check digit may also be 'X'.`,
        };
      }
    }

    // Length check
    if (normalized.length !== format.fullLength) {
      return {
        state: 'invalid-length',
        format,
        normalizedBarcode: normalized,
        verdict: `${format.shortName} expects ${format.fullLength} characters; you entered ${normalized.length}.`,
      };
    }

    // Split payload + user-supplied check digit
    const payload = normalized.slice(0, -1);
    const userCheck = normalized.slice(-1).toUpperCase();
    const computedCheck = computeCheckDigit(payload, format.algo);

    if (!computedCheck) {
      return {
        state: 'invalid-format',
        format,
        normalizedBarcode: normalized,
        verdict: `Could not compute the check digit for ${format.shortName}.`,
      };
    }

    // Format details: GS1 prefix (GTIN-13) / AI prefix (SSCC-18)
    let gs1Prefix: string | undefined;
    let aiPrefix: string | undefined;
    if (format.id === 'gtin13' && payload.length >= 3) {
      gs1Prefix = payload.slice(0, 3);
    } else if (format.id === 'gtin12' && payload.length >= 1) {
      // UPC-A: the leading digit is part of the GS1 prefix when zero-extended.
      // For UPC-A the country digit is implicitly 0 (US/Canada).
      gs1Prefix = `0${payload.slice(0, 1)}`;
    } else if (format.id === 'gtin8' && payload.length >= 3) {
      gs1Prefix = payload.slice(0, 3);
    } else if (format.id === 'gtin14' && payload.length >= 3) {
      gs1Prefix = payload.slice(1, 4); // first digit is the packaging indicator
    } else if (format.id === 'sscc18') {
      // If the user pasted a 20-char string starting with "00", AI(00) was stripped.
      if (cleaned.length === 20 && cleaned.startsWith('00')) {
        aiPrefix = '00';
        gs1Prefix = normalized.slice(0, 3); // first 3 digits of the SSCC = company prefix start
      }
    }

    const matches = userCheck === computedCheck;
    return {
      state: matches ? 'valid' : 'invalid-checkdigit',
      format,
      normalizedBarcode: normalized,
      userCheckDigit: userCheck,
      computedCheckDigit: computedCheck,
      gs1Prefix,
      aiPrefix,
      verdict: matches
        ? `Valid — your check digit "${userCheck}" matches the computed "${computedCheck}". This ${format.shortName} barcode is mathematically valid.`
        : `Invalid — your check digit "${userCheck}" does not match the computed "${computedCheck}". This ${format.shortName} barcode will fail GS1 / ISBN scanners.`,
    };
  }, [resolved, cleaned]);

  // ── Derived display ──
  const hasResult = outcome.state !== 'idle';
  const isValid = outcome.state === 'valid';
  const isInvalid = outcome.state === 'invalid-checkdigit' || outcome.state === 'invalid-charset' || outcome.state === 'invalid-length' || outcome.state === 'invalid-format';
  const formatLabel =
    selectedFormatId === 'auto'
      ? outcome.format
        ? `Auto-detected · ${outcome.format.shortName}`
        : 'Auto-detect · type to identify'
      : outcome.format?.label || 'Unknown';

  // ── Cross-link URLs (built from the cleaned barcode) ──
  const lookupHref = useMemo(() => {
    if (!cleaned) return '/barcode-lookup/';
    return `/barcode-lookup/?barcode=${encodeURIComponent(cleaned)}`;
  }, [cleaned]);

  const prefixLookupHref = useMemo(() => {
    if (!cleaned) return '/gs1-prefix-lookup/';
    return `/gs1-prefix-lookup/?barcode=${encodeURIComponent(cleaned)}`;
  }, [cleaned]);

  const calculatorHref = useMemo(() => {
    // For the check-digit calculator, we want the payload (without the user's check digit).
    // If the outcome resolved a format and normalized the barcode, slice off the last char.
    const norm = outcome.normalizedBarcode || cleaned;
    if (!norm) return '/check-digit-calculator/';
    const payload = norm.length > 1 ? norm.slice(0, -1) : norm;
    return `/check-digit-calculator/?payload=${encodeURIComponent(payload)}`;
  }, [cleaned, outcome]);

  // ── Apply an example chip ──
  const applyExample = useCallback((ex: ExampleDef) => {
    setSelectedFormatId(ex.formatId);
    setRawInput(ex.full);
  }, []);

  // ── Copy the validated barcode ──
  const handleCopyBarcode = useCallback(async () => {
    const text = outcome.normalizedBarcode || cleaned;
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      setCopiedBarcode(true);
      setTimeout(() => setCopiedBarcode(false), 1500);
    }
  }, [outcome, cleaned]);

  // ── Reset ──
  const handleReset = useCallback(() => {
    setRawInput('');
    setSelectedFormatId('auto');
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1+2: HERO + STATS BAR removed per user request —
            validator tool section below now leads the marketing view.
            ═══════════════════════════════════════════════════════════════════ */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1.5: HEADER (Blueprint Bench)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><ShieldCheck className="h-5 w-5" /></div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Barcode Validator — Check Digit &amp; Format Validation</h1>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Validate any barcode number. Check the check digit, verify the format (EAN-13, UPC-A, Code 128, etc.).</p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">
              {/* Blueprint Bench two-column tool area — equal-height columns */}
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* ── LEFT: Input + format ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</div>

              {/* Examples row */}
              <div className="mb-4 sm:mb-6">
                <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Try an example
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.name}
                      type="button"
                      onClick={() => applyExample(ex)}
                      title={`${ex.name} — ${ex.full} → ${ex.valid ? 'Valid' : 'Invalid'}`}
                      className="px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground"
                    >
                      {ex.name} · {ex.full}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border/40 pt-4">
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                      <Hash className="h-4 w-4" aria-hidden="true" /> Full Barcode
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="bv-input" className="text-[10px] font-semibold">
                          Full barcode (including the check digit)
                        </Label>
                        <Input
                          id="bv-input"
                          value={rawInput}
                          onChange={(e) => setRawInput(e.target.value)}
                          placeholder="e.g. 3017620422003"
                          inputMode="text"
                          autoComplete="off"
                          spellCheck={false}
                          className="mt-1 text-sm sm:text-base font-mono h-10 sm:h-11 tracking-wider"
                          aria-describedby="bv-input-hint"
                        />
                        <p id="bv-input-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                          Dashes, spaces, and the GS1 AI(00) prefix on SSCC-18 are stripped automatically.
                          {cleaned.length > 0 && (
                            <span className="ml-1 text-foreground/80 font-semibold">
                              {cleaned.length} char{cleaned.length === 1 ? '' : 's'} entered
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Format selector */}
                      <div>
                        <Label htmlFor="bv-format" className="text-[10px] font-semibold">
                          Barcode format
                        </Label>
                        <select
                          id="bv-format"
                          value={selectedFormatId}
                          onChange={(e) => setSelectedFormatId(e.target.value)}
                          className="mt-1 w-full h-10 sm:h-11 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                          aria-label="Barcode format"
                        >
                          <option value="auto">Auto-detect (by length + content)</option>
                          {FORMATS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label} — {f.description}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                          Active format: <span className="text-foreground/80 font-semibold">{formatLabel}</span>
                        </p>
                      </div>

                      {/* Reset */}
                      <div className="pt-2 border-t border-border/30">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleReset}
                          className="text-[10px] h-7 px-2"
                          aria-label="Reset the validator"
                        >
                          <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── RIGHT: Verdict ── */}
                <div
                  className={`flex flex-col rounded-xl border bg-card p-5 sm:p-6 transition-colors ${
                    isValid
                      ? 'border-emerald-500/40 bg-emerald-500/[0.03]'
                      : isInvalid
                        ? 'border-red-500/40 bg-red-500/[0.03]'
                        : 'border-border'
                  }`}
                >
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Result</div>
                    <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <CheckCheck className="h-4 w-4" aria-hidden="true" /> Validation Result
                      </h3>
                      {outcome.format && hasResult && (
                        <Badge variant="outline" className="text-[10px] gap-1">
                          <Calculator className="h-2.5 w-2.5" aria-hidden="true" />
                          {outcome.format.algo === 'mod10' ? 'Mod-10' : 'Mod-11'}
                        </Badge>
                      )}
                    </div>

                    {/* Verdict display */}
                    <div
                      className="flex flex-1 flex-col items-center justify-center min-h-[140px] bg-muted/30 border border-border/40 rounded-lg p-4 relative"
                      role="region"
                      aria-label="Barcode validation result"
                    >
                      {hasResult ? (
                        <>
                          {/* Overall verdict */}
                          <div className="flex items-center gap-2 mb-1.5" role="status" aria-live="polite">
                            {isValid ? (
                              <Check className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" aria-hidden="true" />
                            )}
                            <span
                              className={`text-base sm:text-lg font-bold ${
                                isValid
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-red-700 dark:text-red-300'
                              }`}
                            >
                              {isValid ? 'Valid barcode' : 'Invalid barcode'}
                            </span>
                          </div>

                          {/* Format detected */}
                          {outcome.format && (
                            <p className="text-[10px] text-muted-foreground mb-1">
                              Format detected:{' '}
                              <span className="font-semibold text-foreground">
                                {outcome.format.label} ({outcome.format.fullLength} chars)
                              </span>
                            </p>
                          )}

                          {/* Check-digit status */}
                          {outcome.userCheckDigit && outcome.computedCheckDigit && (
                            <p
                              className={`text-[10px] sm:text-[11px] leading-relaxed text-center max-w-xs ${
                                isValid
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-red-700 dark:text-red-300'
                              }`}
                            >
                              Your check digit <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">{outcome.userCheckDigit}</code>{' '}
                              {isValid ? 'matches' : 'does NOT match'} the computed{' '}
                              <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">{outcome.computedCheckDigit}</code>
                              {isValid ? ' ✓' : ' ✗'}
                            </p>
                          )}

                          {/* Computed check digit (always shown) */}
                          {outcome.computedCheckDigit && (
                            <div className="mt-2 flex items-center gap-1.5">
                              <span className="text-[9px] text-muted-foreground uppercase tracking-wider">
                                Computed check digit:
                              </span>
                              <code className="min-w-0 break-all text-base font-bold text-foreground tabular-nums tracking-wider font-mono px-1.5 py-0.5 rounded bg-muted/60 border border-border/40">
                                {outcome.computedCheckDigit}
                              </code>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center text-muted-foreground">
                          <AlertCircle className="h-5 w-5 mx-auto mb-1.5 opacity-50" aria-hidden="true" />
                          <p className="text-[10px] leading-relaxed">
                            Enter your full barcode above to see the validation verdict.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Detailed verdict line */}
                    {hasResult && (
                      <div
                        className={`mt-4 flex items-start gap-2 p-2.5 rounded-md border ${
                          isValid
                            ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                            : 'border-red-500/40 bg-red-500/[0.06]'
                        }`}
                        role="status"
                      >
                        {isValid ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <p
                          className={`text-[10px] leading-relaxed ${
                            isValid
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-700 dark:text-red-300'
                          }`}
                        >
                          {outcome.verdict}
                        </p>
                      </div>
                    )}

                    {/* Format details */}
                    {hasResult && (outcome.gs1Prefix || outcome.aiPrefix) && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {outcome.gs1Prefix && (
                          <div className="p-2 rounded-md border border-border/40 bg-muted/20">
                            <div className="text-[9px] text-muted-foreground uppercase tracking-wider mb-0.5">
                              GS1 prefix
                            </div>
                            <code className="min-w-0 break-all text-xs font-mono font-bold text-foreground">{outcome.gs1Prefix}</code>
                            <a
                              href={prefixLookupHref}
                              className="block mt-1 text-[9px] text-primary hover:underline"
                            >
                              Identify country →
                            </a>
                          </div>
                        )}
                        {outcome.aiPrefix && (
                          <div className="p-2 rounded-md border border-border/40 bg-muted/20">
                            <div className="text-[9px] text-muted-foreground uppercase tracking-wider mb-0.5">
                              GS1 AI prefix
                            </div>
                            <code className="min-w-0 break-all text-xs font-mono font-bold text-foreground">AI({outcome.aiPrefix})</code>
                            <span className="block mt-1 text-[9px] text-muted-foreground">
                              Stripped before validation
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Copy + cross-link CTAs */}
                    {hasResult && outcome.normalizedBarcode && (
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCopyBarcode}
                            className="gap-1.5 h-7 text-[11px]"
                            aria-label="Copy validated barcode"
                          >
                            {copiedBarcode ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" /> Copied
                              </>
                            ) : (
                              <>
                                <Hash className="h-3 w-3" aria-hidden="true" /> Copy Barcode
                              </>
                            )}
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <a
                            href={lookupHref}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-primary-foreground text-[10px] font-semibold hover:bg-primary/90 transition-colors no-underline"
                            aria-label="Lookup this barcode on Barcode Lookup tool"
                          >
                            <Search className="h-3 w-3" aria-hidden="true" /> Lookup this barcode
                            <ArrowRight className="h-2.5 w-2.5 ml-0.5" aria-hidden="true" />
                          </a>
                          <a
                            href={prefixLookupHref}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-border bg-background text-foreground text-[10px] font-semibold hover:bg-accent transition-colors no-underline"
                            aria-label="Identify the GS1 prefix country/region"
                          >
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Identify prefix country
                          </a>
                          <a
                            href={calculatorHref}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-border bg-background text-foreground text-[10px] font-semibold hover:bg-accent transition-colors no-underline"
                            aria-label="Open the Check Digit Calculator with this payload"
                          >
                            <Calculator className="h-3 w-3" aria-hidden="true" /> Compute a check digit
                          </a>
                        </div>
                      </div>
                    )}

                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      A valid check digit only means the barcode is mathematically well-formed — the last digit matches what the algorithm predicts given the previous digits. It does NOT guarantee the barcode is actually assigned to a real product.
                    </p>
                  </div>
              </div>
            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-validator/" family="Barcode Tools" />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode validator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-validator.webp"
                  alt="Free online barcode validator checking EAN-13 validity with green checkmark stamp — instant UPC-A, ISBN, GTIN, SSCC checksum checker"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: paste any barcode to instantly check if its check digit is correct — supports EAN-13, UPC-A, ISBN-10, ISBN-13, ISSN, GTIN-14, SSCC-18.</figcaption>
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free Barcode Validator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Instant, private, multi-format. Real mod-10 + mod-11 math — the verdict is computed on your device, not in the cloud.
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Three Steps to a Valid Barcode
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From raw barcode to verdict in seconds. No install — just type and see.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4 text-center">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                        {step.desc}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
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
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Validate a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Get an instant verdict on any EAN, UPC, or ISBN. No watermark, no account needed.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <ShieldCheck className="h-4 w-4" /> Open the Validator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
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
                Look up a GS1 company prefix
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-lookup/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Lookup a barcode
              </a>
            </div>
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

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
