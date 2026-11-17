'use client';

import { useState, useCallback, useRef, useEffect, useDeferredValue, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Download,
  Barcode,
  Loader2,
  Settings2,
  Palette,
  Copy,
  Check,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  RotateCcw,
  Printer,
  Search,
  ImageIcon,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Barcode type catalog (100+ types matching TEC-IT, sourced from bwip-js) ───
import {
  BARCODE_CATEGORIES,
  TOTAL_BARCODE_TYPES,
  findBarcodeType,
  findBarcodeTypeBySlug,
  getBarcodeSlug,
} from '@/lib/barcode-catalog';

// ─── OPTIONAL (final closure): numeric soft keyboard for digits-only types ──
// inputMode is presentation-only (mobile keyboard layout) — zero effect on
// validation or the live-as-you-type path. Derived from the catalog `hint`
// strings (digits-only), minus types that also need letters or parentheses
// (royalmail: capital letters; onecode: 31-char form has letters; sscc18:
// GS1 AI parentheses).
const NUMERIC_ONLY_TYPES = new Set([
  'code11', 'code32', 'msi', 'telepennumeric', 'channelcode', 'flattermarken',
  'posicode', 'code2of5', 'interleaved2of5', 'itf14', 'iata2of5',
  'industrial2of5', 'matrix2of5', 'coop2of5', 'datalogic2of5', 'ean13',
  'ean8', 'upca', 'upce', 'ean2', 'ean5', 'pzn', 'postnet', 'planet',
  'identcode', 'leitcode', 'mands', 'pharmacode2', 'pharmacode', 'aztecrune',
]);

// ─── U2: color sanitizer — accept #rgb / #rrggbb with or without '#' ──────
// bwip-js rejects CSS color names ('red') and malformed hex ('#ff', '#GGGGGG')
// with a cryptic "bwip-js: invalid color" throw that kills BOTH the live
// preview and the download. Sanitizing here means invalid input falls back to
// the library default while an inline UI hint flags the typo.
const sanitizeHexColor = (raw: string): string | null => {
  const v = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(v)) return `#${v.split('').map((c) => c + c).join('')}`.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v.toLowerCase()}`;
  return null;
};

// ─── N3: ECC (error correction) support map — empirically verified ─────────
// EVERY entry below was tested against bwip-js 4.11.4 in this repo: the
// encoder ACCEPTS the option AND the value measurably changes the rendered
// output (PNG dimensions compared). Encoders that silently IGNORE eclevel
// (swissqrcode — layout fixed by the Swiss standard) or use a different scale
// (ultracode: EC1–EC11) are deliberately NOT listed — no fake controls.
type EccKind = 'letter' | 'percent' | 'level0to8' | 'hanxin';
interface EccSpec { kind: EccKind; values: string[]; }
const QRCODE_ECC: string[] = ['L', 'M', 'Q', 'H'];
const AZTEC_ECC: string[] = ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '60', '65', '70', '75', '80', '85', '90', '95'];
const PDF417_ECC: string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
const HANXIN_ECC: string[] = ['L1', 'L2', 'L3', 'L4'];
const ECC_CONFIG: Record<string, EccSpec> = {
  qrcode: { kind: 'letter', values: QRCODE_ECC },
  microqrcode: { kind: 'letter', values: QRCODE_ECC },
  gs1qrcode: { kind: 'letter', values: QRCODE_ECC },
  hibcqrcode: { kind: 'letter', values: QRCODE_ECC },
  azteccode: { kind: 'percent', values: AZTEC_ECC },
  azteccodecompact: { kind: 'percent', values: AZTEC_ECC },
  pdf417: { kind: 'level0to8', values: PDF417_ECC },
  pdf417compact: { kind: 'level0to8', values: PDF417_ECC },
  micropdf417: { kind: 'level0to8', values: PDF417_ECC },
  hibcpdf417: { kind: 'level0to8', values: PDF417_ECC },
  hibcmicropdf417: { kind: 'level0to8', values: PDF417_ECC },
  hanxin: { kind: 'hanxin', values: HANXIN_ECC },
};
const ECC_HINT: Record<EccKind, string> = {
  letter: 'L = least … H = most damage tolerance (bigger symbol)',
  percent: 'Recovery capacity in % (5–95)',
  level0to8: '0 = least … 8 = most damage tolerance',
  hanxin: 'L1 = least … L4 = most damage tolerance',
};
// N4: PDF417-family encoders that accept the verified `columns` option (0–30).
const COLUMNS_TYPES = new Set(['pdf417', 'pdf417compact', 'micropdf417', 'hibcpdf417', 'hibcmicropdf417']);

// ─── REG-1: matrix symbologies — the physical `height` option MUST NOT apply ─
// Every id below was empirically tested against bwip-js 4.11.4 (PNG dimensions
// compared with/without height): matrix codes take their geometry from the DATA
// (modules/rows × scale), and passing `height` (mm) stretches the modules into
// rectangles — qrcode rendered 150×75 (2:1 squash!) vs 150×150 square without;
// microqrcode 66×77, azteccode 114×76, hanxin 138×69, swissqrcode 391×222,
// gs1dlqrcode 335×91 … every matrix encoder below distorts or mis-shapes.
// Data Matrix/MaxiCode/DotCode/Ultracode ignore `height` (harmless, but skipped
// for consistency). STACKED symbologies (pdf417 family, code49, code16k,
// codablockf, databar-stacked family) are deliberately NOT listed — for those,
// `height` legitimately controls row height and stays user-adjustable.
const MATRIX_TYPES = new Set([
  'qrcode', 'microqrcode', 'datamatrix', 'datamatrixrectangular',
  'datamatrixrectangularextension', 'azteccode', 'azteccodecompact', 'aztecrune',
  'maxicode', 'hanxin', 'dotcode', 'ultracode', 'swissqrcode', 'codeone',
  'gs1datamatrix', 'gs1datamatrixrectangular', 'gs1qrcode', 'gs1dotcode',
  'gs1dldatamatrix', 'gs1dlqrcode', 'hibcdatamatrix', 'hibcdatamatrixrectangular',
  'hibcqrcode', 'hibcazteccode',
]);

// REG-2: relative luminance (Rec. 709) of a hex color — drives the
// dark-ink-on-transparent guardrail. Invalid input → 0 (bwip-js renders bars
// black by default, so "unknown" must be treated as dark, never light).
const hexLuminance = (raw: string): number => {
  const hex = sanitizeHexColor(raw);
  if (!hex) return 0;
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

// Photoshop-style transparency checkerboard — painted as the canvas CSS
// background so alpha pixels visibly read as "transparent" instead of
// silently matching the page. Pure CSS, no asset, no layout change.
const CHECKER_BG: Record<string, string> = {
  backgroundImage: 'conic-gradient(#d4d4d4 25%, #ffffff 0 50%, #d4d4d4 0 75%, #ffffff 0)',
  backgroundSize: '16px 16px',
};

// ─── PR-3/D5 + PR-B: friendly validation errors on the REAL error path ──────
// bwip-js throws internal strings like "bwipp.ean13badLength#6878: EAN-13 must
// be 12 or 13 digits". For the strict symbologies we map to plain-English text;
// for every other type the technical "bwipp.xxx#NNNN:" prefix is stripped and
// the underlying message is kept. This function is the ONLY place error text
// is derived from a bwipp throw — the generate catch and the download catch
// both route through it, and the live-as-you-type debounced preview calls
// generateBarcode, so every user-visible error goes through here too.
// The technical string is kept for debugging via console.debug (never
// console.error — the debounced path fires on every keystroke).
const friendlyBarcodeError = (bcid: string, e: unknown): string => {
  const raw = e instanceof Error ? e.message : String(e);
  // eslint-disable-next-line no-console -- deliberate debug-level technical trace
  console.debug('[barcode] raw bwip error:', bcid, raw);
  if (bcid === 'ean13' && /ean13/i.test(raw)) return 'EAN-13 needs 12 or 13 digits (numbers only)';
  if (bcid === 'upca' && /upca/i.test(raw)) return 'UPC-A needs 11 or 12 digits (numbers only)';
  if (bcid === 'code39' && /code39/i.test(raw)) return 'Code 39 supports A-Z, 0-9 and the symbols - . $ / + % (and space)';
  if (bcid === 'itf14' && /itf14/i.test(raw)) return 'ITF-14 needs 13 or 14 digits (numbers only)';
  if (bcid === 'ean8' && /ean8/i.test(raw)) return 'EAN-8 needs 7 or 8 digits (numbers only)';
  if (bcid === 'upce' && /upce/i.test(raw)) return 'UPC-E needs 6, 7 or 8 digits (numbers only)';
  if (bcid === 'interleaved2of5' && /interleaved2of5/i.test(raw)) return 'Interleaved 2 of 5 needs an even number of digits (numbers only)';
  if (bcid === 'pharmacode' && /pharmacode/i.test(raw)) return 'Pharmacode needs a number between 3 and 131070';
  if (bcid === 'aztecrune' && /aztecrune/i.test(raw)) return 'Aztec Rune needs a number between 0 and 255';
  return raw.replace(/^bwipp\.[a-z0-9]+#\d+:\s*/i, '') || 'Failed to generate. Check your data format.';
};

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Instant Generation', desc: 'Barcodes appear instantly as you type. No waiting, no page reload. Pure JavaScript rendering in your browser.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'No data leaves your browser. No server uploads. No tracking. Your barcode data stays on your device.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Download, title: 'Download Free', desc: 'Export as PNG for web or SVG for print. Both formats are free. Print-ready quality.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Offline with PWA.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Choose Your Type', desc: `Select from ${TOTAL_BARCODE_TYPES}+ barcode types — Code128, EAN-13, Data Matrix, PDF417, GS1 DataBar, HIBC, postal codes and more. Each type is optimized for its use case.` },
  { icon: Settings2, title: '2. Enter Your Data', desc: 'Type the text, number, or code you want to encode. Adjust colors, size, and scale. See your barcode update instantly.' },
  { icon: FileDown, title: '3. Download Free', desc: 'Download as PNG for web use or SVG for print. Both are free. Ready to use immediately.' },
];

const FAQ_ITEMS = [
  { q: 'Is the barcode generator free?', a: `Yes. No API key, no credit card. Generate unlimited barcodes in ${TOTAL_BARCODE_TYPES}+ types. Free forever.` },
  { q: 'What barcode types are supported?', a: `Code128, Code39, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, GS1 DataBar, HIBC, postal codes, and ${TOTAL_BARCODE_TYPES}+ more. All generated in your browser.` },
  { q: 'Can I download barcodes as SVG?', a: 'Yes. Download as PNG (raster) or SVG (vector, scalable for print). Both formats are free.' },
  { q: 'Does it work offline?', a: 'The barcode generator runs 100% in your browser. If you install QREndless as a PWA, it works offline after first load.' },
  { q: 'Is my data safe?', a: 'Yes. All barcode generation happens in your browser. No data is sent to any server. Your information stays private.' },
  { q: 'Can I use these barcodes commercially?', a: 'Yes. No attribution required. Use them on products, packaging, labels, tickets, or any commercial application. Free for any use.' },
];

// ─── Component ───────────────────────────────────────────────────────────────
interface BarcodeGeneratorClientProps {
  /** Slug of the barcode type to pre-select (from /barcode-generator/[type]/ route) */
  initialTypeSlug?: string;
  /** Start in the tool view instead of marketing (used by the [type] route) */
  initialView?: 'marketing' | 'tool';
  /** When true, "Back to Overview" navigates to /barcode-generator/ (clean path) */
  isTypeRoute?: boolean;
}

export default function BarcodeGeneratorClient({
  initialTypeSlug,
  initialView = 'marketing',
  isTypeRoute = false,
}: BarcodeGeneratorClientProps) {
  // Resolve the initial type id from the slug prop (if provided)
  const initialType = initialTypeSlug
    ? (findBarcodeTypeBySlug(initialTypeSlug) || findBarcodeType(initialTypeSlug))?.id || 'code128'
    : 'code128';
  const [selectedType, setSelectedType] = useState(initialType);
  // Defensive sync: if the parent route changes initialTypeSlug (e.g. on client-side
  // navigation between /ean-13/ and /code-128/), keep selectedType in sync with the
  // resolved initialType id from the new slug.
  useEffect(() => {
    if (initialType && initialType !== selectedType) {
      setSelectedType(initialType);
    }
  }, [initialType]);
  const [data, setData] = useState(() => {
    const t = findBarcodeType(initialType);
    return t?.sample || 'ABC-1234';
  });
  const [scale, setScale] = useState(3);
  const [height, setHeight] = useState(10);
  const [barColor, setBarColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [includetext, setIncludetext] = useState(true);
  // ── Advanced settings (matching TEC-IT Barcode Studio) ──
  const [textXalign, setTextXalign] = useState<'left' | 'center' | 'right'>('center');
  const [textGap, setTextGap] = useState(3);
  const [textSize, setTextSize] = useState(0); // 0 = bwip-js default; >0 = custom font size
  const [rotate, setRotate] = useState<'N' | 'R' | 'L' | 'I'>('N'); // N=normal, R=90° right, L=90° left, I=180°
  const [padding, setPadding] = useState(10); // uniform padding (bwip-js paddingwidth/height)
  const [transparent, setTransparent] = useState(false);
  const [textColor, setTextColor] = useState(''); // '' = default (follows bars)
  const [textYoffset, setTextYoffset] = useState(0); // vertical text offset
  const [eclevel, setEclevel] = useState(''); // ECC level — '' = Auto (library default)
  const [columns, setColumns] = useState(0); // PDF417-family column count — 0 = automatic
  const [typeSearch, setTypeSearch] = useState(''); // N1: type list search filter
  const [copiedImg, setCopiedImg] = useState(false); // N7: copy-image feedback
  const [showAdvanced, setShowAdvanced] = useState(false); // collapsible advanced panel (matches TEC-IT "hide settings")
  const [downloadFormat, setDownloadFormat] = useState<'gif' | 'png' | 'jpg' | 'webp' | 'svg' | 'pdf'>('gif'); // default GIF
  const [showSettings, setShowSettings] = useState(false); // settings panel hidden by default (gear icon opens it)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<'marketing' | 'tool'>(initialView);
  const [bwipReady, setBwipReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement>(null);
  const bwipjsRef = useRef<unknown>(null);
  const router = useRouter();

  // Navigate to a barcode type's clean tool URL (instant URL change, matching QR tools).
  // Clicking a type in the list navigates to /barcode-generator/<slug>/ — the URL
  // changes instantly and each type has its own indexable clean URL.
  const goToType = useCallback((typeId: string) => {
    const slug = getBarcodeSlug(typeId);
    router.push(`/barcode-generator/${slug}/`);
  }, [router]);

  useEffect(() => {
    import('bwip-js').then((mod) => {
      bwipjsRef.current = mod.default || mod;
      setBwipReady(true);
    }).catch((err) => {
      console.error('[BarcodeGenerator] bwip-js failed to load:', err);
      // PR-2/D3: surface the failure — the old catch was console-only, leaving
      // the user with a blank preview and no explanation (reproduced in Phase 1).
      setError('Barcode library failed to load. Check your connection and refresh.');
    });
  }, []);

  // PR-2b: timeout guard for the stalled-chunk mode. A chunk fetch that hangs
  // (flaky network, aborted transfer) neither resolves nor rejects, so the
  // catch above never fires and the user is left with a silent blank preview.
  // After 15s, if bwip-js still has not loaded, show the same visible message.
  // No-op when the library loaded (ref is set) or when unmounting.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!bwipjsRef.current) {
        setError('Barcode library failed to load. Check your connection and refresh.');
      }
    }, 15000);
    return () => clearTimeout(t);
  }, []);

  const currentType = findBarcodeType(selectedType);
  // U2: live validation flags — non-empty but not valid hex (drives the inline hint)
  const barColorInvalid = barColor.trim() !== '' && !sanitizeHexColor(barColor);
  const bgColorInvalid = bgColor.trim() !== '' && !sanitizeHexColor(bgColor);
  // REG-2: effective ink colors — bwip-js paints bars black by default and text
  // follows the bar color when textcolor is unset, so "empty" means black.
  const effectiveBarColor = sanitizeHexColor(barColor) || '#000000';
  const effectiveTextColor = sanitizeHexColor(textColor) || effectiveBarColor;
  const transparentDarkInk = transparent &&
    (hexLuminance(effectiveBarColor) < 0.35 || hexLuminance(effectiveTextColor) < 0.35);
  // REG-1: 2D matrix types ignore/are distorted by the physical height option
  const heightApplies = !MATRIX_TYPES.has(selectedType);

  // N1: instant search across all barcode types (name, id, description).
  const normalizedSearch = typeSearch.trim().toLowerCase();
  const filteredCategories = useMemo(() => {
    if (!normalizedSearch) return BARCODE_CATEGORIES;
    return BARCODE_CATEGORIES
      .map((cat) => ({
        ...cat,
        types: cat.types.filter((t) =>
          t.name.toLowerCase().includes(normalizedSearch) ||
          t.id.toLowerCase().includes(normalizedSearch) ||
          t.desc.toLowerCase().includes(normalizedSearch)
        ),
      }))
      .filter((cat) => cat.types.length > 0);
  }, [normalizedSearch]);

  // FIX: Deferred values for non-blocking barcode rendering.
  // When the user switches barcode types, the UI (type list, input) updates instantly
  // with `selectedType`/`data`, while the canvas rendering uses deferred values —
  // no jank, no stuck, smooth switching through 120+ barcode types.
  const deferredSelectedType = useDeferredValue(selectedType);
  const deferredData = useDeferredValue(data);

  // Auto-fill the sample data when the barcode type changes so the preview
  // renders a valid barcode immediately (matches TEC-IT UX).
  // N3/N4: ECC + columns are symbology-specific — reset to Auto on type switch
  // so a value picked for one encoder can never leak into an incompatible one.
  useEffect(() => {
    const t = findBarcodeType(selectedType);
    if (t) setData(t.sample);
    setEclevel('');
    setColumns(0);
  }, [selectedType]);

  // Scroll the inner scroll container (ContentPageShell uses overflow-y-auto) to top
  const scrollContainerToTop = useCallback(() => {
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  // Enter the dedicated generator view (state-only — no URL hash, clean URLs)
  const enterTool = useCallback((typeId?: string) => {
    if (typeId) setSelectedType(typeId);
    setView('tool');
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // Back to marketing overview (state-only — no URL manipulation)
  const exitTool = useCallback(() => {
    setView('marketing');
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // The barcode type + initial view are passed as PROPS from the route
  // (/barcode-generator/[type]/), so the URL is fully clean — no ?type= query
  // param and no #tool hash. Nothing to read from or write to the URL.
  //
  // The URL NEVER changes when switching types — on the main route
  // (/barcode-generator/) the URL is generic and switching is pure state; on
  // the [type] route the server-rendered HTML matches the URL (SEO-safe) and
  // client-side type switching is a transient UI state that doesn't touch the
  // URL. This guarantees "url doesn't change" for every single barcode type.

  // ── Shared render-options builder — single source of truth for the live ──
  // preview, download, copy-image and print so every path produces identical
  // output. Colors are sanitized (U2); ECC/columns are only ever passed for
  // encoders whose option ranges were empirically verified (N3/N4).
  const buildRenderOpts = useCallback((bcid: string, text: string, renderScale: number): Record<string, unknown> => {
    const opts: Record<string, unknown> = {
      bcid, text, scale: renderScale, includetext,
      textxalign: textXalign, textgap: textGap, rotate,
      paddingwidth: padding, paddingheight: Math.max(2, Math.round(padding / 2)),
    };
    // REG-1: height only for symbologies with physical bar/row geometry —
    // passing it to matrix codes squashes them (qrcode → 2:1 rectangle).
    if (!MATRIX_TYPES.has(bcid)) opts.height = height;
    const bar = sanitizeHexColor(barColor);
    if (bar) opts.barcolor = bar;               // invalid/empty → library default (black)
    const bg = sanitizeHexColor(bgColor);
    if (!transparent && bg) opts.backgroundcolor = bg;
    const tc = sanitizeHexColor(textColor);
    if (tc) opts.textcolor = tc;                // N5: text color
    if (textSize > 0) opts.textsize = textSize;
    if (textYoffset !== 0) opts.textyoffset = textYoffset; // N5: text Y offset
    if (eclevel && ECC_CONFIG[bcid]) {
      const kind = ECC_CONFIG[bcid].kind;
      opts.eclevel = kind === 'percent' || kind === 'level0to8' ? Number(eclevel) : eclevel;
    }
    if (columns > 0 && COLUMNS_TYPES.has(bcid)) opts.columns = columns;
    return opts;
  }, [height, includetext, textXalign, textGap, rotate, barColor, bgColor, padding, transparent, textColor, textSize, textYoffset, eclevel, columns]);

  const generateBarcode = useCallback(async () => {
    if (!bwipjsRef.current) {
      // PR-2/D3: was a silent return — the user saw nothing happen.
      setError('Barcode library failed to load. Check your connection and refresh.');
      return;
    }
    if (!deferredData.trim()) { setError('Enter data to encode'); return; }
    setIsLoading(true);
    setError(null);
    try {
      const bwipjs = bwipjsRef.current as { toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void };
      const opts = buildRenderOpts(deferredSelectedType, deferredData, scale);
      // ACCURACY FIX: bwip-js MUTATES the options object on every render —
      // FixupOptions injects scaleX/scaleY and paddingleft/right/top/bottom.
      // Rendering the second canvas with the SAME object double-applies those
      // fixups, so the mobile preview has always been drawn with inflated
      // padding (verified: shared opts 210x105 → 330x165 vs separate 210x105).
      // Each canvas therefore gets its own fresh copy of the options.
      if (canvasRef.current) bwipjs.toCanvas(canvasRef.current, { ...opts });
      if (mobileCanvasRef.current) bwipjs.toCanvas(mobileCanvasRef.current, { ...opts });
    } catch (e) {
      setError(friendlyBarcodeError(deferredSelectedType, e));
    } finally {
      setIsLoading(false);
    }
  }, [deferredSelectedType, deferredData, scale, buildRenderOpts]);

  // Generate when in tool view (or when bwip-js finishes loading while in tool view)
  // FIX: Reduced debounce from 200ms to 80ms — faster type switching, no lag
  useEffect(() => {
    if (view !== 'tool' || !bwipReady) return;
    const timer = setTimeout(generateBarcode, 80);
    return () => clearTimeout(timer);
  }, [generateBarcode, view, bwipReady]);

  // Scroll the type list to the selected type so it's visible after navigation
  // (prevents the list from staying at the first type when you click a different type).
  // Runs on mount (after navigation to /barcode-generator/<slug>/) and on type change.
  // BUG-3 FIX: Only scroll on desktop (≥ 768px) — on mobile there is no separate scroll
  // container for the type list, so scrollIntoView would push the H1 + preview canvas
  // off-screen. Mobile users should see the preview at the top of the page.
  useEffect(() => {
    if (view !== 'tool') return;
    const timer = setTimeout(() => {
      // Only scroll on desktop — mobile users should see the preview at the top
      if (window.matchMedia('(min-width: 768px)').matches) {
        const selectedBtn = document.querySelector('button[class*="border-primary bg-primary/5"]');
        if (selectedBtn) {
          selectedBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [selectedType, view]);

  // Reset all settings to defaults (preset)
  const resetToDefaults = useCallback(() => {
    setScale(3); setHeight(10); setBarColor('#000000'); setBgColor('#ffffff');
    setIncludetext(true); setTextXalign('center'); setTextGap(3); setTextSize(0);
    setRotate('N'); setPadding(10); setTransparent(false);
    setTextColor(''); setTextYoffset(0); setEclevel(''); setColumns(0);
  }, []);

  // Unified download — renders the barcode at HIGH RESOLUTION (best quality) on a
  // temp canvas, then exports in the selected format (default GIF). This is the
  // single "Download" button (TEC-IT style): user inputs data → clicks Download →
  // gets the best-quality barcode in the default format.
  const handleDownload = useCallback(async () => {
    if (!bwipjsRef.current) {
      // PR-2/D3: Download with a dead library now explains why instead of no-op.
      setError('Barcode library failed to load. Check your connection and refresh.');
      return;
    }
    const bwipjs = bwipjsRef.current as { toCanvas: (c: HTMLCanvasElement, o: Record<string, unknown>) => void; toSVG: (o: Record<string, unknown>) => string };
    const hiResScale = Math.max(6, scale * 2); // best quality (high resolution)
    const baseOpts = buildRenderOpts(selectedType, data, hiResScale);
    const fname = `barcode-${selectedType}-${Date.now()}`;
    // PR-1/D2: anchor must be in the DOM before click() — detached anchors are
    // unreliable on Safari/iOS (WebKit). Append → click → remove immediately.
    const triggerDownload = (href: string, ext: string) => {
      const a = document.createElement('a');
      a.download = `${fname}.${ext}`;
      a.href = href;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    try {
      if (downloadFormat === 'svg') {
        const svg = bwipjs.toSVG(baseOpts);
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        // PR-1/D1: create the object URL ONCE and revoke the SAME URL after the
        // download starts. The old code created two URLs and revoked the second,
        // leaking the first on every SVG download.
        const url = URL.createObjectURL(blob);
        triggerDownload(url, 'svg');
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        // Render high-res on a temp canvas
        const tmp = document.createElement('canvas');
        bwipjs.toCanvas(tmp, baseOpts);
        if (downloadFormat === 'png') {
          triggerDownload(tmp.toDataURL('image/png'), 'png');
        } else if (downloadFormat === 'jpg') {
          // JPG: flatten transparent onto white
          const flat = document.createElement('canvas');
          flat.width = tmp.width; flat.height = tmp.height;
          const fctx = flat.getContext('2d');
          if (fctx) { fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, flat.width, flat.height); fctx.drawImage(tmp, 0, 0); }
          triggerDownload(flat.toDataURL('image/jpeg', 0.92), 'jpg');
        } else if (downloadFormat === 'webp') {
          // N6: WebP export — supports transparency. Browsers that cannot ENCODE
          // WebP (older Safari) get an honest PNG fallback with a notice —
          // never a mislabeled file.
          const webp = tmp.toDataURL('image/webp', 0.92);
          if (webp.startsWith('data:image/webp')) {
            triggerDownload(webp, 'webp');
          } else {
            triggerDownload(tmp.toDataURL('image/png'), 'png');
            toast.warning('WebP is not supported in this browser — saved as PNG instead.');
          }
        } else if (downloadFormat === 'pdf') {
          const { jsPDF } = await import('jspdf');
          let dataUrl = tmp.toDataURL('image/png');
          if (transparent) {
            const flat = document.createElement('canvas');
            flat.width = tmp.width; flat.height = tmp.height;
            const fctx = flat.getContext('2d');
            if (fctx) { fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, flat.width, flat.height); fctx.drawImage(tmp, 0, 0); }
            dataUrl = flat.toDataURL('image/png');
          }
          const pdf = new jsPDF({ orientation: tmp.width > tmp.height ? 'landscape' : 'portrait', unit: 'px', format: [tmp.width + 20, tmp.height + 20] });
          pdf.addImage(dataUrl, 'PNG', 10, 10, tmp.width, tmp.height);
          pdf.save(`${fname}.pdf`);
        } else {
          // GIF (default) — gifenc. U1 FIX: the old code used the rgb565
          // palette which DROPS the alpha channel, so "Transparent background"
          // silently baked the background into an opaque color. The rgba4444
          // palette keeps alpha and the frame is written with a transparent
          // index, so transparency now genuinely applies to GIF.
          const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
          const ctx = tmp.getContext('2d');
          if (!ctx) return;
          const imgData = ctx.getImageData(0, 0, tmp.width, tmp.height);
          const palette = quantize(imgData.data, 4, { format: 'rgba4444' });
          const indexed = applyPalette(imgData.data, palette, 'rgba4444');
          const frameOpts: Record<string, unknown> = { palette, delay: 0 };
          if (transparent) {
            let tIdx = palette.findIndex((c) => (c[3] ?? 255) === 0);
            if (tIdx < 0) {
              // Fully-opaque render — append an unused transparent slot.
              palette.push([0, 0, 0, 0]);
              tIdx = palette.length - 1;
            }
            frameOpts.transparent = true;
            frameOpts.transparentIndex = tIdx;
          }
          const gif = GIFEncoder();
          gif.writeFrame(indexed, tmp.width, tmp.height, frameOpts);
          gif.finish();
          const blob = new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' });
          // PR-1/D1: same single-create + deferred-revoke fix as the SVG branch.
          const url = URL.createObjectURL(blob);
          triggerDownload(url, 'gif');
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      }
    } catch (e) {
      setError(friendlyBarcodeError(selectedType, e));
    }
  }, [downloadFormat, selectedType, data, scale, transparent, buildRenderOpts]);

  // N7: Copy the barcode image to the clipboard as PNG (complements Copy Link).
  // Flattened onto white first so clipboard viewers without alpha support never
  // show a black rectangle. Failures surface an actionable toast — never silent.
  const copyImage = useCallback(async () => {
    if (!bwipjsRef.current) {
      setError('Barcode library failed to load. Check your connection and refresh.');
      return;
    }
    const bwipjs = bwipjsRef.current as { toCanvas: (c: HTMLCanvasElement, o: Record<string, unknown>) => void };
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        throw new Error('clipboard image API unavailable');
      }
      const tmp = document.createElement('canvas');
      bwipjs.toCanvas(tmp, buildRenderOpts(selectedType, data, Math.max(6, scale * 2)));
      const flat = document.createElement('canvas');
      flat.width = tmp.width; flat.height = tmp.height;
      const fctx = flat.getContext('2d');
      if (!fctx) throw new Error('canvas unavailable');
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(tmp, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => flat.toBlob((b) => resolve(b), 'image/png'));
      if (!blob) throw new Error('PNG encode failed');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      setTimeout(() => setCopiedImg(false), 1500);
    } catch {
      toast.error('Copy image failed — your browser blocked clipboard access. Use Download instead.');
    }
  }, [selectedType, data, scale, buildRenderOpts]);

  // N8: Print the barcode at high resolution via a temporary hidden iframe
  // ( CSP-safe: img-src data: is allowed; no inline scripts, no popups ).
  const printBarcode = useCallback(() => {
    if (!bwipjsRef.current) {
      setError('Barcode library failed to load. Check your connection and refresh.');
      return;
    }
    const bwipjs = bwipjsRef.current as { toCanvas: (c: HTMLCanvasElement, o: Record<string, unknown>) => void };
    try {
      const tmp = document.createElement('canvas');
      bwipjs.toCanvas(tmp, buildRenderOpts(selectedType, data, Math.max(6, scale * 2)));
      const flat = document.createElement('canvas');
      flat.width = tmp.width; flat.height = tmp.height;
      const fctx = flat.getContext('2d');
      if (!fctx) return;
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(tmp, 0, 0);
      const dataUrl = flat.toDataURL('image/png');
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;';
      document.body.appendChild(iframe);
      const win = iframe.contentWindow;
      const doc = win?.document;
      if (!win || !doc) {
        document.body.removeChild(iframe);
        return;
      }
      doc.open();
      doc.write('<!doctype html><html><head><title>Barcode print</title><style>@page{margin:10mm}html,body{margin:0;padding:0;background:#fff}img{max-width:100%;max-height:96vh;height:auto}</style></head><body><img alt="Barcode" src="' + dataUrl + '"/></body></html>');
      doc.close();
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } finally {
          setTimeout(() => { document.body.removeChild(iframe); }, 500);
        }
      }, 150);
    } catch (e) {
      setError(friendlyBarcodeError(selectedType, e));
    }
  }, [selectedType, data, scale, buildRenderOpts]);

  const copyEmbedLink = useCallback(async () => {
    // API disabled — barcode tool is 100% browser-based, no server API
    // Copy the tool page URL instead of the API URL
    const link = `https://qrendless.pro/barcode-generator/${getBarcodeSlug(selectedType)}/`;
    const ok = await safeCopyToClipboard(link);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [selectedType]);

  return (
    <ContentPageShell>
      {view === 'marketing' ? (
        <>
          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 1+2: HERO + STATS BAR removed per user request —
              hero image section below now leads the marketing view.
              ═══════════════════════════════════════════════════════════════════ */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: CANONICAL HEADER (Blueprint Bench)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Barcode className="h-5 w-5" /></div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                    Barcode Generator — Create 100+ Barcode Types Online
                  </h1>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                  Generate EAN-13, UPC-A, Code 128, Data Matrix, PDF417, GS1 DataBar, and 100+ barcode types. Download as PNG or SVG.
                </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <div className="flex justify-center mb-4 sm:mb-6">
                <button
                  onClick={() => enterTool()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-lg shadow-primary/30"
                >
                  <Barcode className="h-4 w-4" /> Generate Barcode
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </button>
              </div>
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-generator.webp"
                  alt="Free online barcode generator creating EAN-13, UPC-A, Code 128, QR Code — 100+ barcode types, instant PNG/SVG download, browser-based"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate any of 100+ barcode types free online — EAN-13, UPC-A, Code 128, ITF-14, GS1-128, and more. PNG, SVG, JPG download. 100% in your browser.</figcaption>
              </figure>
            </div>
          </div>
        </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 3: FEATURES
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  The Best Free Barcode Generator
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  More barcode types than most paid generators.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {FEATURE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                      <CardContent className="p-3 sm:p-5">
                        <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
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
              SECTION 4: HOW IT WORKS
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Create a Barcode in 3 Steps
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
              SECTION 6: BARCODE TYPES (clickable → enter tool with that type)
              ═══════════════════════════════════════════════════════════════════ */}
          <section id="types" className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Supported Types</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  {TOTAL_BARCODE_TYPES}+ Barcode Types
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  From retail barcodes to postal codes, industrial 2D codes to GS1 DataBar — we support more types than most paid generators. Click any type to start generating.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {BARCODE_CATEGORIES.map((cat) => (
                  <Card key={cat.label} className="border-border/40">
                    <CardContent className="p-3 sm:p-4">
                      <div className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider mb-2">{cat.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.types.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => goToType(t.id)}
                            className="px-2 py-1 rounded-md bg-muted/40 hover:bg-primary/10 hover:text-primary text-[9px] sm:text-[10px] font-medium text-foreground transition-colors"
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="text-center mt-5 sm:mt-6">
                <button
                  onClick={() => enterTool()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-sm"
                >
                  <Barcode className="h-4 w-4" /> Open the Generator
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </button>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 7: FAQ
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    Frequently Asked Questions
                  </h2>
                </div>
                <div className="space-y-2">
                  {FAQ_ITEMS.map((item, i) => (
                    <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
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
            SECTION 7.5: MORE IN BARCODE TOOLS + PREV/NEXT
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-generator/" family="Barcode Tools" />
          </div>
        </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 8: FINAL CTA
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
                Ready to Generate Barcodes?
              </h2>
              <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                Build any of 100+ barcode types in seconds. No watermark, no account needed.
              </p>

              <button
                onClick={() => enterTool()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
              >
                <Barcode className="h-4 w-4" /> Start Now
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </button>
              <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
                Browse all {TOTAL_BARCODE_TYPES}+ barcode types — <a href="/barcode-generator/" className="text-white/80 underline underline-offset-2 hover:text-white">Open the full generator</a>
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
        </>
      ) : (
        <>
        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              {/* Canonical Blueprint Bench header on the dedicated tool view */}
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 mb-4 sm:mb-5">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Barcode className="h-5 w-5" /></div>
                    {view === 'tool' ? (
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Create Your Barcode</h1>
                    ) : (
                      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Create Your Barcode</h2>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Enter data, then download.</p>
                </div>
                <div className="mt-1 flex shrink-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                  <StarButton />
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* ── LEFT panel — symbology picker + data + customize ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    <Barcode className="h-3.5 w-3.5" /> Barcode Types
                  </div>
                    {/* N1: instant search across all barcode types */}
                    <div className="relative mb-2">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      <Input value={typeSearch} onChange={(e) => setTypeSearch(e.target.value)} placeholder={`Search ${TOTAL_BARCODE_TYPES} types…`} aria-label="Search barcode types" className="h-8 pl-7 text-xs" />
                    </div>
                    {/* back-to-overview: clean link on the [type] route, state toggle on the main route */}
                    {isTypeRoute ? (
                      <a
                        href="/barcode-generator/"
                        className="w-full inline-flex items-center justify-center gap-1.5 mb-3 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 no-underline"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
                      </a>
                    ) : (
                      <button
                        onClick={exitTool}
                        className="w-full inline-flex items-center justify-center gap-1.5 mb-3 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
                      </button>
                    )}
                    {filteredCategories.length === 0 && (
                      <p className="text-[11px] text-muted-foreground py-4 text-center">No barcode type matches &ldquo;{typeSearch}&rdquo;</p>
                    )}
                    <div className="space-y-3 max-h-[320px] overflow-y-auto lg:max-h-[520px]" style={{ scrollbarWidth: 'thin' }}>
                      {/* sticky mini-header so category labels stay visible while scrolling the list */}
                      {filteredCategories.map((cat) => (
                        <div key={cat.label}>
                          <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{cat.label}</div>
                          <div className="space-y-0.5">
                            {cat.types.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => goToType(t.id)}
                                className={`w-full text-left p-1.5 rounded-lg border transition-all ${
                                  selectedType === t.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-transparent hover:bg-accent/40'
                                }`}
                              >
                                <div className="text-[10px] sm:text-xs font-semibold text-foreground leading-tight">{t.name}</div>
                                <div className="text-[8px] sm:text-[9px] text-muted-foreground/60 leading-tight">{t.desc}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                  <div className="mt-5 border-t border-border/40 pt-4">
                    {/* Data input — boxed & prominent, compact on mobile */}
                    <div className="rounded-xl border border-border bg-muted/20 p-3 sm:p-5 shadow-sm">
                      <Label htmlFor="bc-data" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                        <Settings2 className="h-4 w-4" /> Data
                      </Label>
                      <Input id="bc-data" value={data} onChange={(e) => setData(e.target.value)} placeholder="Enter data..." inputMode={NUMERIC_ONLY_TYPES.has(selectedType) ? 'numeric' : 'text'} className="text-sm h-11 sm:h-12 font-mono" />
                      <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-muted-foreground/70">{currentType ? `Format: ${currentType.hint}` : 'Text or numbers to encode.'}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    {/* Settings — hidden by default, toggled by the gear (Customize) icon. TEC-IT style. */}
                    {showSettings && (
                    <div>
                      <h3 className="text-[10px] font-bold text-foreground mb-2 flex items-center gap-1.5">
                        <Palette className="h-3.5 w-3.5" /> Customize
                      </h3>
                      <div className="space-y-2.5">
                        {/* Format selector (default GIF) */}
                        <div>
                          <Label className="text-[10px] font-semibold">Download format</Label>
                          <select value={downloadFormat} onChange={(e) => setDownloadFormat(e.target.value as 'gif' | 'png' | 'jpg' | 'webp' | 'svg' | 'pdf')} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-2">
                            <option value="gif">GIF (default)</option>
                            <option value="png">PNG</option>
                            <option value="jpg">JPG</option><option value="webp">WebP</option>
                            <option value="svg">SVG (vector)</option>
                            <option value="pdf">PDF (print)</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="bc-scale" className="text-[10px] font-semibold">Scale</Label>
                            <Input id="bc-scale" type="number" min={1} max={10} value={scale} onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))} className="mt-1 text-xs" />
                          </div>
                          <div>
                            {heightApplies ? (
                              <>
                                <Label htmlFor="bc-height" className="text-[10px] font-semibold">Height</Label>
                                <Input id="bc-height" type="number" min={1} max={50} value={height} onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                              </>
                            ) : (
                              <>
                                <Label className="text-[10px] font-semibold">Height</Label>
                                <div className="mt-1 h-[38px] flex items-center px-2 rounded border border-input bg-muted/40 text-[10px] text-muted-foreground" aria-label="Height is automatic for 2D matrix codes">Auto — 2D size follows data</div>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="bc-bar" className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bars</Label>
                            <div className="flex gap-1 mt-1">
                              <input id="bc-bar" type="color" value={barColor} onChange={(e) => setBarColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                              <Input value={barColor} onChange={(e) => setBarColor(e.target.value)} className="text-[10px] font-mono" />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="bc-bg" className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bg</Label>
                            <div className="flex gap-1 mt-1">
                              <input id="bc-bg" type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                              <Input value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="text-[10px] font-mono" />
                            </div>
                          </div>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={includetext} onChange={(e) => setIncludetext(e.target.checked)} className="h-4 w-4 rounded border-input" />
                          <span className="text-[10px] font-medium text-foreground">Show text</span>
                        </label>

                        {/* U2: inline hint when a color value is not valid hex —
                            generation still works (falls back to default) but the
                            typo is flagged instead of silently ignored. */}
                        {(barColorInvalid || bgColorInvalid) && (
                          <p className="text-[9px] text-amber-600 dark:text-amber-400">Invalid color — use hex like #000000 or #ffffff</p>
                        )}

                        {/* ── N3/N4: ECC + Columns — rendered ONLY for encoders ──
                            whose option ranges were empirically verified against
                            bwip-js 4.11.4 (output dimensions compared). ── */}
                        {ECC_CONFIG[selectedType] && (
                          <div>
                            <Label htmlFor="bc-ecc" className="text-[10px] font-semibold">Error correction (ECC)</Label>
                            <select id="bc-ecc" value={eclevel} onChange={(e) => setEclevel(e.target.value)} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-1" aria-label="Error correction level">
                              <option value="">Auto (recommended)</option>
                              {ECC_CONFIG[selectedType].values.map((v) => (
                                <option key={v} value={v}>{v}</option>
                              ))}
                            </select>
                            <p className="text-[9px] text-muted-foreground/70 mt-0.5">{ECC_HINT[ECC_CONFIG[selectedType].kind]}</p>
                          </div>
                        )}
                        {COLUMNS_TYPES.has(selectedType) && (
                          <div>
                            <Label htmlFor="bc-columns" className="text-[10px] font-semibold">Columns</Label>
                            <Input id="bc-columns" type="number" min={0} max={30} value={columns} onChange={(e) => setColumns(Math.min(30, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))} className="mt-1 text-xs" aria-label="PDF417 columns, 0 is automatic" />
                            <p className="text-[9px] text-muted-foreground/70 mt-0.5">0 = automatic layout</p>
                          </div>
                        )}

                        {/* ── Advanced settings (collapsible, matching TEC-IT Barcode Studio) ── */}
                        <div className="pt-2 mt-2 border-t border-border/30">
                          <button
                            type="button"
                            onClick={() => setShowAdvanced((v) => !v)}
                            className="w-full flex items-center justify-between text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-2 hover:text-foreground transition-colors"
                          >
                            <span>Advanced Settings</span>
                            <ArrowRight className={`h-3 w-3 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
                          </button>
                          {showAdvanced && (
                            <>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <Label className="text-[10px] font-semibold">Text align</Label>
                                  <select value={textXalign} onChange={(e) => setTextXalign(e.target.value as 'left' | 'center' | 'right')} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-1">
                                    <option value="left">Left</option>
                                    <option value="center">Center</option>
                                    <option value="right">Right</option>
                                  </select>
                                </div>
                                <div>
                                  <Label className="text-[10px] font-semibold">Rotate</Label>
                                  <select value={rotate} onChange={(e) => setRotate(e.target.value as 'N' | 'R' | 'L' | 'I')} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-1">
                                    <option value="N">0°</option>
                                    <option value="R">90° right</option>
                                    <option value="L">90° left</option>
                                    <option value="I">180°</option>
                                  </select>
                                </div>
                                <div>
                                  <Label className="text-[10px] font-semibold">Text size</Label>
                                  <Input type="number" min={0} max={30} value={textSize} onChange={(e) => setTextSize(Math.min(30, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))} className="mt-1 text-xs" />
                                </div>
                                <div>
                                  <Label className="text-[10px] font-semibold">Text gap</Label>
                                  <Input type="number" min={0} max={20} value={textGap} onChange={(e) => setTextGap(Math.min(20, Math.max(0, parseInt(e.target.value || '3', 10) || 3)))} className="mt-1 text-xs" />
                                </div>
                                <div className="col-span-2">
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <Label className="text-[10px] font-semibold">Text color</Label>
                                      <div className="flex gap-1 mt-1">
                                        <input type="color" value={textColor || '#000000'} onChange={(e) => setTextColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" aria-label="Text color picker" />
                                        <Input value={textColor} onChange={(e) => setTextColor(e.target.value)} placeholder="Default (bars)" className="text-[10px] font-mono" aria-label="Text color hex value" />
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-[10px] font-semibold">Text Y offset</Label>
                                      <Input type="number" min={-20} max={50} value={textYoffset} onChange={(e) => setTextYoffset(Math.min(50, Math.max(-20, parseInt(e.target.value || '0', 10) || 0)))} className="mt-1 text-xs" aria-label="Text vertical offset" />
                                    </div>
                                  </div>
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-[10px] font-semibold">Padding (margins)</Label>
                                  <Input type="number" min={0} max={50} value={padding} onChange={(e) => setPadding(Math.min(50, Math.max(0, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                                </div>
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer mt-2">
                                <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="h-4 w-4 rounded border-input" />
                                <span className="text-[10px] font-medium text-foreground">Transparent background (PNG/SVG/GIF/WebP)</span>
                              </label>
                              {/* REG-2: dark ink + transparent = invisible on dark surfaces — say so, never silently */}
                              {transparentDarkInk && (
                                <p className="text-[9px] text-amber-600 dark:text-amber-400" role="note">
                                  Heads-up: dark ink on a transparent background is invisible on dark surfaces — use lighter bars/text, or untick transparent.
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={resetToDefaults}
                                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[10px] font-semibold transition-colors active:scale-95"
                              >
                                <RotateCcw className="h-3 w-3" /> Reset to defaults
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    )}
                  </div>

                    {/* Customize button — moved from preview section to bottom of data input section. Toggles the settings panel above. */}
                    <div className="mt-3 sm:mt-5 pt-3 sm:pt-4 border-t border-border/40">
                      <button
                        type="button"
                        onClick={() => setShowSettings((v) => !v)}
                        title="Customize (format, colors, size, advanced)"
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-3 sm:py-2.5 rounded-xl border-2 text-sm font-semibold transition-all active:scale-95 ${
                          showSettings
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/60 border-border text-foreground hover:bg-muted'
                        }`}
                      >
                        <Settings2 className="h-4 w-4" /> {showSettings ? 'Hide Settings' : 'Customize'}
                      </button>
                    </div>
                </div>

                {/* ── RIGHT panel — live preview + download ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Preview</div>
                  {/* preview canvas (always mounted so canvasRef stays valid across error→success) */}
                  <div className="relative flex flex-1 flex-col items-center justify-center min-h-[120px] sm:min-h-[160px]">
                    <canvas
                      ref={canvasRef}
                      className={`max-w-full rounded-md shadow-lg shadow-black/20 ${transparent ? '' : 'bg-white'}`}
                      style={{ imageRendering: 'auto', display: error || isLoading ? 'none' : 'block', ...(transparent ? CHECKER_BG : {}) }}
                      aria-label={`${currentType?.name || 'Barcode'} preview`}
                    />
                    {isLoading && (
                      <Loader2 className="absolute h-6 w-6 animate-spin text-muted-foreground" />
                    )}
                    {error && (
                      <div className="absolute inset-0 flex items-center justify-center p-4">
                        <div className="text-center text-xs text-foreground max-w-xs bg-muted/70 backdrop-blur-sm rounded-lg p-3 border border-border">
                          {error}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Secondary canvas — kept mounted so generateBarcode's dual-canvas render
                      path (canvasRef + mobileCanvasRef) stays byte-identical. Hidden: the
                      unified preview shows canvasRef at every breakpoint. */}
                  <canvas ref={mobileCanvasRef} className="hidden" aria-hidden="true" />
                  {currentType && (
                    <p className="mt-3 text-center text-[10px] sm:text-xs text-muted-foreground font-medium">{currentType.desc}</p>
                  )}
                  {/* Download (default GIF, best quality) + Link button — Customize moved to data input section */}
                  <div className="flex flex-wrap gap-2 mt-3 justify-center items-center">
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isLoading}
                      aria-busy={isLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-5 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      <Download className="h-4 w-4" /> Download {downloadFormat.toUpperCase()}
                    </button>
                    <button
                      type="button"
                      onClick={printBarcode}
                      disabled={isLoading}
                      aria-busy={isLoading}
                      title="Print this barcode"
                      aria-label="Print barcode"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/60 border-2 border-border text-foreground hover:bg-muted text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                    <button
                      type="button"
                      onClick={copyImage}
                      disabled={isLoading}
                      aria-busy={isLoading}
                      title="Copy barcode image to clipboard"
                      aria-label="Copy barcode image to clipboard"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/60 border-2 border-border text-foreground hover:bg-muted text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {copiedImg ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <ImageIcon className="h-3.5 w-3.5" />}
                      {copiedImg ? 'Copied' : 'Image'}
                    </button>
                    <button
                      type="button"
                      onClick={copyEmbedLink}
                      disabled={isLoading}
                      aria-busy={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/60 border-2 border-border text-foreground hover:bg-muted text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Link'}
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next on the dedicated tool view */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-generator/" family="Barcode Tools" />
          </div>
        </section>
        </>
      )}

      {/* Footer only on marketing overview (tool view is full-screen premium, matching QR download page) */}
      {view === 'marketing' && <PremiumFooter />}
    </ContentPageShell>
  );
}
