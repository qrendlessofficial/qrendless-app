'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Package,
  Shield,
  Star,
  Zap,
  Download,
  Copy,
  Check,
  Hash,
  Settings,
  AlertTriangle,
  AlertCircle,
  Building2,
  Truck,
  Boxes,
  ShoppingCart,
  FileDown,
  ArrowRight,
  Sparkles,
  Loader2,
  Database,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── SSCC-18 spec ─────────────────────────────────────────────────────────
// SSCC-18 = 1-digit extension + 7-digit GS1 Company Prefix + 9-digit serial
//         + 1-digit mod-10 check digit   = 18 digits total
// Human-readable form: (00)0XXXXXXXXXXXXXXX (AI 00 prepended)
const PREFIX_LENGTH = 7;
const SERIAL_LENGTH = 9;
const MAX_BATCH = 1000;
const MAX_SERIAL = 999999999; // largest 9-digit serial

// ─── mod-10 (GS1 / GTIN family): weights 3,1,3,1,... from rightmost payload ─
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

// ─── Result row type ───────────────────────────────────────────────────────
interface SSCCRow {
  index: number; // 1-based
  sscc18: string; // 18-digit code
  humanReadable: string; // (00)0XXXXXXXXXXXXXXX
}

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

// ─── Download helper (creates a blob URL and triggers a download) ─────────
function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ─── Marketing data ────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Package, label: 'SSCC-18 Standard', detail: 'GS1 Application Identifier (00)' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No server roundtrip' },
  { icon: Star, label: 'No Signup Needed', detail: 'Free forever' },
  { icon: Zap, label: 'Batch Generation', detail: 'Up to 1000 SSCCs at once' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Batch Generation',
    desc: 'Generate up to 1000 SSCC-18 codes in one click. Each serial number auto-increments by 1, and each check digit is computed using the real GS1 mod-10 algorithm.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Package,
    title: 'Real GS1 Format',
    desc: 'SSCC-18 = AI(00) + 1-digit extension + 7-digit GS1 Company Prefix + 9-digit serial number + 1-digit mod-10 check digit. The full 18-digit code is GS1-compliant and scannable by every WMS and ERP system.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Download,
    title: 'CSV + TXT Export',
    desc: 'Download the generated SSCCs as a CSV file (with index, full code, and human-readable columns) for your warehouse management system, or as plain text (one SSCC per line) for label printers.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All generation runs in your browser. Your GS1 Company Prefix and serial numbers never leave your device — no server, no logging, no tracking.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Settings,
    title: '1. Enter Your GS1 Prefix',
    desc: "Type your 7-digit GS1 Company Prefix (issued by your local GS1 Member Organization — e.g., GS1 US, GS1 UK, GS1 Germany).",
  },
  {
    icon: Hash,
    title: '2. Pick Extension + Serial',
    desc: 'Pick the extension digit (0-9, used to increase capacity) and the starting 9-digit serial number. The tool auto-pads with leading zeros.',
  },
  {
    icon: Download,
    title: '3. Generate & Export',
    desc: 'Pick the count (1-1000), click Generate. Each serial increments by 1, the mod-10 check digit is computed for each, and the full SSCC-18 codes appear in a table — ready to copy or download as CSV/TXT.',
  },
];

const USE_CASES = [
  { icon: Package, name: 'Shipping & Logistics', desc: 'Generate SSCC-18 labels for pallets and shipping containers. Required by every major retailer (Walmart, Target, Costco, Tesco) for advanced shipping notices (ASN).' },
  { icon: Building2, name: 'Warehouse Management', desc: 'Generate batches of SSCC-18 codes for your WMS (SAP, Oracle, Manhattan). Each pallet gets a unique serial so you can track it through the warehouse.' },
  { icon: Truck, name: 'Cross-Docking', desc: 'Pre-generate SSCC-18 labels for cross-dock operations. Apply the label at receiving, scan it through sortation, and confirm delivery with the same code.' },
  { icon: Boxes, name: 'Cycle Counting', desc: 'Use SSCC-18 codes for cycle-count pallet identification. Each pallet has a unique serial that ties back to your inventory system.' },
  { icon: ShoppingCart, name: 'Retail Compliance', desc: 'Meet retailer vendor compliance requirements (Walmart mandates SSCC-18 on every pallet). Generate, print, apply, ship.' },
  { icon: FileDown, name: 'ASN Generation', desc: 'Generate the SSCC-18 codes you need for your Advance Shipping Notice (EDI 856) before the truck leaves the dock.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the SSCC-18 generator free?',
    a: 'Yes. No signup, no API key, no credit card. Generate unlimited SSCC-18 codes free forever — for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
  },
  {
    q: 'What is an SSCC-18?',
    a: 'The Serial Shipping Container Code (SSCC-18) is an 18-digit GS1 identification number used to identify logistic units (pallets, cartons, shipping containers). It is required by major retailers for ASN (Advance Shipping Notice) compliance.',
  },
  {
    q: 'What is the structure of an SSCC-18?',
    a: 'SSCC-18 = 1-digit extension digit + 7-digit GS1 Company Prefix + 9-digit serial number + 1-digit mod-10 check digit. The GS1 Application Identifier (00) is prepended for human-readable display.',
  },
  {
    q: 'What is the extension digit?',
    a: 'The extension digit is a single digit (0-9) that increases the capacity of the SSCC-18. It is typically 0 for standard use, but you can use 1-9 to segment different product lines, facilities, or shipping lanes.',
  },
  {
    q: 'Where do I get a GS1 Company Prefix?',
    a: "From your local GS1 Member Organization — GS1 US (gs1us.org), GS1 UK (gs1uk.org), GS1 Germany (gs1-germany.de), etc. Prefixes are licensed annually and range from 6-12 digits depending on your company size.",
  },
  {
    q: 'How is the check digit computed?',
    a: 'The check digit is computed using the mod-10 (sometimes called the "GS1 check digit") algorithm: multiply digits alternately by 3 and 1 from right-to-left, sum the products, and the check digit makes the total a multiple of 10.',
  },
  {
    q: 'Are the generated SSCC-18 codes globally unique?',
    a: 'Yes — as long as your GS1 Company Prefix is valid and your serial numbers do not repeat within the same prefix, every SSCC-18 is globally unique. The GS1 system guarantees uniqueness through the combination of company prefix + serial number.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. All generation runs in your browser. Your GS1 Company Prefix and serial numbers never leave your device — no server, no logging, no tracking.',
  },
];

// ─── Try-it examples ──────────────────────────────────────────────────────
interface ExamplePreset {
  name: string;
  extension: string;
  prefix: string;
  startSerial: string;
  count: number;
}
const EXAMPLES: ExamplePreset[] = [
  {
    name: 'Sample Company Prefix 1234567',
    extension: '0',
    prefix: '1234567',
    startSerial: '000000001',
    count: 10,
  },
  {
    name: 'GS1 US Demo 0370000',
    extension: '0',
    prefix: '0370000',
    startSerial: '000000001',
    count: 5,
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function SSCCGeneratorClient() {
  // ── Tool state ──
  const [extension, setExtension] = useState('0');
  const [prefix, setPrefix] = useState('');
  const [startSerial, setStartSerial] = useState('000000001');
  const [count, setCount] = useState('10');
  const [results, setResults] = useState<SSCCRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [copiedRow, setCopiedRow] = useState<number | null>(null);

  // ── bwip-js preview state ──
  const [bwipReady, setBwipReady] = useState(false);
  const bwipjsRef = useRef<unknown>(null);
  const previewRefs = useRef<Array<HTMLCanvasElement | null>>([]);

  useEffect(() => {
    import('bwip-js')
      .then((mod) => {
        bwipjsRef.current = mod.default || mod;
        setBwipReady(true);
      })
      .catch(() => {});
  }, []);

  // ── Derived: cleaned inputs ──
  const cleanPrefix = useMemo(() => prefix.replace(/\D/g, '').slice(0, PREFIX_LENGTH), [prefix]);
  // Serial is 9 digits; allow the user to type fewer, we pad on generate.
  const cleanSerialRaw = useMemo(() => startSerial.replace(/\D/g, '').slice(0, SERIAL_LENGTH), [startSerial]);
  const paddedSerial = useMemo(
    () => cleanSerialRaw.padStart(SERIAL_LENGTH, '0'),
    [cleanSerialRaw]
  );
  const cleanCount = useMemo(() => {
    const n = parseInt(count.replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n < 1) return 1;
    if (n > MAX_BATCH) return MAX_BATCH;
    return n;
  }, [count]);

  // ── Validation ──
  const prefixValid = cleanPrefix.length === PREFIX_LENGTH;
  const serialValid = paddedSerial.length === SERIAL_LENGTH;
  const startSerialNum = useMemo(() => parseInt(paddedSerial, 10), [paddedSerial]);
  const willWrap = startSerialNum + cleanCount - 1 > MAX_SERIAL;
  const canGenerate = prefixValid && serialValid;

  // ── Generate handler ──
  const handleGenerate = useCallback(() => {
    setError(null);
    setWarn(null);

    if (!prefixValid) {
      setError(`GS1 Company Prefix must be exactly ${PREFIX_LENGTH} digits (numeric only). You entered ${cleanPrefix.length} digit${cleanPrefix.length === 1 ? '' : 's'}.`);
      setResults([]);
      return;
    }
    if (!serialValid) {
      setError(`Starting serial must be exactly ${SERIAL_LENGTH} digits (numeric only).`);
      setResults([]);
      return;
    }

    const start = startSerialNum;
    const cnt = cleanCount;
    if (start + cnt - 1 > MAX_SERIAL) {
      setWarn(`Warning: starting serial ${paddedSerial} + count ${cnt} exceeds the 9-digit maximum (${MAX_SERIAL}). Serials will wrap back to 000000001 — codes at the wrap boundary will repeat. Reduce the count or pick a smaller starting serial.`);
    }

    const rows: SSCCRow[] = [];
    for (let i = 0; i < cnt; i++) {
      const serialNum = start + i;
      const wrapped = serialNum > MAX_SERIAL ? serialNum - (MAX_SERIAL + 1) : serialNum;
      const serialStr = String(wrapped).padStart(SERIAL_LENGTH, '0');
      const payload = extension + cleanPrefix + serialStr; // 17 digits
      const check = computeMod10(payload);
      const sscc18 = payload + check; // 18 digits
      rows.push({
        index: i + 1,
        sscc18,
        humanReadable: `(00)${sscc18}`,
      });
    }
    setResults(rows);
  }, [prefixValid, serialValid, cleanPrefix, cleanCount, startSerialNum, extension, paddedSerial]);

  // ── Apply an example preset ──
  const applyExample = useCallback((ex: ExamplePreset) => {
    setExtension(ex.extension);
    setPrefix(ex.prefix);
    setStartSerial(ex.startSerial);
    setCount(String(ex.count));
    setError(null);
    setWarn(null);
    // Trigger a generation after state propagates
    setTimeout(() => {
      const start = parseInt(ex.startSerial.padStart(SERIAL_LENGTH, '0'), 10);
      const rows: SSCCRow[] = [];
      for (let i = 0; i < ex.count; i++) {
        const serialNum = start + i;
        const wrapped = serialNum > MAX_SERIAL ? serialNum - (MAX_SERIAL + 1) : serialNum;
        const serialStr = String(wrapped).padStart(SERIAL_LENGTH, '0');
        const p = ex.extension + ex.prefix + serialStr;
        const check = computeMod10(p);
        const sscc18 = p + check;
        rows.push({ index: i + 1, sscc18, humanReadable: `(00)${sscc18}` });
      }
      setResults(rows);
    }, 0);
  }, []);

  // ── Copy per row ──
  const handleCopyRow = useCallback(async (row: SSCCRow) => {
    const ok = await copyText(row.sscc18);
    if (ok) {
      setCopiedRow(row.index);
      setTimeout(() => setCopiedRow(null), 1500);
    }
  }, []);

  // ── Copy all (one per line) ──
  const handleCopyAll = useCallback(async () => {
    if (results.length === 0) return;
    const text = results.map((r) => r.sscc18).join('\n');
    const ok = await copyText(text);
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1500);
    }
  }, [results]);

  // ── Copy all as CSV ──
  const buildCsv = useCallback((rows: SSCCRow[]) => {
    const header = 'index,sscc18,human_readable';
    const body = rows.map((r) => `${r.index},${r.sscc18},${r.humanReadable}`).join('\n');
    return `${header}\n${body}`;
  }, []);

  const handleCopyCsv = useCallback(async () => {
    if (results.length === 0) return;
    const csv = buildCsv(results);
    const ok = await copyText(csv);
    if (ok) {
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 1500);
    }
  }, [results, buildCsv]);

  // ── Download CSV ──
  const handleDownloadCsv = useCallback(() => {
    if (results.length === 0) return;
    const csv = buildCsv(results);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(csv, `sscc18-batch-${stamp}.csv`, 'text/csv;charset=utf-8');
  }, [results, buildCsv]);

  // ── Download TXT ──
  const handleDownloadTxt = useCallback(() => {
    if (results.length === 0) return;
    const text = results.map((r) => r.sscc18).join('\n');
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(text, `sscc18-batch-${stamp}.txt`, 'text/plain;charset=utf-8');
  }, [results]);

  // ── Render barcode previews via bwip-js (top 3 results) ──
  const previewRows = useMemo(() => results.slice(0, 3), [results]);

  useEffect(() => {
    if (!bwipReady || previewRows.length === 0) return;
    const bwipjs = bwipjsRef.current as
      | { toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void }
      | null;
    if (!bwipjs) return;
    const timer = setTimeout(() => {
      previewRefs.current.forEach((canvas, i) => {
        if (!canvas) return;
        const row = previewRows[i];
        if (!row) return;
        try {
          // bwip-js `sscc18` bcid expects AI(00) + 18 digits (the catalog sample
          // is `(00)123456789012345675`, so we pass the full form).
          bwipjs.toCanvas(canvas, {
            bcid: 'sscc18',
            text: row.humanReadable,
            scale: 2,
            height: 8,
            includetext: true,
            textxalign: 'center',
            paddingwidth: 4,
            paddingheight: 2,
          });
        } catch {
          // If a particular code fails to render, skip silently.
        }
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [bwipReady, previewRows]);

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
                    Real GS1 SSCC-18 · Mod-10 Math · Unlimited
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free SSCC-18 Generator
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Generate valid Serial Shipping Container Codes for pallets, cartons, and shipping
                containers. Enter your GS1 Company Prefix + extension + starting serial + count — get
                up to 1000 SSCC-18 codes with auto-computed check digits. 100% browser-based, no signup.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">1000</span>
                  <span className="text-[10px] text-white/60">/ Batch</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">&infin;</span>
                  <span className="text-[10px] text-white/60">Batches</span>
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
                  SSCC-18 Generator
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Enter Your GS1 Prefix &amp; Generate a Batch
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Type your 7-digit GS1 Company Prefix, pick the extension + starting serial, set the
                  count, and click Generate. Each serial auto-increments and each check digit is
                  computed with the real GS1 mod-10 algorithm.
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
                      title={`${ex.name} — extension ${ex.extension}, prefix ${ex.prefix}, start ${ex.startSerial}, count ${ex.count}`}
                      className="px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground"
                    >
                      {ex.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input form card */}
              <Card className="border-border/40 shadow-sm mb-4 sm:mb-6">
                <CardContent className="p-4 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {/* Extension digit */}
                    <div>
                      <Label htmlFor="sscc-extension" className="text-[10px] font-semibold">
                        Extension digit (0-9)
                      </Label>
                      <select
                        id="sscc-extension"
                        value={extension}
                        onChange={(e) => setExtension(e.target.value)}
                        className="mt-1 w-full h-10 sm:h-11 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                        aria-label="Extension digit (0-9)"
                      >
                        {Array.from({ length: 10 }, (_, i) => String(i)).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        Single digit (default 0). Use 1-9 to segment lanes.
                      </p>
                    </div>

                    {/* GS1 Company Prefix */}
                    <div>
                      <Label htmlFor="sscc-prefix" className="text-[10px] font-semibold">
                        GS1 Company Prefix (7 digits) <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="sscc-prefix"
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        placeholder="e.g. 1234567"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={PREFIX_LENGTH}
                        className={`mt-1 text-sm sm:text-base font-mono h-10 sm:h-11 tracking-wider ${
                          prefix.length === 0
                            ? ''
                            : prefixValid
                            ? 'border-emerald-500/40'
                            : 'border-amber-500/50'
                        }`}
                        aria-describedby="sscc-prefix-hint"
                      />
                      <p id="sscc-prefix-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        {cleanPrefix.length === PREFIX_LENGTH ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            ✓ {cleanPrefix.length}/{PREFIX_LENGTH} digits
                          </span>
                        ) : (
                          <span>
                            {cleanPrefix.length}/{PREFIX_LENGTH} digits · numeric only
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Starting serial */}
                    <div>
                      <Label htmlFor="sscc-serial" className="text-[10px] font-semibold">
                        Starting serial (9 digits)
                      </Label>
                      <Input
                        id="sscc-serial"
                        value={startSerial}
                        onChange={(e) => setStartSerial(e.target.value)}
                        placeholder="e.g. 000000001"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={SERIAL_LENGTH}
                        className="mt-1 text-sm sm:text-base font-mono h-10 sm:h-11 tracking-wider"
                        aria-describedby="sscc-serial-hint"
                      />
                      <p id="sscc-serial-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        Auto-padded to 9 digits. Padded: <span className="font-mono text-foreground/80">{paddedSerial}</span>
                      </p>
                    </div>

                    {/* Count */}
                    <div>
                      <Label htmlFor="sscc-count" className="text-[10px] font-semibold">
                        Count (1-{MAX_BATCH})
                      </Label>
                      <Input
                        id="sscc-count"
                        value={count}
                        onChange={(e) => setCount(e.target.value)}
                        placeholder="e.g. 10"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={4}
                        className="mt-1 text-sm sm:text-base font-mono h-10 sm:h-11 tracking-wider"
                        aria-describedby="sscc-count-hint"
                      />
                      <p id="sscc-count-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        Effective: <span className="font-semibold text-foreground/80">{cleanCount}</span> SSCC{cleanCount === 1 ? '' : 's'} · capped at {MAX_BATCH}
                        {willWrap && (
                          <span className="ml-1 text-amber-600 dark:text-amber-400 font-semibold">
                            · wraps past 999999999
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Validation / errors / warnings */}
                  {(error || warn) && (
                    <div className="mt-4 space-y-2">
                      {error && (
                        <div className="flex items-start gap-2 p-2.5 rounded-md border border-red-500/40 bg-red-500/[0.06]" role="status">
                          <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                          <p className="text-[10px] text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                        </div>
                      )}
                      {warn && (
                        <div className="flex items-start gap-2 p-2.5 rounded-md border border-amber-500/40 bg-amber-500/[0.06]" role="status">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                          <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed">{warn}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Generate button */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button
                      onClick={handleGenerate}
                      disabled={!canGenerate}
                      className="gap-1.5 h-9 sm:h-10 text-xs sm:text-sm"
                      aria-label="Generate SSCC-18 batch"
                    >
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Generate {cleanCount} SSCC{cleanCount === 1 ? '' : 's'}
                    </Button>
                    <span className="text-[10px] text-muted-foreground">
                      {canGenerate ? (
                        <>Ready — extension <span className="font-mono">{extension}</span> · prefix <span className="font-mono">{cleanPrefix}</span> · start <span className="font-mono">{paddedSerial}</span></>
                      ) : (
                        <>Fill in the GS1 Company Prefix (7 digits) to enable generation.</>
                      )}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Preview thumbnails (top 1-3 results) */}
              {previewRows.length > 0 && (
                <Card className="border-border/40 shadow-sm mb-4 sm:mb-6">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center gap-1.5 mb-3">
                      <Package className="h-4 w-4" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-foreground">Live preview (first {previewRows.length} SSCC{previewRows.length === 1 ? '' : 's'})</h3>
                      <Badge variant="outline" className="ml-auto text-[10px] gap-1">
                        <Database className="h-2.5 w-2.5" aria-hidden="true" />
                        bwip-js · sscc18
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {previewRows.map((row, i) => (
                        <div
                          key={`preview-${row.index}`}
                          className="flex flex-col items-center gap-1 p-3 rounded-md border border-border/40 bg-background"
                        >
                          <div className="text-[9px] text-muted-foreground uppercase tracking-wider">
                            #{row.index}
                          </div>
                          <canvas
                            ref={(el) => {
                              previewRefs.current[i] = el;
                            }}
                            className="w-full h-auto max-w-[200px] bg-white"
                            aria-label={`Rendered SSCC-18 barcode for ${row.sscc18}`}
                          />
                          <code className="text-[10px] font-mono text-foreground/80 break-all">
                            {row.humanReadable}
                          </code>
                        </div>
                      ))}
                    </div>
                    {!bwipReady && (
                      <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Loading barcode engine…
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Results table + bulk actions */}
              {results.length > 0 && (
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    {/* Bulk actions bar */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <Hash className="h-4 w-4" aria-hidden="true" />
                        Generated SSCC-18 codes ({results.length})
                      </h3>
                      <div className="ml-auto flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCopyAll}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Copy all SSCC-18 codes, one per line"
                        >
                          {copiedAll ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" /> Copy all (one per line)
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCopyCsv}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Copy all SSCC-18 codes as CSV"
                        >
                          {copiedCsv ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" /> Copy as CSV
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDownloadCsv}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Download SSCC-18 batch as CSV"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" /> Download CSV
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDownloadTxt}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Download SSCC-18 batch as TXT"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" /> Download TXT
                        </Button>
                      </div>
                    </div>

                    {/* Results table */}
                    <div
                      className="max-h-96 overflow-y-auto rounded-md border border-border/40"
                      role="region"
                      aria-label="Generated SSCC-18 codes table"
                    >
                      <table className="w-full text-xs sm:text-sm">
                        <thead className="sticky top-0 bg-muted/60 backdrop-blur z-10">
                          <tr className="text-left">
                            <th scope="col" className="px-2 sm:px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-12">#</th>
                            <th scope="col" className="px-2 sm:px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">SSCC-18</th>
                            <th scope="col" className="px-2 sm:px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Human-readable</th>
                            <th scope="col" className="px-2 sm:px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-16 text-right">Copy</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.map((row) => (
                            <tr key={row.index} className="border-t border-border/30 hover:bg-muted/30">
                              <td className="px-2 sm:px-3 py-1.5 text-muted-foreground tabular-nums">{row.index}</td>
                              <td className="px-2 sm:px-3 py-1.5">
                                <code className="font-mono text-foreground tracking-wider text-[11px] sm:text-xs break-all">{row.sscc18}</code>
                              </td>
                              <td className="px-2 sm:px-3 py-1.5 hidden sm:table-cell">
                                <code className="font-mono text-muted-foreground text-[11px] break-all">{row.humanReadable}</code>
                              </td>
                              <td className="px-2 sm:px-3 py-1.5 text-right">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleCopyRow(row)}
                                  className="h-7 w-7 p-0"
                                  aria-label={`Copy SSCC-18 code ${row.sscc18}`}
                                >
                                  {copiedRow === row.index ? (
                                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                                  ) : (
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                  )}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <p className="mt-3 text-[10px] text-muted-foreground leading-relaxed">
                      Tip: paste these into your label-printing software (Zebra ZPL, BarTender, NiceLabel)
                      or your WMS. The CSV is header-prefixed for direct import into Excel / Google Sheets.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="SSCC-18 generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/sscc-generator.png"
                  alt="Free SSCC-18 serial shipping container code generator producing pallet barcode labels — GS1 logistics unit barcode creator"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate SSCC-18 serial shipping container codes for pallets and logistics units — GS1 standard, mod-10 check digit, free and unlimited.</figcaption>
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
                The Best Free SSCC-18 Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Batch generation, real GS1 mod-10 math, CSV/TXT export. Pure JavaScript arithmetic —
                everything runs on your device, nothing leaves your browser.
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
                Three Steps to a Batch of SSCC-18 Codes
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From GS1 prefix to printable batch in seconds. No install, no signup — just type and generate.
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
                SSCC-18 Codes for Every Logistics Scenario
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From pallet labels to EDI 856 advance shipping notices — SSCC-18 is the backbone of
                modern supply-chain identification.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to SSCC-18 generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  SSCC-18 Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about SSCC-18 serial shipping container codes, logistics labels, and how to generate them free.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is an SSCC-18 Code?</h3>
                <p>
                  An SSCC-18 is an 18-digit number used to label a logistics unit such as a pallet, a big carton, or a shipping container. The letters stand for <strong>Serial Shipping Container Code</strong>, and the number 18 means it has 18 digits in total. Big shops like Walmart, Amazon, Tesco, and Target ask suppliers to put an SSCC-18 on every pallet so they can scan it at the dock and know what is inside. Think of it as a name tag for a box. When the warehouse barcode generator scans that name tag, the supply chain system knows exactly which pallet just arrived. The SSCC-18 generator on this page makes those name tags for you, free and unlimited.
                </p>

                <h3>Why Use Our Free SSCC-18 Generator?</h3>
                <p>
                  There are many ways to make SSCC-18 codes, but our tool is built to be the simplest one you will ever use. Here is what makes it special:
                </p>
                <ul>
                  <li><strong>Batch generation:</strong> make up to 1,000 SSCC-18 codes in one click.</li>
                  <li><strong>Automatic mod-10 check digit:</strong> the last digit is calculated for you, every time, with the real GS1 math.</li>
                  <li><strong>GS1 standard compliant:</strong> the codes follow the official GS1 General Specifications, so retailers will accept them.</li>
                  <li><strong>Runs in your browser:</strong> no server, no upload, no waiting. Your GS1 prefix never leaves your device.</li>
                  <li><strong>Free forever, no signup:</strong> no account, no email, no credit card. Just open the page and generate.</li>
                </ul>

                <h3>How SSCC-18 Codes Are Built: A Simple Explanation</h3>
                <p>
                  An SSCC-18 code is 18 digits long, and every part has a job. Here is how the digits break down:
                </p>
                <ul>
                  <li><strong>1-digit extension</strong> (digit 1): a number from 0 to 9. Usually 0, but you can use 1 to 9 to split batches.</li>
                  <li><strong>7-digit GS1 Company Prefix</strong> (digits 2 to 8): the unique ID GS1 gives your company.</li>
                  <li><strong>9-digit serial number</strong> (digits 9 to 17): a number you pick, like 000000001, 000000002, and so on.</li>
                  <li><strong>1-digit mod-10 check digit</strong> (digit 18): a safety digit calculated from the other 17 so scanners can catch typos.</li>
                </ul>
                <p>
                  Add them up: 1 + 7 + 9 + 1 = 18 digits. That is your SSCC-18. When you print it as a barcode, the GS1 system also adds the Application Identifier (00) in front, so humans can read it as <code>(00) 0 1234567 000000001 3</code>. The SSCC-18 check digit calculator in our tool does the mod-10 math for you, so the last digit is always correct.
                </p>

                <h3>Step-by-Step: Using the SSCC-18 Generator</h3>
                <p>
                  Making a batch of SSCC-18 codes takes less than a minute. Follow these four steps:
                </p>
                <ol>
                  <li><strong>Enter your GS1 Company Prefix.</strong> This is the 7-digit number GS1 licensed to your company. Type it in the prefix box.</li>
                  <li><strong>Pick a starting serial number.</strong> Use 000000001 for your first pallet, 000000101 for batch 2, and so on. Nine digits, padded with zeros.</li>
                  <li><strong>Choose how many to generate.</strong> You can make 1 code or up to 1,000 codes in one batch. The tool will count up from your starting serial.</li>
                  <li><strong>Copy or download the codes.</strong> Use the Copy button for quick paste, or download CSV / TXT for your warehouse management system.</li>
                </ol>
                <p>
                  That is it. No install, no signup, no rate limit. The serial shipping container code generator runs in your browser, so you can even use it offline once the page is loaded.
                </p>

                <h3>Real-World Examples of SSCC-18 in Use</h3>
                <p>
                  Here are three real ways companies use SSCC-18 codes every day:
                </p>
                <ul>
                  <li><strong>Pallet label for a retail shipment:</strong> a supplier puts <code>0 1234567 000000001 3</code> on a pallet of toys. The retailer scans it and links it to the ASN (Advance Shipping Notice) so they know which purchase order arrived.</li>
                  <li><strong>Warehouse receiving:</strong> a forklift driver scans the SSCC-18 on a pallet at the dock door. The system adds it to inventory and finds the right storage bin automatically.</li>
                  <li><strong>Cross-dock operations:</strong> a parcel hub scans SSCC-18 codes on incoming pallets and instantly sorts them onto the right outbound truck, with no manual lookup.</li>
                </ul>
                <p>
                  In every case, the SSCC-18 is the single source of truth. The pallet barcode label tells the system what the pallet is, where it came from, and where it is going.
                </p>

                <h3>Who Uses an SSCC-18 Generator? Industries and Roles</h3>
                <p>
                  An SSCC-18 generator is used across many industries. Here are the top five:
                </p>
                <ul>
                  <li><strong>Logistics &amp; Freight:</strong> freight forwarders and 3PLs print SSCC-18 codes on every pallet moving through their network.</li>
                  <li><strong>Warehousing:</strong> warehouse managers use SSCC-18 to track inbound and outbound pallets.</li>
                  <li><strong>Retail Distribution:</strong> big retailers require SSCC-18 on supplier pallets to speed up receiving.</li>
                  <li><strong>Manufacturing:</strong> factories tag finished-goods pallets with SSCC-18 before shipping to distribution centers.</li>
                  <li><strong>Customs &amp; Trade:</strong> customs brokers use SSCC-18 to identify cartons in mixed-load containers.</li>
                </ul>
                <p>
                  If your job touches a pallet, a carton, or a shipping container, you will probably meet an SSCC-18 code sooner or later. Our warehouse barcode label creator is built to make that meeting easier.
                </p>

                <h3>SSCC-18 Glossary: Key Terms Explained</h3>
                <p>
                  Here is a quick glossary of the words you will see when working with SSCC-18 codes:
                </p>
                <dl>
                  <dt><strong>SSCC-18</strong></dt>
                  <dd>Serial Shipping Container Code, an 18-digit GS1 number used to identify one logistics unit (a pallet, carton, or container).</dd>
                  <dt><strong>GS1 Company Prefix</strong></dt>
                  <dd>The 6 to 12 digit number GS1 licenses to your company. It makes your SSCC-18 codes globally unique.</dd>
                  <dt><strong>Extension Digit</strong></dt>
                  <dd>The first digit of an SSCC-18 (0 to 9). It gives you extra capacity to split batches by line, plant, or lane.</dd>
                  <dt><strong>Serial Number</strong></dt>
                  <dd>The 9-digit sequence (after the prefix) that you choose. Each pallet gets a unique serial so no two SSCC-18 codes are ever the same.</dd>
                  <dt><strong>Mod-10 Check Digit</strong></dt>
                  <dd>The last digit of an SSCC-18. It is calculated with the GS1 mod-10 algorithm so scanners can catch a mistyped digit.</dd>
                  <dt><strong>Logistics Unit</strong></dt>
                  <dd>Any unit made for transport and storage — a pallet, a carton, or a container. The SSCC-18 is the unit's name tag.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>
                  A few small habits will save you big headaches when you generate SSCC-18 codes:
                </p>
                <ul>
                  <li><strong>Keep serial numbers sequential.</strong> Start at 000000001 and count up. It is much easier to find gaps later.</li>
                  <li><strong>Never reuse SSCCs.</strong> Once a pallet has been assigned an SSCC-18, that number is retired — even if the pallet is destroyed.</li>
                  <li><strong>Label each pallet uniquely.</strong> One SSCC-18 = one pallet. Mixing pallets under one code breaks tracking.</li>
                  <li><strong>Validate before printing.</strong> Use a barcode validator or the mod-10 check digit calculator to confirm before you print 1,000 labels.</li>
                  <li><strong>Store your prefix securely.</strong> Your GS1 Company Prefix is a licensed asset. Keep it somewhere safe so only approved staff can use it.</li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>
                  Even smart teams make these four mistakes. Watch out for them:
                </p>
                <ul>
                  <li><strong>Using the wrong company prefix.</strong> If you have more than one GS1 prefix, double-check you picked the right one before generating.</li>
                  <li><strong>Reusing serial numbers.</strong> If pallet 000000001 was scrapped, do not give 000000001 to a new pallet. Pick the next free number.</li>
                  <li><strong>Forgetting the check digit.</strong> An SSCC-18 with the wrong last digit will be rejected by every modern scanner. Our SSCC-18 check digit calculator does it for you.</li>
                  <li><strong>Mixing up the extension digit.</strong> If you use extension 0 for domestic pallets and 1 for export, do not flip them by mistake. Write it down.</li>
                </ul>

                <h3>SSCC-18 Generator vs Other Methods</h3>
                <p>
                  You have a few choices when it comes to making SSCC-18 codes. Paid GS1 software is powerful but costs hundreds or thousands of dollars a year and usually needs an install or a login. Manual Excel formulas can work, but you have to write the mod-10 math yourself, and one typo in the formula can ruin a whole batch. Pre-printed label services are convenient, but you pay per label and you cannot change the serial range on the fly.
                </p>
                <p>
                  Our free SSCC-18 generator sits in the middle. It runs in any browser, has no signup, and uses the real GS1 mod-10 algorithm so the codes are always valid. You can generate a batch of 1,000 codes, download CSV or TXT, and paste them straight into your warehouse management system. It is the simplest way to make a logistics unit identifier without buying software or risking a typo in a spreadsheet.
                </p>

                <h3>Ready to Generate Your SSCC-18 Codes?</h3>
                <p>
                  You now know what an SSCC-18 is, how it is built, who uses it, and the mistakes to avoid. The only thing left is to open the tool and start generating. Use your own GS1 Company Prefix, pick a starting serial, choose how many codes you need, and download your batch in seconds. Free, no signup, no rate limit. <a href="#tool">Jump back to the generator above ↑</a>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Generate SSCC-18 Codes?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. Real GS1 mod-10 math. Batch generation up to 1000 SSCCs.
              100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Package className="h-4 w-4" /> Open the Generator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
              <a
                href="/check-digit-calculator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Compute a single check digit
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
                href="/bulk-barcode/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Bulk-generate barcode images
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
