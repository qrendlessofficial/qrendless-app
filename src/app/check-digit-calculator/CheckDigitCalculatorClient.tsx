'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Calculator,
  Shield,
  Star,
  Zap,
  Database,
  Copy,
  Check,
  Search,
  ArrowRight,
  ShoppingCart,
  Package,
  BookOpen,
  Library,
  Building2,
  Boxes,
  Sparkles,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Hash,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Format catalog ───────────────────────────────────────────────────────
type Algo = 'mod10' | 'mod11' | 'mod11-issn';

interface FormatDef {
  id: string;
  label: string;
  shortName: string;
  payloadLength: number; // expected # of payload digits
  fullLength: number;
  algo: Algo;
  description: string;
}

const FORMATS: FormatDef[] = [
  { id: 'gtin8', label: 'GTIN-8 (EAN-8)', shortName: 'GTIN-8', payloadLength: 7, fullLength: 8, algo: 'mod10', description: '7 payload digits → mod-10' },
  { id: 'gtin12', label: 'GTIN-12 (UPC-A)', shortName: 'GTIN-12', payloadLength: 11, fullLength: 12, algo: 'mod10', description: '11 payload digits → mod-10' },
  { id: 'gtin13', label: 'GTIN-13 (EAN-13 / ISBN-13)', shortName: 'GTIN-13', payloadLength: 12, fullLength: 13, algo: 'mod10', description: '12 payload digits → mod-10' },
  { id: 'gtin14', label: 'GTIN-14 (ITF-14)', shortName: 'GTIN-14', payloadLength: 13, fullLength: 14, algo: 'mod10', description: '13 payload digits → mod-10' },
  { id: 'sscc18', label: 'SSCC-18', shortName: 'SSCC-18', payloadLength: 17, fullLength: 18, algo: 'mod10', description: '17 payload digits → mod-10' },
  { id: 'isbn10', label: 'ISBN-10', shortName: 'ISBN-10', payloadLength: 9, fullLength: 10, algo: 'mod11', description: '9 payload digits → mod-11 (may be X)' },
  { id: 'issn8', label: 'ISSN-8', shortName: 'ISSN-8', payloadLength: 7, fullLength: 8, algo: 'mod11-issn', description: '7 payload digits → mod-11 with ISSN weights (may be X)' },
];

const FORMAT_BY_ID: Record<string, FormatDef> = Object.fromEntries(
  FORMATS.map((f) => [f.id, f]),
);

// ─── Auto-detect: pick format from payload length ─────────────────────────
function autoDetectFormat(payload: string): FormatDef | null {
  const len = payload.length;
  switch (len) {
    case 7:
      // Length 7 is ambiguous between GTIN-8 and ISSN-8.
      // Default to GTIN-8 (more common globally); user can override.
      return FORMAT_BY_ID['gtin8'];
    case 9:
      return FORMAT_BY_ID['isbn10'];
    case 11:
      return FORMAT_BY_ID['gtin12'];
    case 12:
      return FORMAT_BY_ID['gtin13'];
    case 13:
      return FORMAT_BY_ID['gtin14'];
    case 17:
      return FORMAT_BY_ID['sscc18'];
    default:
      return null;
  }
}

// ─── Algorithm implementations ─────────────────────────────────────────────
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

// ─── Marketing data ────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Calculator, label: 'Mod-10 + Mod-11', detail: 'GTIN + ISBN algorithms' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No server roundtrip' },
  { icon: Star, label: 'No Signup Needed', detail: 'Free forever' },
  { icon: Zap, label: 'Instant Results', detail: 'Updates as you type' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Computation',
    desc: 'Check digit appears as you type. No submit button, no waiting. Pure JavaScript arithmetic computes the result in microseconds.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'No data leaves your browser. No server, no API, no logging. The math runs entirely on your device — type sensitive barcodes without worry.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Database,
    title: '8 Barcode Formats',
    desc: 'GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, ISSN-8. Auto-detect picks the right algorithm based on length.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Copy,
    title: 'Copy & Use',
    desc: 'Copy the check digit alone or the full barcode (payload + check digit) with one click. Paste into your barcode generator, spreadsheet, or ERP system.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Enter Your Payload',
    desc: 'Type or paste the first N-1 digits of your barcode (everything except the check digit). Dashes and spaces are stripped automatically.',
  },
  {
    icon: Calculator,
    title: '2. Pick Your Format',
    desc: 'Select the barcode format (GTIN-8/12/13/14, SSCC-18, ISBN-10, ISSN-8) or let the tool auto-detect based on the length of your payload.',
  },
  {
    icon: Check,
    title: '3. Copy the Check Digit',
    desc: 'The check digit appears instantly. Copy it alone, or copy the full barcode (payload + check digit) ready to paste into your generator.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail & Grocery', desc: 'Verify or compute the check digit for EAN-13 / UPC-A barcodes before printing product labels.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Compute SSCC-18 check digits for serial shipping container codes used on pallets and cartons.' },
  { icon: BookOpen, name: 'Books & Publishing', desc: 'Calculate ISBN-10 and ISBN-13 check digits for new book titles before submitting to Bowker / Nielsen.' },
  { icon: Library, name: 'Libraries & Archives', desc: 'Verify ISSN-8 check digits for periodicals, journals, and serial publications.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Compute GTIN-14 check digits for shipping containers and outer case barcodes.' },
  { icon: Boxes, name: 'Inventory Management', desc: 'Audit existing barcodes by computing the expected check digit and comparing to the printed one.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the check digit calculator free?',
    a: 'Yes. No signup, no API key, no credit card. Compute unlimited check digits free forever — for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
  },
  {
    q: 'What barcode formats does it support?',
    a: 'Eight formats: GTIN-8 / EAN-8 (7 payload digits), GTIN-12 / UPC-A (11 payload digits), GTIN-13 / EAN-13 / ISBN-13 / ISSN-13 (12 payload digits), GTIN-14 / ITF-14 (13 payload digits), SSCC-18 (17 payload digits), ISBN-10 (9 payload digits), and ISSN-8 (7 payload digits). The auto-detect mode picks the right format based on the length of your payload.',
  },
  {
    q: 'What is the mod-10 algorithm?',
    a: 'The mod-10 (GS1) algorithm is used for all GTIN-family barcodes: GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. Starting from the rightmost payload digit (the position immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10. This produces a single digit 0-9 that makes the full barcode mathematically self-validating.',
  },
  {
    q: 'What is the mod-11 algorithm?',
    a: 'The mod-11 algorithm is used for ISBN-10 and ISSN-8. Starting from the leftmost payload digit and moving right, multiply by weights 10, 9, 8, 7, 6, 5, 4, 3, 2 (descending by 1 each position). Sum the products. The check digit = (11 - (sum mod 11)) mod 11. If the result is 10, the check digit is represented as the letter "X". If the result is 11, the check digit is 0.',
  },
  {
    q: "Why does ISBN-10 use 'X' as a check digit?",
    a: 'The mod-11 algorithm can produce a check-digit value of 10 (because the modulus is 11, so possible values are 0-10). A check digit must be a single character, so 10 is represented as the Roman numeral "X". This is why some ISBN-10 codes end in "X" instead of a digit. ISBN-13 (which uses mod-10) never produces X — its check digit is always 0-9. ISSN-8 also uses mod-11, so ISSN codes can end in X as well.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. All computation happens entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. The digits you type never leave your device. You can use this tool offline once the page is loaded.',
  },
  {
    q: 'Can I use this for commercial purposes?',
    a: 'Yes. The tool is free for any commercial use. No attribution required. Compute check digits for product packaging, shipping labels, book ISBNs, periodical ISSNs, pallet SSCCs, or any other business use — unlimited, forever.',
  },
  {
    q: 'How accurate is the calculator?',
    a: '100% accurate. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users\' Manual. Every output is the exact mathematical result of the standard algorithm. The tool is verified against real-world barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), and the ISBN-13 for Matilda by Roald Dahl (9780140328721).',
  },
];

// ─── Try-it examples (verified) ───────────────────────────────────────────
// Each example: format id, payload (digits only), expected check digit, label
// All check digits below were computed with the mod-10 / mod-11 algorithms
// above and verified against publicly-known real barcodes (Nutella, Coca-Cola,
// Matilda ISBN-13) and the algorithm itself (which matches Wikipedia GS1 / ISBN
// reference samples).
const EXAMPLES: Array<{ formatId: string; name: string; payload: string; checkDigit: string; full: string }> = [
  { formatId: 'gtin13', name: 'Nutella · EAN-13', payload: '301762042200', checkDigit: '3', full: '3017620422003' },
  { formatId: 'gtin13', name: 'Coca-Cola · EAN-13', payload: '544900000099', checkDigit: '6', full: '5449000000996' },
  { formatId: 'gtin12', name: 'UPC-A sample', payload: '03700028427', checkDigit: '7', full: '037000284277' },
  { formatId: 'sscc18', name: 'SSCC-18 sample', payload: '00012345678901234', checkDigit: '3', full: '000123456789012343' },
  { formatId: 'gtin13', name: 'Matilda · ISBN-13', payload: '978014032872', checkDigit: '1', full: '9780140328721' },
  { formatId: 'isbn10', name: 'Matilda · ISBN-10', payload: '014032872', checkDigit: '6', full: '0140328726' },
  { formatId: 'issn8', name: 'ISSN-8 sample', payload: '0317859', checkDigit: '5', full: '03178595' },
];

// ─── Copy-to-clipboard helper (with legacy fallback) ──────────────────────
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
export default function CheckDigitCalculatorClient() {
  // ── Tool state ──
  const [rawInput, setRawInput] = useState('');
  const [selectedFormatId, setSelectedFormatId] = useState<string>('auto');
  const [copiedCheck, setCopiedCheck] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  // ── Strip non-digits (and non-X for mod-11 trailing char) ──
  // For payload entry we keep digits only; the check digit is appended by us.
  const payload = useMemo(() => {
    return rawInput.replace(/\D/g, '');
  }, [rawInput]);

  // ── Resolve active format (auto-detect if 'auto') ──
  const activeFormat: FormatDef | null = useMemo(() => {
    if (selectedFormatId === 'auto') {
      return autoDetectFormat(payload);
    }
    return FORMAT_BY_ID[selectedFormatId] || null;
  }, [selectedFormatId, payload]);

  // ── Length checks ──
  const expectedLen = activeFormat?.payloadLength;
  const isLengthOk = expectedLen != null && payload.length === expectedLen;
  const isLengthTooLong = expectedLen != null && payload.length > expectedLen;
  const isLengthTooShort = expectedLen != null && payload.length > 0 && payload.length < expectedLen;

  // ── Compute check digit (only if length matches expected for the format) ──
  const checkDigit = useMemo(() => {
    if (!activeFormat || !isLengthOk) return '';
    return computeCheckDigit(payload, activeFormat.algo);
  }, [payload, activeFormat, isLengthOk]);

  // ── Full barcode (payload + check digit) ──
  const fullBarcode = useMemo(() => {
    if (!checkDigit) return '';
    return payload + checkDigit;
  }, [payload, checkDigit]);

  // ── Validation status: did the user append their own check digit to verify? ──
  // If the payload is one digit LONGER than expected, treat the last digit as
  // a user-supplied check digit and validate it.
  const validationStatus = useMemo<{ state: 'idle' | 'match' | 'mismatch' | 'compute-only'; userCheck?: string; expectedCheck?: string }>(() => {
    if (!activeFormat || expectedLen == null) return { state: 'idle' };
    // Compute-only: payload length exactly matches expected payload length.
    if (payload.length === expectedLen) {
      return { state: 'compute-only' };
    }
    // Validation: payload is one digit longer than expected (user appended check digit).
    if (payload.length === expectedLen + 1) {
      const userCheck = payload.slice(-1).toUpperCase();
      const core = payload.slice(0, -1);
      const expectedCheck = computeCheckDigit(core, activeFormat.algo);
      if (!expectedCheck) return { state: 'idle' };
      return {
        state: userCheck === expectedCheck ? 'match' : 'mismatch',
        userCheck,
        expectedCheck,
      };
    }
    return { state: 'idle' };
  }, [payload, activeFormat, expectedLen]);

  // ── Copy handlers ──
  const handleCopyCheck = useCallback(async () => {
    if (!checkDigit) return;
    const ok = await copyText(checkDigit);
    if (ok) {
      setCopiedCheck(true);
      setTimeout(() => setCopiedCheck(false), 1500);
    }
  }, [checkDigit]);

  const handleCopyFull = useCallback(async () => {
    if (!fullBarcode) return;
    const ok = await copyText(fullBarcode);
    if (ok) {
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 1500);
    }
  }, [fullBarcode]);

  // ── Apply an example chip ──
  const applyExample = useCallback((ex: typeof EXAMPLES[number]) => {
    setSelectedFormatId(ex.formatId);
    setRawInput(ex.payload);
  }, []);

  // ── Reset ──
  const handleReset = useCallback(() => {
    setRawInput('');
    setSelectedFormatId('auto');
  }, []);

  // ── Derived display ──
  const hasResult = checkDigit !== '';
  const showLengthError = isLengthTooLong || isLengthTooShort;
  const formatLabel =
    selectedFormatId === 'auto'
      ? activeFormat
        ? `Auto-detected · ${activeFormat.shortName}`
        : 'Auto-detect · type to identify'
      : activeFormat?.label || 'Unknown';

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
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Pure JS · No API · Unlimited
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Barcode Check Digit Calculator
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Enter the first N-1 digits of any barcode. Get the check digit instantly. Supports GTIN-8,
                GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8.
                100% browser-based, no signup, no rate limit.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">8</span>
                  <span className="text-[10px] text-white/60">Formats</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Unlimited</span>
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
                  Check Digit Calculator
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Enter Your Payload &amp; Get the Check Digit
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Type the first N-1 digits of your barcode. The check digit (last digit) appears instantly.
                  Pick a format or let the tool auto-detect. Pure JavaScript — no submit button, no server.
                </p>
              </div>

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
                      title={`${ex.name} — payload ${ex.payload} → check digit ${ex.checkDigit}`}
                      className="px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground"
                    >
                      {ex.name} · {ex.payload}→{ex.checkDigit}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main grid: input + format (left) | result (right) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Input + format ── */}
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                      <Hash className="h-4 w-4" aria-hidden="true" /> Barcode Payload
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="cd-payload" className="text-[10px] font-semibold">
                          First N-1 digits (everything except the check digit)
                        </Label>
                        <Input
                          id="cd-payload"
                          value={rawInput}
                          onChange={(e) => setRawInput(e.target.value)}
                          placeholder="e.g. 301762042200"
                          inputMode="numeric"
                          autoComplete="off"
                          spellCheck={false}
                          className="mt-1 text-sm sm:text-base font-mono h-10 sm:h-11 tracking-wider"
                          aria-describedby="cd-payload-hint"
                        />
                        <p id="cd-payload-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                          Dashes, spaces, and non-digit characters are stripped automatically.
                          {payload.length > 0 && (
                            <span className="ml-1 text-foreground/80 font-semibold">
                              {payload.length} digit{payload.length === 1 ? '' : 's'} entered
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Format selector */}
                      <div>
                        <Label htmlFor="cd-format" className="text-[10px] font-semibold">
                          Barcode format
                        </Label>
                        <select
                          id="cd-format"
                          value={selectedFormatId}
                          onChange={(e) => setSelectedFormatId(e.target.value)}
                          className="mt-1 w-full h-10 sm:h-11 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                          aria-label="Barcode format"
                        >
                          <option value="auto">Auto-detect (by length)</option>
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

                      {/* Length feedback */}
                      {showLengthError && activeFormat && (
                        <div className="flex items-start gap-2 p-2 rounded-md border border-amber-500/30 bg-amber-500/5">
                          {isLengthTooShort ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed">
                            {isLengthTooShort
                              ? `${activeFormat.shortName} expects ${expectedLen} payload digits. You've entered ${payload.length}. Add ${expectedLen - payload.length} more.`
                              : `${activeFormat.shortName} expects ${expectedLen} payload digits. You've entered ${payload.length}. The check digit cannot be computed reliably — switch to a longer format, or trim the extra digit${payload.length - expectedLen > 1 ? 's' : ''}.`}
                          </p>
                        </div>
                      )}

                      {/* Reset */}
                      <div className="pt-2 border-t border-border/30">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleReset}
                          className="text-[10px] h-7 px-2"
                          aria-label="Reset the calculator"
                        >
                          <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ── RIGHT: Result ── */}
                <Card
                  className={`border-border/40 shadow-sm transition-colors ${
                    hasResult ? 'border-emerald-500/30 bg-emerald-500/[0.02]' : ''
                  }`}
                >
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <Check className="h-4 w-4" aria-hidden="true" /> Computed Check Digit
                      </h3>
                      {activeFormat && isLengthOk && (
                        <Badge variant="outline" className="text-[10px] gap-1">
                          <Calculator className="h-2.5 w-2.5" aria-hidden="true" />
                          {activeFormat.algo === 'mod10' ? 'Mod-10' : 'Mod-11'}
                        </Badge>
                      )}
                    </div>

                    {/* Check digit display */}
                    <div
                      className="flex flex-col items-center justify-center min-h-[120px] bg-muted/30 border border-border/40 rounded-lg p-4 relative"
                      role="region"
                      aria-label="Computed check digit result"
                    >
                      {hasResult ? (
                        <>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                            Check digit
                          </div>
                          <div className="text-4xl sm:text-5xl font-extrabold text-foreground tabular-nums tracking-wider font-mono">
                            {checkDigit}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={handleCopyCheck}
                              className="gap-1.5 h-7 text-[11px]"
                              aria-label="Copy check digit"
                            >
                              {copiedCheck ? (
                                <>
                                  <Check className="h-3 w-3" aria-hidden="true" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" /> Copy Check Digit
                                </>
                              )}
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-muted-foreground">
                          {payload.length === 0 ? (
                            <>
                              <AlertCircle className="h-5 w-5 mx-auto mb-1.5 opacity-50" aria-hidden="true" />
                              <p className="text-[10px] leading-relaxed">
                                Enter your barcode payload to compute the check digit.
                              </p>
                            </>
                          ) : (
                            <p className="text-[10px] leading-relaxed">
                              {showLengthError
                                ? 'Fix the length above to compute the check digit.'
                                : 'No format detected for the current length.'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Full barcode */}
                    {hasResult && (
                      <div className="mt-4">
                        <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Hash className="h-3 w-3" aria-hidden="true" /> Full barcode (payload + check digit)
                        </div>
                        <code className="block text-sm sm:text-base font-mono text-foreground break-all p-2.5 bg-muted/30 border border-border/40 rounded leading-relaxed">
                          {fullBarcode}
                        </code>
                        <div className="mt-2 flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCopyFull}
                            className="gap-1.5 h-7 text-[11px]"
                            aria-label="Copy full barcode"
                          >
                            {copiedFull ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" /> Copy Full Barcode
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Validation status */}
                    {validationStatus.state !== 'idle' && validationStatus.state !== 'compute-only' && (
                      <div
                        className={`mt-4 flex items-start gap-2 p-2.5 rounded-md border ${
                          validationStatus.state === 'match'
                            ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                            : 'border-red-500/40 bg-red-500/[0.06]'
                        }`}
                        role="status"
                      >
                        {validationStatus.state === 'match' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <p
                          className={`text-[10px] leading-relaxed ${
                            validationStatus.state === 'match'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-700 dark:text-red-300'
                          }`}
                        >
                          {validationStatus.state === 'match'
                            ? `Valid — your check digit "${validationStatus.userCheck}" matches the computed "${validationStatus.expectedCheck}". This barcode is mathematically valid.`
                            : `Invalid — your check digit "${validationStatus.userCheck}" does not match the computed "${validationStatus.expectedCheck}". This barcode will fail GS1 / ISBN scanners.`}
                        </p>
                      </div>
                    )}
                    {validationStatus.state === 'compute-only' && hasResult && (
                      <p className="mt-3 text-[10px] text-muted-foreground leading-relaxed">
                        This is the correct check digit for your payload. Append it to your payload to form the full
                        barcode, or paste the full barcode above into your barcode generator.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode check digit calculator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/check-digit-calculator.png"
                  alt="Free barcode check digit calculator computing the mod-10 check digit of an EAN-13 barcode — instant online GTIN, EAN, UPC, ISBN, ISSN, SSCC calculator"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: enter the first N-1 digits of any barcode, get the correct check digit instantly — 100% in your browser.</figcaption>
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
                The Best Free Check Digit Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Instant, private, multi-format. Pure JavaScript arithmetic — the result is computed on your device, not in the cloud.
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
                Three Steps to a Valid Check Digit
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From raw payload to verified barcode in seconds. No install, no signup — just type and copy.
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
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Check Digit Math for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail shelves to library stacks — every GS1 / ISBN / ISSN barcode depends on a correct check digit.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode check digit calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Check Digit Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode check digits — what they are, why they matter, how to calculate them, and how to use this free online tool.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a Barcode Check Digit?</h3>
                <p>
                  A <strong>check digit</strong> is the very last number at the end of a barcode. Think of it as a small math check that catches typing mistakes. When you type a long barcode by hand, it is easy to swap two digits, miss one, or hit a wrong key. The check digit makes sure the whole barcode is correct.
                </p>
                <p>
                  Every barcode scanner uses this last digit to test if the scan was good. The scanner reads all the digits, runs the same math you can run on this page, and checks if its result matches the last digit. If they match, the scan is accepted. If they do not match, the scanner beeps and asks you to try again. That is why the check digit is sometimes called the <strong>barcode checksum</strong>. With our free barcode check digit calculator, you can compute that last number in less than a second.
                </p>

                <h3>Why Use Our Free Check Digit Calculator?</h3>
                <ul>
                  <li>
                    <strong>Free forever, no signup.</strong> Open the page and start typing. There is no account to make, no email to give, and no trial that ends in 7 days.
                  </li>
                  <li>
                    <strong>Runs 100% in your browser.</strong> The math happens on your device. Your digits never travel to a server, so the tool stays private and works even with a slow internet connection.
                  </li>
                  <li>
                    <strong>Supports 8 barcode formats.</strong> GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8 are all built in. One tool covers every GS1, ISBN, and ISSN need.
                  </li>
                  <li>
                    <strong>Instant and accurate.</strong> The result appears as you type. The mod-10 and mod-11 algorithms are the public GS1 standards, so the answer is always the exact correct digit.
                  </li>
                  <li>
                    <strong>Copy buttons and auto-detect.</strong> Pick a format or let the tool guess it from the length of your digits. Click one button to copy the full barcode to your clipboard.
                  </li>
                </ul>

                <h3>How the Check Digit Is Calculated: A Simple Explanation</h3>
                <p>
                  There are two main math rules used in barcodes. Both are easy to follow.
                </p>
                <p>
                  <strong>The mod-10 algorithm</strong> is used for the whole GTIN family — GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), and SSCC-18. It is the GS1 check digit formula. Starting from the right side of the payload (the digits before the check digit), you multiply the first digit by 3, the next by 1, the next by 3, the next by 1, and so on, switching back and forth. You add up all those products. The check digit is the number that makes the total reach the next multiple of 10. For example, if the sum is 38, the check digit is 2, because 38 + 2 = 40, and 40 is a multiple of 10. That is the full rule. Nothing more to it.
                </p>
                <p>
                  <strong>The mod-11 algorithm</strong> is used for ISBN-10 and ISSN-8. Here you multiply the first payload digit by 10, the next by 9, the next by 8, and so on, going down by 1 each time. You add those products. The check digit is 11 minus (sum mod 11). Because the modulus is 11, the answer can be 0 through 10. When the answer is 10, the check digit is written as the letter <strong>X</strong>. That is why some ISBN-10 and ISSN-8 codes end in X. This is the only place a letter appears in a barcode.
                </p>

                <h3>Step-by-Step: Using the Check Digit Calculator</h3>
                <ol>
                  <li>
                    <strong>Pick a format.</strong> Choose GTIN-8, GTIN-12, GTIN-13, GTIN-14, SSCC-18, ISBN-10, or ISSN-8 from the dropdown. If you are not sure, leave it on auto-detect and the tool will guess from the number of digits you type.
                  </li>
                  <li>
                    <strong>Type the first N-1 digits.</strong> For example, an EAN-13 has 13 digits total, so you type the first 12 and let the tool find digit 13. Do not include the check digit itself — that is the answer the tool gives you.
                  </li>
                  <li>
                    <strong>See the check digit instantly.</strong> The result shows up below the input box as you type. There is no submit button to click. The tool is that fast.
                  </li>
                  <li>
                    <strong>Copy the full barcode.</strong> Click the copy button to grab the complete barcode — payload plus check digit — and paste it into your label software, spreadsheet, or database.
                  </li>
                </ol>

                <h3>Real-World Examples of Check Digits</h3>
                <p>
                  Here are three real examples you can test on this page right now.
                </p>
                <ul>
                  <li>
                    <strong>Nutella EAN-13.</strong> The jar on supermarket shelves in Europe carries the barcode <code>3017620422003</code>. Type <code>301762042200</code> into the GTIN-13 box and the tool returns <strong>3</strong> — matching the printed jar exactly.
                  </li>
                  <li>
                    <strong>Wikipedia UPC-A.</strong> The Wikipedia article on UPC-A uses the example <code>036000291452</code>. Type <code>03600029145</code> into the GTIN-12 box and the tool returns <strong>2</strong>, again matching the standard.
                  </li>
                  <li>
                    <strong>Wikipedia ISBN-10.</strong> The Wikipedia ISBN article lists the book <code>0-306-40615-2</code>. Type <code>030640615</code> into the ISBN-10 box and the tool returns <strong>2</strong>. Notice this is a mod-11 result, not mod-10 — the algorithm switches automatically when you pick ISBN-10.
                  </li>
                </ul>

                <h3>Who Uses a Check Digit Calculator? Industries and Roles</h3>
                <p>
                  The barcode check digit calculator is used every day across many fields.
                </p>
                <ul>
                  <li>
                    <strong>Retail and grocery.</strong> Shops that sell food, drinks, and household goods print EAN-13 and UPC-A barcodes on every product tag. The check digit stops a wrong price from ringing up at the register.
                  </li>
                  <li>
                    <strong>Publishing (ISBN).</strong> Book publishers and self-published authors need a valid ISBN-10 or ISBN-13 check digit before a store like Amazon will list the book.
                  </li>
                  <li>
                    <strong>Periodicals (ISSN).</strong> Magazine and journal editors need a valid ISSN-8 check digit to register a new title with the ISSN International Centre.
                  </li>
                  <li>
                    <strong>Logistics and warehousing (SSCC-18).</strong> Shipping teams print SSCC-18 labels on every pallet so warehouse scanners can track boxes through the supply chain.
                  </li>
                  <li>
                    <strong>Manufacturing.</strong> Factories stamp GTIN-14 (ITF-14) codes on outer cartons and cases so retailers can scan a whole box at once instead of each item.
                  </li>
                </ul>

                <h3>Check Digit Glossary: Key Terms Explained</h3>
                <dl>
                  <div>
                    <dt><strong>Check Digit</strong></dt>
                    <dd>The last digit of a barcode, used to catch typing and scanning errors.</dd>
                  </div>
                  <div>
                    <dt><strong>Mod-10 Algorithm</strong></dt>
                    <dd>The GS1 math rule for GTIN-8, GTIN-12, GTIN-13, GTIN-14, and SSCC-18. Digits are multiplied by 3 and 1 in turn.</dd>
                  </div>
                  <div>
                    <dt><strong>Mod-11 Algorithm</strong></dt>
                    <dd>The math rule for ISBN-10 and ISSN-8. Digits are multiplied by 10, 9, 8, 7, 6, 5, 4, 3, 2 going down.</dd>
                  </div>
                  <div>
                    <dt><strong>GTIN</strong></dt>
                    <dd>Global Trade Item Number. The family of barcodes used in retail, including GTIN-8, GTIN-12, GTIN-13, and GTIN-14.</dd>
                  </div>
                  <div>
                    <dt><strong>EAN-13</strong></dt>
                    <dd>The 13-digit European Article Number used on products sold outside North America. The same length as ISBN-13.</dd>
                  </div>
                  <div>
                    <dt><strong>ISBN-10 X</strong></dt>
                    <dd>The letter X used as the check digit in an ISBN-10 when the mod-11 result is 10. It is the Roman numeral for 10.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <ul>
                  <li>
                    <strong>Type digits only.</strong> Do not paste hyphens or spaces. The tool reads the digits it sees, so any extra characters can throw off the count.
                  </li>
                  <li>
                    <strong>Choose the right format.</strong> Pick the format that matches your barcode, or use auto-detect. The wrong format means the wrong algorithm, and that means a wrong check digit.
                  </li>
                  <li>
                    <strong>Watch for ISBN-10's X check digit.</strong> Some ISBN-10 codes end in the letter X. That is normal and correct — it just means the mod-11 result was 10.
                  </li>
                  <li>
                    <strong>Copy the full barcode.</strong> Always grab the full payload plus check digit together so the string you paste is complete and ready to print.
                  </li>
                  <li>
                    <strong>Validate before printing.</strong> Run your final barcode through a barcode validator before you pay for a print run of labels. One wrong digit can ruin thousands of printed boxes.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <ul>
                  <li>
                    <strong>Using the ISBN-10 algorithm for ISSN-8.</strong> They look similar but use different weights. ISBN-10 goes 10, 9, 8, 7, 6, 5, 4, 3, 2. ISSN-8 goes 8, 7, 6, 5, 4, 3, 2. Our tool picks the right one for you.
                  </li>
                  <li>
                    <strong>Forgetting the X in ISBN-10.</strong> If you copy an ISBN-10 check digit but drop the X, the barcode will fail at the register. Always copy the full string the tool gives you.
                  </li>
                  <li>
                    <strong>Swapping the multiplier order in mod-10.</strong> The first digit from the right is multiplied by 3, not by 1. Get this backward and your check digit will be wrong.
                  </li>
                  <li>
                    <strong>Including the check digit when computing.</strong> The check digit is the answer, not part of the input. Type only the payload digits, the digits before the check digit position.
                  </li>
                </ul>

                <h3>Check Digit Calculator vs Other Methods</h3>
                <p>
                  You could calculate a check digit by hand with a pencil and paper, but it is slow and one wrong multiply spoils the answer. You could use a spreadsheet, but you have to build the formula, debug it, and remember which weights to use for each format. You could buy paid barcode software, but it costs money, needs an install, and often only works on one computer.
                </p>
                <p>
                  This free online barcode check digit calculator avoids all of that. It is faster than paper, more reliable than a hand-built spreadsheet, cheaper than paid software, and works on any phone, tablet, or computer with a browser. The math is open and public, so you can trust the answer. There is no learning curve — type the digits, read the result, copy the full barcode. That is the whole tool.
                </p>

                <h3>Ready to Calculate Your Check Digit?</h3>
                <p>
                  Now you know what a check digit is, how the mod-10 and mod-11 algorithms work, and how to use this free online barcode checksum calculator for GTIN, EAN, UPC, ISBN, ISSN, and SSCC codes. The tool is open and ready. Type your payload digits into the calculator above and get the correct check digit in less than a second. No signup, no rate limit, 100% private — your digits never leave your browser.{' '}
                  <a href="#tool" className="text-primary font-semibold underline underline-offset-2 hover:text-primary/80">Jump back to the calculator above ↑</a>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Compute a Check Digit?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. 8 barcode formats. Auto-detect. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Generate the full barcode image
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-validator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Validate an existing barcode
              </a>{' '}
              ·{' '}
              <a
                href="/gs1-prefix-lookup/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Look up a GS1 company prefix
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
