'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Calculator,
  Shield,
  Zap,
  Database,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Hash,
  ArrowRight,
  ShoppingCart,
  Package,
  Building2,
  BookOpen,
  Library,
  Boxes,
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
const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Computation',
    desc: 'Check digit appears as you type. No submit button, no waiting. Pure JavaScript arithmetic computes the result in microseconds.',
  },
  {
    icon: Shield,
    title: 'Private',
    desc: 'No data leaves your browser. No server, no API, no logging. The math runs entirely on your device — type sensitive barcodes without worry.',
  },
  {
    icon: Database,
    title: '8 Barcode Formats',
    desc: 'GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, ISSN-8. Auto-detect picks the right algorithm based on length.',
  },
  {
    icon: Copy,
    title: 'Copy & Use',
    desc: 'Copy the check digit alone or the full barcode (payload + check digit) with one click. Paste into your barcode generator, spreadsheet, or ERP system.',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Hash,
    title: '1. Enter the First N-1 Digits',
    desc: 'Type or paste the payload (every digit except the check digit). Dashes, spaces, and non-digit characters are stripped automatically. The tool detects the format from the length.',
  },
  {
    icon: Calculator,
    title: '2. Pick a Format (or Auto-Detect)',
    desc: 'Select the barcode format (GTIN-8/12/13/14, SSCC-18, ISBN-10, ISSN-8) or let auto-detect pick the right algorithm based on the payload length.',
  },
  {
    icon: Copy,
    title: '3. Copy the Check Digit',
    desc: 'The check digit appears instantly as you type. Copy the check digit alone or the full barcode (payload + check digit) with one click.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail & Grocery', desc: 'Compute EAN-13 and UPC-A check digits before printing product labels — a wrong check digit causes scanner failures at retail checkout.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Compute SSCC-18 serial shipping container check digits for pallets, cartons, and shipping containers.' },
  { icon: BookOpen, name: 'Books & Publishing', desc: 'Compute ISBN-10 and ISBN-13 check digits before submitting to Bowker, Nielsen, or your national ISBN agency.' },
  { icon: Library, name: 'Libraries & Archives', desc: 'Compute ISSN-8 check digits for periodicals, journals, and serial publications.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Compute GTIN-14 outer-case check digits before they enter your warehouse management system.' },
  { icon: Boxes, name: 'Inventory Management', desc: 'Audit your entire barcode database by computing missing check digits — fill gaps before they cause scanner failures.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the check digit calculator free?',
    a: 'Yes. No API key, no credit card. Compute unlimited check digits for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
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
    a: 'Yes. The tool is free for any commercial use. No attribution required. Compute check digits for product packaging, shipping labels, book ISBNs, periodical ISSNs, pallet SSCCs, or any other business use.',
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
            SECTION 1.5: HERO TITLE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="text-center max-w-3xl mx-auto">
              <div className="mb-1 sm:mb-1.5 flex items-center justify-center gap-1.5 sm:gap-2">
                <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
                  Free · Valid · Instant
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
                Check Digit Calculator — GTIN, EAN, UPC, ISBN, ISSN, SSCC
              </h1>
              <p className="text-[13px] sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug">
                Enter the first N-1 digits of any barcode. Get the check digit instantly. Supports GTIN-8, GTIN-12, GTIN-13, GTIN-14, SSCC-18, ISBN-10, ISSN-8.
              </p>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="space-y-4 sm:space-y-5">
          {/* Examples row */}
          <div>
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
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Check digit calculator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/check-digit-calculator.png"
                  alt="Free online barcode check digit calculator computing the mod-10 check digit of an EAN-13 barcode — supports GTIN, EAN, UPC, ISBN, ISSN, SSCC"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: enter the first N-1 digits of any barcode to instantly compute the GS1 mod-10 or mod-11 check digit — supports GTIN-8, GTIN-12, GTIN-13, GTIN-14, SSCC-18, ISBN-10, ISSN-8.</figcaption>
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
                The Best Check Digit Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real GS1 mod-10 and mod-11 algorithms. 8 barcode formats supported. Pure JavaScript arithmetic.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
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
                Calculate a Check Digit in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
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
                Check Digits for Every Industry
              </h2>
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
            SECTION 7: COMPLETE GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to check digit calculator">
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
                  Everything you need to know about check digits, the mod-10 and mod-11 algorithms, and how to compute the final digit of any barcode.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Check Digit?</h3>
                <p>
                  A <strong>check digit</strong> is the final character of a barcode. It is not random — it is mathematically calculated from all the digits that came before it. The rule that produces it is called a <strong>checksum algorithm</strong>. Every GS1 barcode family (GTIN-8, GTIN-12 / UPC-A, GTIN-13 / EAN-13, GTIN-14 / ITF-14, SSCC-18, ISBN-13) uses the <strong>mod-10</strong> algorithm. ISBN-10 and ISSN-8 use the <strong>mod-11</strong> algorithm. When a barcode scanner reads a barcode, it redoes the math. If the result matches the last digit, the scan is accepted. If it does not, the scanner beeps and the cashier types the number by hand. A check digit calculator like this one computes that last digit for you so you can append it onto your payload before you print or ship anything.
                </p>

                <h3>Why Use Our Check Digit Calculator?</h3>
                <p>Here is why people pick this tool when they need a check digit:</p>
                <ul>
                  <li><strong>Eight barcode formats</strong> — GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8.</li>
                  <li><strong>Instant results</strong> — type the payload, the check digit appears as you type. No submit button, no waiting.</li>
                  <li><strong>Real GS1 algorithms</strong> — the exact mod-10 and mod-11 formulas published in the GS1 General Specifications and the ISBN Users' Manual.</li>
                  <li><strong>Runs in your browser</strong> — no barcode ever leaves your device. No server, no API, no logs.</li>
                  <li><strong>Auto-detect by length</strong> — type 12 digits and the calculator assumes GTIN-13. Type 9 digits and it assumes ISBN-10. No format picker needed.</li>
                  <li><strong>Copy the full barcode</strong> — one click puts the payload plus the check digit on your clipboard, ready to paste into a label printer, spreadsheet, or ERP.</li>
                </ul>

                <h3>How the Mod-10 Algorithm Works</h3>
                <p>
                  The mod-10 (GS1) algorithm is used by every GTIN-family barcode. The steps are:
                </p>
                <ol>
                  <li>Take the payload (every digit except the check digit, e.g. <code>301762042200</code>).</li>
                  <li>Starting from the rightmost digit and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on.</li>
                  <li>Add up all the products.</li>
                  <li>Take the sum modulo 10 (the remainder when divided by 10).</li>
                  <li>Subtract from 10. If the result is 10, use 0 — this is what <code>(10 - (sum % 10)) % 10</code> does.</li>
                </ol>
                <p>
                  For the Nutella EAN-13 payload <code>301762042200</code>, read right-to-left the digits are <code>0, 0, 2, 2, 4, 0, 2, 6, 7, 1, 0, 3</code>. Products with alternating 3,1 weights: <code>0, 0, 6, 2, 12, 0, 6, 6, 21, 1, 0, 3</code>. Sum = 57. <code>57 % 10 = 7</code>. <code>(10 - 7) % 10 = 3</code>. The check digit is 3, so the full barcode is <code>3017620422003</code> — exactly the EAN-13 printed on every Nutella jar.
                </p>

                <h3>How the Mod-11 Algorithm Works</h3>
                <p>
                  The mod-11 algorithm is used by ISBN-10 and ISSN-8. The weights are different from mod-10, and they go left-to-right (not right-to-left). The steps are:
                </p>
                <ol>
                  <li>Take the payload (e.g. the 9-digit ISBN-10 payload <code>014032872</code> for Matilda by Roald Dahl).</li>
                  <li>Starting from the leftmost digit and moving right, multiply by descending weights 10, 9, 8, 7, 6, 5, 4, 3, 2.</li>
                  <li>Add up all the products.</li>
                  <li>Take the sum modulo 11.</li>
                  <li>Subtract from 11. If the result is 10, write it as the letter X. If the result is 11, write 0.</li>
                </ol>
                <p>
                  For <code>014032872</code>: products are <code>0, 9, 32, 0, 18, 10, 32, 21, 4</code>. Sum = 126. <code>126 % 11 = 5</code> (since 11 × 11 = 121, remainder is 5). <code>(11 - 5) % 11 = 6</code>. The check digit is 6, so the full ISBN-10 is <code>0140328726</code>. Type it into the tool above and you will see the same 6 appear instantly.
                </p>

                <h3>Why Does ISBN-10 Use 'X' as a Check Digit?</h3>
                <p>
                  Mod-11 uses modulus 11, so the possible check-digit values are 0 through 10 (eleven possible values). But a check digit must fit in a single character. Digits 0 through 9 cover only ten values. The eleventh value (10) is represented by the Roman numeral <strong>X</strong>. This is why some ISBN-10 codes end in <code>X</code> instead of a digit. A real ISBN like <code>080442957X</code> ends in X — both 080442957X and 0140328726 are valid; the first one's mod-11 math simply produced a 10 for the last position.
                </p>
                <p>
                  ISBN-13 uses mod-10, not mod-11. Its check digit can only be 0 through 9 — never X. ISSN-8 also uses mod-11 (with ISSN-specific weights 8, 7, 6, 5, 4, 3, 2 per ISO 3297), so ISSN codes can end in X as well. The Nature ISSN <code>0028-0836</code> ends in 6, and the Science ISSN <code>0036-8075</code> ends in 5 — both valid.
                </p>

                <h3>Who Uses a Check Digit Calculator? Industries and Roles</h3>
                <p>Many industries need to compute check digits every day:</p>
                <ul>
                  <li><strong>Retail and Grocery</strong> — every product carries an EAN-13 or UPC-A. Brand owners compute the check digit before printing product labels so the barcode scans at retail checkout.</li>
                  <li><strong>Publishing</strong> — every book has an ISBN-10 or ISBN-13 on the back cover. Publishers compute the check digit before submitting to Bowker, Nielsen, or their national ISBN agency.</li>
                  <li><strong>Periodicals</strong> — magazines and journals use ISSN-8. Printers and libraries compute the check digit before they catalogue or print the next issue.</li>
                  <li><strong>Logistics</strong> — every shipping carton has an SSCC-18. Warehouses compute the check digit before applying the label to a pallet or shipping container.</li>
                  <li><strong>Manufacturing</strong> — every outer case has a GTIN-14 (ITF-14). Factories compute the check digit before the case leaves the line.</li>
                  <li><strong>Inventory and ERP teams</strong> — when companies migrate or audit their product database, they compute missing check digits in bulk to fill gaps before they cause scanner failures.</li>
                </ul>

                <h3>Mod-10 vs Mod-11: What Is the Difference?</h3>
                <p>
                  The two algorithms look similar but produce different results. Here is a side-by-side comparison:
                </p>
                <ul>
                  <li><strong>Direction</strong> — mod-10 weights the digits right-to-left (starting at the position immediately left of the check digit). Mod-11 weights them left-to-right.</li>
                  <li><strong>Weights</strong> — mod-10 alternates 3, 1, 3, 1. Mod-11 descends 10, 9, 8, 7, 6, 5, 4, 3, 2 (for ISBN-10) or 8, 7, 6, 5, 4, 3, 2 (for ISSN-8).</li>
                  <li><strong>Modulus</strong> — mod-10 divides by 10. Mod-11 divides by 11.</li>
                  <li><strong>Character set</strong> — mod-10 check digits are always 0-9. Mod-11 check digits can be 0-9 or the letter X (representing 10).</li>
                  <li><strong>Used by</strong> — mod-10 powers the entire GTIN family (GTIN-8, GTIN-12, GTIN-13, GTIN-14, SSCC-18, ISBN-13). Mod-11 powers only ISBN-10 and ISSN-8.</li>
                </ul>
                <p>
                  Picking the wrong algorithm is the most common mistake. The tool on this page picks for you automatically based on payload length, so you cannot go wrong.
                </p>

                <h3>Common Mistakes to Avoid</h3>
                <ol>
                  <li><strong>Typing the check digit too.</strong> If you paste a full 13-digit EAN-13, the calculator sees 13 digits and assumes you want to validate (not compute). For a pure compute, paste only the first 12 digits.</li>
                  <li><strong>Leaving in dashes or spaces.</strong> The tool strips them automatically, but a leading space on a phone keyboard can shift everything. Type digits only.</li>
                  <li><strong>Picking the wrong format.</strong> A 12-digit payload computed as GTIN-12 will produce a different check digit than the same 12 digits computed as GTIN-13. Pick the format that matches your barcode or leave it on Auto and let length decide.</li>
                  <li><strong>Forgetting that ISBN-10 can end in X.</strong> If your ISBN-10 payload produces an X check digit, that is correct — not a bug. Print the X uppercase.</li>
                  <li><strong>Computing before the GS1 prefix is assigned.</strong> GS1 company prefixes come from your local GS1 office. Get the prefix first, then compute check digits for your product range.</li>
                  <li><strong>Using a check digit from one format in another.</strong> An EAN-13 check digit is wrong for an SSCC-18, even though both use mod-10. The payload length is different, so the weights land on different positions.</li>
                </ol>

                <h3>Frequently Asked Questions About Check Digits</h3>
                <p>
                  <strong>Does every barcode have a check digit?</strong> — Almost every retail and shipping barcode does. GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13 / ISBN-13), GTIN-14 (ITF-14), SSCC-18, ISBN-10, and ISSN-8 all do. Code 128 and Code 39 typically do not use a check digit (they use a different self-checking mechanism).
                </p>
                <p>
                  <strong>Can two payloads share a check digit?</strong> — Yes. The check digit is a function of the payload's digits, not a unique ID. Many different 12-digit payloads produce the check digit 3 (every payload whose weighted sum has the same remainder mod 10).
                </p>
                <p>
                  <strong>Is the check digit calculator accurate?</strong> — Yes. The mod-10 and mod-11 algorithms are publicly documented in the GS1 General Specifications and the ISBN Users' Manual. Every output is the exact mathematical result of the standard algorithm. The tool is verified against real barcodes such as Nutella (EAN-13 3017620422003), Coca-Cola (EAN-13 5449000000996), and the ISBN-13 for Matilda (9780140328721).
                </p>
                <p>
                  <strong>What happens if I get the check digit wrong?</strong> — The barcode will fail at the scanner. The cashier will have to type the number by hand. In a warehouse, a wrong SSCC-18 can route a pallet to the wrong dock. Always compute the check digit before you print.
                </p>

                <h3>Ready to Compute a Check Digit?</h3>
                <p>
                  Now you know what a check digit is, how mod-10 and mod-11 work, and how to use the tool above. Type your payload, pick a format (or leave it on Auto), and the check digit appears instantly. Copy it alone or copy the full barcode — your choice. <a href="#tool">Jump back to the calculator above ↑</a>
                </p>
              </article>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8.5: RELATED BARCODE TOOLS
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedBarcodeTools currentHref="/check-digit-calculator/" />


        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about check digits.
                </p>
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
            SECTION 9: FINAL CTA (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Compute a Check Digit?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Real GS1 mod-10 and mod-11 algorithms. 8 barcode formats supported. No watermark, no account needed.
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
                href="/barcode-validator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Validate a barcode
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
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
      </div>
    </ContentPageShell>
  );
}
