'use client';

import { useState, useCallback, useRef, useEffect, useDeferredValue } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import ContentPageShell from '@/components/shared/ContentPageShell';
import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';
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
  Users,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  MousePointerClick,
  FileDown,
  RotateCcw,
  X,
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
  'identcode', 'leitcode', 'mands', 'pharmacode2',
]);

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

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Products', desc: 'Generate EAN-13, UPC-A barcodes for product packaging, shelf labels, and point-of-sale scanning.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Create Code128, GS1-128 barcodes for shipping labels, tracking numbers, and warehouse management.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Print Data Matrix codes for parts tracking, quality control, and production line identification.' },
  { icon: Smartphone, name: 'Mobile Tickets', desc: 'Generate Aztec codes for boarding passes, event tickets, and transport passes.' },
  { icon: Users, name: 'Libraries', desc: 'Create Telepen, Codabar barcodes for book tracking, member cards, and inventory management.' },
  { icon: Globe, name: 'Postal Services', desc: 'Generate Royal Mail, USPS, PostNet barcodes for mail sorting and delivery tracking.' },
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
  const [showAdvanced, setShowAdvanced] = useState(false); // collapsible advanced panel (matches TEC-IT "hide settings")
  const [downloadFormat, setDownloadFormat] = useState<'gif' | 'png' | 'jpg' | 'svg' | 'pdf'>('gif'); // default GIF
  const [showSettings, setShowSettings] = useState(false); // settings panel hidden by default (gear icon opens it)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<'marketing' | 'tool'>(initialView);
  const [mobileTab, setMobileTab] = useState<'types' | 'data' | 'customize'>('data');
  const [showTypesDrawer, setShowTypesDrawer] = useState(false);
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

  // FIX: Deferred values for non-blocking barcode rendering.
  // When the user switches barcode types, the UI (type list, input) updates instantly
  // with `selectedType`/`data`, while the canvas rendering uses deferred values —
  // no jank, no stuck, smooth switching through 120+ barcode types.
  const deferredSelectedType = useDeferredValue(selectedType);
  const deferredData = useDeferredValue(data);

  // Auto-fill the sample data when the barcode type changes so the preview
  // renders a valid barcode immediately (matches TEC-IT UX).
  useEffect(() => {
    const t = findBarcodeType(selectedType);
    if (t) setData(t.sample);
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
      const opts: Record<string, unknown> = {
        bcid: deferredSelectedType, text: deferredData, scale, height, includetext,
        textxalign: textXalign, textgap: textGap, rotate,
        barcolor: barColor, paddingwidth: padding, paddingheight: Math.max(2, Math.round(padding / 2)),
      };
      if (!transparent) opts.backgroundcolor = bgColor;
      if (textSize > 0) opts.textsize = textSize;
      // Render on BOTH canvases — desktop (canvasRef) and mobile (mobileCanvasRef)
      // so the barcode shows regardless of which layout is visible
      if (canvasRef.current) bwipjs.toCanvas(canvasRef.current, opts);
      if (mobileCanvasRef.current) bwipjs.toCanvas(mobileCanvasRef.current, opts);
    } catch (e) {
      setError(friendlyBarcodeError(deferredSelectedType, e));
    } finally {
      setIsLoading(false);
    }
  }, [deferredSelectedType, deferredData, scale, height, includetext, barColor, bgColor, textXalign, textGap, textSize, rotate, padding, transparent]);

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
    const baseOpts: Record<string, unknown> = {
      bcid: selectedType, text: data, scale: hiResScale, height, includetext,
      textxalign: textXalign, textgap: textGap, rotate,
      barcolor: barColor, paddingwidth: padding, paddingheight: Math.max(2, Math.round(padding / 2)),
    };
    if (!transparent) baseOpts.backgroundcolor = bgColor;
    if (textSize > 0) baseOpts.textsize = textSize;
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
          // GIF (default) — gifenc
          const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
          const ctx = tmp.getContext('2d');
          if (!ctx) return;
          const imgData = ctx.getImageData(0, 0, tmp.width, tmp.height);
          const palette = quantize(imgData.data, 4);
          const indexed = applyPalette(imgData.data, palette);
          const gif = GIFEncoder();
          gif.writeFrame(indexed, tmp.width, tmp.height, { palette, delay: 0 });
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
  }, [downloadFormat, selectedType, data, scale, height, includetext, barColor, bgColor, textXalign, textGap, textSize, rotate, padding, transparent]);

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
            SECTION 2.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5 text-center">
                Barcode Generator — Create 100+ Barcode Types Online
              </h1>
              <p className="text-[13px] sm:text-sm text-muted-foreground text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                Generate EAN-13, UPC-A, Code 128, Data Matrix, PDF417, GS1 DataBar, and 100+ barcode types. Download as PNG or SVG.
              </p>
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              SECTION 5: USE CASES
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcodes for Every Industry
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  From retail products to postal services — generate the right barcode type for your needs.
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
                            <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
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
              SECTION 6: BARCODE TYPES (clickable → enter tool with that type)
              ═══════════════════════════════════════════════════════════════════ */}
          <section id="types" className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Supported Types</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcode Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode types, generation, and how to create free barcodes online.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a Barcode Generator?</h3>
                <p>
                  A <strong>barcode generator</strong> is a tool that turns your text or numbers into a scannable
                  barcode picture. You type in a value like <code>3017620422003</code>, pick a barcode type like
                  EAN-13, and the tool draws the black and white bars that a scanner can read. The picture is a
                  small image file that you can save, print, or put on a product, box, or ticket.
                </p>
                <p>
                  Our generator supports <strong>100+ barcode types</strong>. That includes the most common
                  retail barcodes (EAN-13, UPC-A, EAN-8), the shipping workhorses (Code 128, GS1-128, ITF-14),
                  2D codes like Data Matrix and PDF417, and postal codes from around the world. Whatever
                  barcode you need, this tool can probably make it.
                </p>

                <h3>Why Use Our Free Barcode Generator?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>100+ barcode types in one place.</strong> EAN-13, UPC-A, Code 128, ITF-14, GS1-128,
                    Data Matrix, PDF417, Aztec, postal codes, and many more — all free, all in one tool.
                  </li>
                  <li>
                    <strong>Instant PNG, SVG, and JPG download.</strong> Pick the format that fits your job. PNG
                    for the web, SVG for sharp print at any size, JPG for emails, and even GIF or PDF if you
                    need them.
                  </li>
                  <li>
                    <strong>Private by design.</strong> Nothing is sent to a server. The barcode is drawn
                    right inside your browser using a small open-source library called bwip-js. Your data stays
                    on your computer.
                  </li>
                  <li>
                    <strong>Open and go.</strong> No account, no email, no credit card. The tool is free for
                    everyone, forever.
                  </li>
                  <li>
                    <strong>Unlimited.</strong> Make one barcode or one thousand. No daily limit, no hidden
                    upgrade prompt. What you see is what you get.
                  </li>
                </ul>

                <h3>How Barcode Generation Works: A Simple Explanation</h3>
                <p>
                  Every barcode is built using a set of rules. The rules are called a <strong>symbology</strong>
                  or barcode standard. EAN-13 has one set of rules. Code 128 has another. The rules tell the
                  computer how wide to make each bar, how much space to leave between bars, and how to add a
                  check digit so a scanner can tell if the barcode was read correctly.
                </p>
                <p>
                  When you type your data into the box and pick a type, our generator passes both to bwip-js.
                  The library reads the rules for that type, draws the bars on a small canvas inside your
                  browser, and shows the picture on your screen. If your type includes human-readable text
                  (like the 13 digits under an EAN-13), that text is part of the standard and is drawn at the
                  same time. You do not need to add it yourself.
                </p>

                <h3>Step-by-Step: Using the Barcode Generator</h3>
                <p>It only takes four steps to make a barcode:</p>
                <ol>
                  <li>
                    <strong>Pick a barcode type.</strong> Choose from the type list at the top. The most popular
                    types are EAN-13 (retail in Europe and most of the world), UPC-A (retail in North America),
                    and Code 128 (shipping and logistics). Each type has its own rules.
                  </li>
                  <li>
                    <strong>Type your data.</strong> Put your numbers or text in the data box. For EAN-13, that
                    is 12 or 13 digits. For Code 128, it can be letters, numbers, or symbols. The sample value
                    that loads with each type shows you what good data looks like.
                  </li>
                  <li>
                    <strong>See the live preview.</strong> As you type, the barcode draws itself again. If the
                    data is wrong for the type, you will see an error message. Fix the data and the preview
                    updates.
                  </li>
                  <li>
                    <strong>Download PNG, SVG, or JPG.</strong> Pick the format you need and click Download.
                    The file saves to your device in a second. PNG for the web, SVG for print, JPG for email.
                  </li>
                </ol>

                <h3>Real-World Examples of Barcodes</h3>
                <p>Here are three real barcodes you can generate right now:</p>
                <ul>
                  <li>
                    <strong>Nutella EAN-13 — 3017620422003.</strong> This is the real barcode on a Nutella jar
                    sold in Europe. Pick EAN-13, type <code>3017620422003</code>, and you get the same bars that
                    appear on the jar. The last digit (3) is the check digit.
                  </li>
                  <li>
                    <strong>Code 128 shipping label — ABC-1234.</strong> Many shipping labels use Code 128
                    because it handles letters and numbers. Pick Code 128, type <code>ABC-1234</code>, and you
                    get a clean barcode ready for a courier label.
                  </li>
                  <li>
                    <strong>ITF-14 outer case — 1234567890123.</strong> Big cardboard shipping cases use ITF-14.
                    Pick ITF-14, type <code>1234567890123</code>, and you get the thick bars you see on the side
                    of wholesale boxes.
                  </li>
                </ul>

                <h3>Who Uses a Barcode Generator? Industries and Roles</h3>
                <p>Lots of jobs need barcodes. Here are five big ones:</p>
                <ul>
                  <li>
                    <strong>Retail.</strong> Shops and brands put EAN-13 or UPC-A barcodes on every product so
                    the cash register can scan the price. A small maker selling soap at a market needs the same
                    EAN-13 as a giant brand.
                  </li>
                  <li>
                    <strong>Logistics.</strong> Shipping companies use Code 128 and GS1-128 on labels so
                    packages can be tracked from warehouse to doorstep. SSCC-18 numbers label every pallet.
                  </li>
                  <li>
                    <strong>Manufacturing.</strong> Factories tag parts, tools, and work-in-progress with Code
                    39 or Data Matrix barcodes so the line can scan them at each step.
                  </li>
                  <li>
                    <strong>Publishing.</strong> Every book has an ISBN, which becomes an EAN-13 barcode
                    starting with 978 or 979. Bookstores and warehouses scan it to identify the title.
                  </li>
                  <li>
                    <strong>Healthcare.</strong> Hospitals use HIBC barcodes on medicine and patient wristbands
                    so the right drug goes to the right person. Pharmacy chains scan GS1-128 on every pack.
                  </li>
                </ul>

                <h3>Barcode Generator Glossary: Key Terms Explained</h3>
                <p>These six words come up a lot. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Barcode</strong></dt>
                    <dd>A picture of black and white bars (or squares) that a scanner can read and turn back into
                    text or numbers.</dd>
                  </div>
                  <div>
                    <dt><strong>Symbology</strong></dt>
                    <dd>The set of rules for one barcode type. EAN-13 is a symbology. Code 128 is another. Each
                    symbology says how to draw the bars and how to add a check digit.</dd>
                  </div>
                  <div>
                    <dt><strong>EAN-13</strong></dt>
                    <dd>The 13-digit retail barcode used in Europe and most of the world. The first digits are
                    the country prefix, the next ones are the maker code, and the last is a check digit.</dd>
                  </div>
                  <div>
                    <dt><strong>UPC-A</strong></dt>
                    <dd>The 12-digit retail barcode used in the United States and Canada. Same idea as EAN-13,
                    just shorter. A UPC-A can be turned into an EAN-13 by adding a leading zero.</dd>
                  </div>
                  <div>
                    <dt><strong>Code 128</strong></dt>
                    <dd>A flexible barcode that holds letters, numbers, and symbols. Common on shipping labels
                    and any time you need more than just digits.</dd>
                  </div>
                  <div>
                    <dt><strong>Quiet Zone</strong></dt>
                    <dd>The blank white space around the bars. Scanners need it to find where the barcode
                    starts and ends. Too little quiet zone is a top cause of failed scans.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Five tips that will help your barcodes scan cleanly every time:</p>
                <ul>
                  <li>
                    <strong>Pick the right type for your use case.</strong> Use EAN-13 for European retail, UPC-A
                    for North American retail, Code 128 for shipping, ITF-14 for outer cases, and Data Matrix
                    for tiny labels.
                  </li>
                  <li>
                    <strong>Validate check digits first.</strong> EAN-13, UPC-A, ITF-14, and SSCC-18 all end in
                    a check digit. Run your number through a check-digit calculator first so the barcode is
                    not rejected at the till.
                  </li>
                  <li>
                    <strong>Leave the quiet zone alone.</strong> The blank space around the bars is part of the
                    standard. Do not crop it tight or cover it with text. A safe rule is at least 10x the
                    narrowest bar width.
                  </li>
                  <li>
                    <strong>Test scan before you print.</strong> Always scan a sample with a real scanner or a
                    phone camera app before you print a thousand labels. Better to find a problem now than at
                    the cash register.
                  </li>
                  <li>
                    <strong>Use vector SVG for print.</strong> SVG stays sharp at any size. PNG can look blurry
                    when scaled up. For anything that goes on a real product, label, or box, choose SVG.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>Four mistakes cause most barcode problems:</p>
                <ul>
                  <li>
                    <strong>Using the wrong type for the country.</strong> EAN-13 is the standard in Europe and
                    most of the world. UPC-A is the standard in the United States and Canada. Pick the wrong
                    one and your product may not scan at foreign retailers.
                  </li>
                  <li>
                    <strong>Wrong data length.</strong> EAN-13 needs 12 or 13 digits, no letters. UPC-A needs
                    11 or 12 digits. Code 128 takes letters too. If your data is the wrong length, the generator
                    will show an error.
                  </li>
                  <li>
                    <strong>No quiet zone.</strong> If you crop the white border off the barcode, the scanner
                    cannot find the start and end of the bars. Always keep the quiet zone the standard asks for.
                  </li>
                  <li>
                    <strong>Low-resolution PNG for print.</strong> A small PNG looks fuzzy when printed on a
                    product box. For anything that goes on a real product, label, or box, choose SVG or use a
                    high scale.
                  </li>
                </ul>

                <h3>Barcode Generator vs Other Methods</h3>
                <p>
                  There are paid barcode programs like <strong>BarTender</strong> and <strong>TEC-IT</strong>.
                  They are good if you need to link barcodes to a database, print to a special label printer,
                  or follow strict enterprise rules. They cost money, need a license, and often run on one
                  computer. For a quick barcode or a small batch, they are overkill.
                </p>
                <p>
                  There are also online barcode services that send your data to a server. Our tool is different.
                  It runs entirely in your browser, and your data never leaves your device. For most jobs — a
                  product launch, a shipping label, a school project, a one-off asset tag — this free tool
                  does exactly what you need with no strings attached.
                </p>

                <h3>Ready to Generate Your Barcode?</h3>
                <p>
                  You now know what a barcode generator is, how it works, who uses it, and what mistakes to
                  avoid. The next step is to try it yourself. Pick a barcode type from the list, type your data,
                  watch the live preview, and download in your favorite format. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the generator above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 7.5: RELATED BARCODE TOOLS
              ═══════════════════════════════════════════════════════════════════ */}
          <RelatedBarcodeTools currentHref="/barcode-generator/" />


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 7: FAQ
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
          </section>          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 8: FINAL CTA
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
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
          {/* ═══════════════════════════════════════════════════════════════════
              TOOL VIEW — matches QR generator download page background layout
              Desktop: left showcase (primary gradient) + right controls (soft gradient)
              Mobile:  top showcase (primary gradient, 42vh) + bottom controls (bg-background, rounded overlap)
              ═══════════════════════════════════════════════════════════════════ */}
          {/* DESKTOP TOOL VIEW — unchanged, 3-column layout */}
          <div className="hidden md:block h-full">
          <div className="h-full flex flex-col">
            {/* Full-screen 3-part layout (top bar removed for premium full-screen feel, matching QR download page) */}

            {/* 3-part layout: preview (1st) → data+settings (2nd) → barcode list (3rd) */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              {/* ── Part 1: Preview — primary gradient (bottom mobile / right desktop) — order-3 md:order-3 ── */}
              <div className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to shrink-0 h-[30vh] sm:h-[36vh] md:h-auto md:w-[42%] xl:w-[40%] md:flex md:flex-col order-1 md:order-3">
                <div className="h-full md:flex-1 flex flex-col items-center justify-center p-3 sm:p-4 md:p-5">
                  {/* preview canvas (always mounted so canvasRef stays valid across error→success) */}
                  <div className="relative flex flex-col items-center justify-center min-h-[120px] sm:min-h-[160px]">
                    <canvas
                      ref={canvasRef}
                      className={`max-w-full rounded-md shadow-lg shadow-black/20 ${transparent ? '' : 'bg-white'}`}
                      style={{ imageRendering: 'auto', display: error || isLoading ? 'none' : 'block' }}
                      aria-label={`${currentType?.name || 'Barcode'} preview`}
                    />
                    {isLoading && (
                      <Loader2 className="absolute h-6 w-6 animate-spin text-white/90" />
                    )}
                    {error && (
                      <div className="absolute inset-0 flex items-center justify-center p-4">
                        <div className="text-center text-xs text-white/90 max-w-xs bg-black/25 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                          {error}
                        </div>
                      </div>
                    )}
                  </div>
                  {currentType && (
                    <p className="mt-3 text-center text-[10px] sm:text-xs text-white/70 font-medium">{currentType.desc}</p>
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
                      onClick={copyEmbedLink}
                      disabled={isLoading}
                      aria-busy={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Link'}
                    </button>
                  </div>
                </div>
              </div>

              {/* ── Part 2: Data input + Settings (second on mobile, center desktop) — order-2 ── */}
              <div className="order-3 md:flex-1 md:min-h-0 md:overflow-y-auto md:border-r md:border-border/40 bg-background md:bg-gradient-to-bl md:from-slate-50 md:via-white md:to-primary-gradient-to/30 dark:md:from-slate-950 dark:md:via-background dark:md:to-primary-gradient-to/10 md:rounded-none relative z-10 md:shadow-none">
                  <div className="px-3 sm:px-5 md:px-5 xl:px-6 pt-4 sm:pt-5 md:pt-6 pb-4 sm:pb-8">
                    {/* heading — compact on mobile, prominent on desktop */}
                    <div className="mb-3 sm:mb-5">
                      {view === 'tool' ? (
                      <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">Create Your Barcode</h1>
                    ) : (
                      <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">Create Your Barcode</h2>
                    )}
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-1.5">Enter data, then download.</p>
                    </div>

                    {/* Data input — boxed & prominent, compact on mobile */}
                    <div className="mb-3 sm:mb-5 rounded-xl border border-border bg-card p-3 sm:p-5 shadow-sm">
                      <Label htmlFor="bc-data" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                        <Settings2 className="h-4 w-4" /> Data
                      </Label>
                      <Input id="bc-data" value={data} onChange={(e) => setData(e.target.value)} placeholder="Enter data..." inputMode={NUMERIC_ONLY_TYPES.has(selectedType) ? 'numeric' : 'text'} className="text-sm h-11 sm:h-12 font-mono" />
                      <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-muted-foreground/70">{currentType ? `Format: ${currentType.hint}` : 'Text or numbers to encode.'}</p>
                    </div>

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
                          <select value={downloadFormat} onChange={(e) => setDownloadFormat(e.target.value as 'gif' | 'png' | 'jpg' | 'svg' | 'pdf')} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-2">
                            <option value="gif">GIF (default)</option>
                            <option value="png">PNG</option>
                            <option value="jpg">JPG</option>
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
                            <Label htmlFor="bc-height" className="text-[10px] font-semibold">Height</Label>
                            <Input id="bc-height" type="number" min={1} max={50} value={height} onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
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
                                  <Label className="text-[10px] font-semibold">Padding (margins)</Label>
                                  <Input type="number" min={0} max={50} value={padding} onChange={(e) => setPadding(Math.min(50, Math.max(0, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                                </div>
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer mt-2">
                                <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="h-4 w-4 rounded border-input" />
                                <span className="text-[10px] font-medium text-foreground">Transparent background (PNG/SVG/GIF)</span>
                              </label>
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
                </div>

                {/* ── Part 3: Barcode type list (left desktop / bottom mobile) — order-3 md:order-1 ── */}
                <div className="order-2 md:order-1 md:w-[280px] xl:w-[300px] md:shrink-0 md:min-h-0 md:overflow-y-auto max-h-[30vh] md:max-h-none overflow-y-auto">
                  <div className="px-3 sm:px-4 md:px-4 pt-4 sm:pt-4 md:pt-6 pb-3 sm:pb-4">
                    <h3 className="text-[10px] sm:text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                      <Barcode className="h-4 w-4" /> Barcode Types
                    </h3>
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
                    <div className="space-y-3" style={{ scrollbarWidth: 'thin' }}>
                      {/* sticky mini-header so category labels stay visible while scrolling the list */}
                      {BARCODE_CATEGORIES.map((cat) => (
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
                  </div>
                </div>
            </div>
          </div>
          </div>
          {/* MOBILE TOOL VIEW — tab-based layout (mobile only) */}
          <div className="md:hidden flex flex-col h-full">
            {/* Preview at top — always visible */}
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to h-[35vh]">
              {/* Home button — top-left, always visible on mobile */}
              <button
                onClick={exitTool}
                className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white text-[10px] font-semibold backdrop-blur-sm active:scale-95 transition-all"
                aria-label="Back to overview / Home"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Home
              </button>
              <div className="h-full flex flex-col items-center justify-center p-3">
                <div className="relative flex flex-col items-center justify-center min-h-[120px]">
                  <canvas
                    ref={mobileCanvasRef}
                    className={`max-w-full rounded-md shadow-lg shadow-black/20 ${transparent ? '' : 'bg-white'}`}
                    style={{ imageRendering: 'auto', display: error || isLoading ? 'none' : 'block' }}
                    aria-label={`${currentType?.name || 'Barcode'} preview`}
                  />
                  {isLoading && <Loader2 className="absolute h-6 w-6 animate-spin text-white/90" />}
                  {error && (
                    <div className="absolute inset-0 flex items-center justify-center p-4">
                      <div className="text-center text-xs text-white/90 max-w-xs bg-black/25 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                        {error}
                      </div>
                    </div>
                  )}
                </div>
                {currentType && (
                  <p className="mt-2 text-center text-[10px] text-white/70 font-medium">{currentType.desc}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2 justify-center items-center">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isLoading}
                    aria-busy={isLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-primary hover:bg-white/90 text-xs font-bold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 disabled:opacity-60 disabled:pointer-events-none"
                  >
                    <Download className="h-4 w-4" /> {downloadFormat.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={copyEmbedLink}
                    disabled={isLoading}
                    aria-busy={isLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Link'}
                  </button>
                </div>
              </div>
            </div>
          
            {/* Tab content — shows one section at a time */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-background">
              {mobileTab === 'data' && (
                <div className="p-3">
                  <h2 className="text-lg font-extrabold tracking-tight text-foreground mb-1">Data Input</h2>
                  <p className="text-xs text-muted-foreground mb-3">Enter data, then download.</p>
                  <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
                    <Label htmlFor="bc-data-mobile" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                      <Settings2 className="h-4 w-4" /> Data
                    </Label>
                    <Input id="bc-data-mobile" value={data} onChange={(e) => setData(e.target.value)} placeholder="Enter data..." inputMode={NUMERIC_ONLY_TYPES.has(selectedType) ? 'numeric' : 'text'} className="text-sm h-11 font-mono" />
                    <p className="mt-1.5 text-[11px] text-muted-foreground/70">{currentType ? `Format: ${currentType.hint}` : 'Text or numbers to encode.'}</p>
                  </div>
                </div>
              )}
          
              {mobileTab === 'customize' && (
                <div className="p-3">
                  <h3 className="text-[10px] font-bold text-foreground mb-2 flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5" /> Customize
                  </h3>
                  <div className="space-y-2.5">
                    <div>
                      <Label className="text-[10px] font-semibold">Download format</Label>
                      <select value={downloadFormat} onChange={(e) => setDownloadFormat(e.target.value as 'gif' | 'png' | 'jpg' | 'svg' | 'pdf')} className="mt-1 w-full h-8 rounded border border-input bg-background text-xs px-2">
                        <option value="gif">GIF (default)</option>
                        <option value="png">PNG</option>
                        <option value="jpg">JPG</option>
                        <option value="svg">SVG (vector)</option>
                        <option value="pdf">PDF (print)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-[10px] font-semibold">Scale</Label>
                        <Input type="number" min={1} max={10} value={scale} onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))} className="mt-1 text-xs" />
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold">Height</Label>
                        <Input type="number" min={1} max={50} value={height} onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bars</Label>
                        <div className="flex gap-1 mt-1">
                          <input type="color" value={barColor} onChange={(e) => setBarColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                          <Input value={barColor} onChange={(e) => setBarColor(e.target.value)} className="text-[10px] font-mono" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bg</Label>
                        <div className="flex gap-1 mt-1">
                          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                          <Input value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="text-[10px] font-mono" />
                        </div>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={includetext} onChange={(e) => setIncludetext(e.target.checked)} className="h-4 w-4 rounded border-input" />
                      <span className="text-[10px] font-medium text-foreground">Show text</span>
                    </label>
                    <div className="pt-2 mt-2 border-t border-border/30">
                      <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="w-full flex items-center justify-between text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        <span>Advanced Settings</span>
                        <ArrowRight className={`h-3 w-3 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
                      </button>
                      {showAdvanced && (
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
                            <Label className="text-[10px] font-semibold">Padding (margins)</Label>
                            <Input type="number" min={0} max={50} value={padding} onChange={(e) => setPadding(Math.min(50, Math.max(0, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                          </div>
                        </div>
                      )}
                      <label className="flex items-center gap-2 cursor-pointer mt-2">
                        <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="h-4 w-4 rounded border-input" />
                        <span className="text-[10px] font-medium text-foreground">Transparent background</span>
                      </label>
                      <button type="button" onClick={resetToDefaults} className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[10px] font-semibold transition-colors active:scale-95">
                        <RotateCcw className="h-3 w-3" /> Reset to defaults
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          
            {/* Barcode Types horizontal scroll — always visible at bottom (last end part) */}
            <div className="shrink-0 border-t border-border bg-muted/30">
              <div className="px-2 py-1.5">
                <div className="flex overflow-x-auto gap-1.5 pb-0.5" style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
                  {BARCODE_CATEGORIES.flatMap((cat) => cat.types).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => goToType(t.id)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold transition-all whitespace-nowrap ${
                        selectedType === t.id
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-background text-foreground hover:bg-accent/40'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom tab bar — fixed at bottom */}
            <div className="shrink-0 border-t border-border bg-background">
              <div className="grid grid-cols-3">
                <button
                  onClick={() => setShowTypesDrawer(true)}
                  className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors text-muted-foreground`}
                >
                  <Barcode className="h-4 w-4" />
                  Types
                </button>
                <button
                  onClick={() => setMobileTab('data')}
                  className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors ${mobileTab === 'data' ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  <Settings2 className="h-4 w-4" />
                  Data
                </button>
                <button
                  onClick={() => setMobileTab('customize')}
                  className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors ${mobileTab === 'customize' ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  <Palette className="h-4 w-4" />
                  Customize
                </button>
              </div>
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              MOBILE: Types Drawer — slides in from the right side
              Opens when user taps "Types" tab. Full-height, ~85% width.
              Tap a type → select it + close drawer. Tap backdrop → close.
              ═══════════════════════════════════════════════════════════════════ */}
          {showTypesDrawer && (
            <>
            <style>{`
              @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
              @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
            <div className="md:hidden fixed inset-0 top-14 z-[200] flex" onClick={() => setShowTypesDrawer(false)}>
              {/* Backdrop — fade in */}
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }} />
              {/* Drawer panel — slides in from right with curve */}
              <div
                className="relative ml-auto w-[80%] max-w-xs h-full bg-background shadow-2xl flex flex-col overflow-hidden rounded-l-2xl"
                style={{ animation: 'slideInRight 0.3s cubic-bezier(0.22, 1, 0.36, 1)', willChange: 'transform' }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Drawer header */}
                <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Barcode className="h-5 w-5 text-primary" />
                    <h3 className="text-sm font-bold text-foreground">Barcode Types</h3>
                  </div>
                  <button
                    onClick={() => setShowTypesDrawer(false)}
                    className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
                    aria-label="Close barcode types drawer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Back to Overview button */}
                <div className="shrink-0 px-3 pt-3">
                  {isTypeRoute ? (
                    <a href="/barcode-generator/" className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] font-semibold transition-colors no-underline">
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
                    </a>
                  ) : (
                    <button onClick={exitTool} className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] font-semibold transition-colors">
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
                    </button>
                  )}
                </div>

                {/* Types list — scrollable, full vertical list grouped by category */}
                <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3" style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
                  <div className="space-y-4">
                    {BARCODE_CATEGORIES.map((cat) => (
                      <div key={cat.label}>
                        <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">{cat.label}</div>
                        <div className="space-y-0.5">
                          {cat.types.map((t) => (
                            <button
                              key={t.id}
                              onClick={() => { goToType(t.id); setShowTypesDrawer(false); }}
                              className={`w-full text-left p-2.5 rounded-lg border transition-all ${selectedType === t.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-transparent hover:bg-accent/40'}`}
                            >
                              <div className="text-[11px] font-semibold text-foreground leading-tight">{t.name}</div>
                              <div className="text-[9px] text-muted-foreground/70 leading-tight mt-0.5">{t.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </>
          )}
        </>
      )}

      {/* Footer only on marketing overview (tool view is full-screen premium, matching QR download page) */}
      {view === 'marketing' && <PremiumFooter />}
    </ContentPageShell>
  );
}
