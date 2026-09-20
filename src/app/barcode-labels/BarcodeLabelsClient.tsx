'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Tag,
  Loader2,
  Download,
  Settings2,
  Zap,
  Shield,
  Star,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  Users,
  Boxes,
  ArrowRight,
  Layers,
  Grid3x3,
  AlertCircle,
  Barcode,
  FileText,
  Printer,
  StickyNote,
  Circle,
  Square,
  RectangleHorizontal,
} from 'lucide-react';
import { BARCODE_CATEGORIES, findBarcodeType, TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Avery label template definitions ─────────────────────────────────────
// All units in inches. Letter page = 8.5 × 11.
interface LabelLayout {
  id: string;
  name: string;
  desc: string;
  cols: number;
  rows: number;
  labelW: number; // inches
  labelH: number; // inches
  marginLeft: number;
  marginTop: number;
  hGap: number; // horizontal gap between labels
  vGap: number; // vertical gap between labels
  shape: 'rect' | 'round';
}

const LABEL_LAYOUTS: LabelLayout[] = [
  {
    id: 'avery-5160',
    name: 'Avery 5160 / 8160',
    desc: '3 × 10 = 30 labels · 1" × 2.625"',
    cols: 3,
    rows: 10,
    labelW: 2.625,
    labelH: 1.0,
    marginLeft: 0.15625,
    marginTop: 0.5,
    hGap: 0.15625,
    vGap: 0,
    shape: 'rect',
  },
  {
    id: 'avery-5163',
    name: 'Avery 5163 / 8163',
    desc: '2 × 5 = 10 labels · 4" × 2"',
    cols: 2,
    rows: 5,
    labelW: 4.0,
    labelH: 2.0,
    marginLeft: 0.15625,
    marginTop: 0.5,
    hGap: 0.1875,
    vGap: 0.5,
    shape: 'rect',
  },
  {
    id: 'avery-5164',
    name: 'Avery 5164 / 8164',
    desc: '1 × 3 = 3 labels · 4" × 3.33"',
    cols: 1,
    rows: 3,
    labelW: 4.0,
    labelH: 3.33,
    marginLeft: 2.25,
    marginTop: 0.5,
    hGap: 0,
    vGap: 0.0,
    shape: 'rect',
  },
  {
    id: 'avery-5167',
    name: 'Avery 5167 / 8167',
    desc: '4 × 20 = 80 labels · 1.75" × 0.5"',
    cols: 4,
    rows: 20,
    labelW: 1.75,
    labelH: 0.5,
    marginLeft: 0.3,
    marginTop: 0.5,
    hGap: 0.3,
    vGap: 0,
    shape: 'rect',
  },
  {
    id: 'avery-22806',
    name: 'Avery 22806 (Round)',
    desc: '2 × 5 = 10 round labels · 2" Ø',
    cols: 2,
    rows: 5,
    labelW: 2.0,
    labelH: 2.0,
    marginLeft: 2.15625,
    marginTop: 0.5,
    hGap: 0.1875,
    vGap: 0.0,
    shape: 'round',
  },
];

// ─── Marketing data ───────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: '5 Avery Templates', detail: '5160 · 5163 · 5164 · 5167 · 22806' },
  { icon: Shield, label: '100% Browser-Based', detail: 'PDF generated client-side' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Print-Ready PDF', detail: 'Letter 8.5" × 11"' },
];

const FEATURE_CARDS = [
  {
    icon: Grid3x3,
    title: 'Avery-Perfect Grids',
    desc: 'Position-aware label generator for Avery 5160/8160, 5163/8163, 5164/8164, 5167/8167, and 22806 round labels — barcodes land on the die-cut cells.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Printer,
    title: 'Print-Ready PDF',
    desc: 'Generates a Letter-size (8.5" × 11") PDF in inches — exactly the format Avery expects. Print at 100% scale (no fit-to-page) for perfect alignment.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Settings2,
    title: 'Custom Scale 1-5',
    desc: 'Control barcode density with the scale slider — small labels (5167) get sharper, denser barcodes; large labels (5164) get larger, more readable barcodes.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Everything renders in your browser via bwip-js (WASM). No data, no barcode values, no PDF content ever leaves your device.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Settings2,
    title: '1. Pick a Label Template',
    desc: 'Choose your Avery label size — 5160/8160 (30/sheet), 5163/8163 (10/sheet), 5164/8164 (3/sheet), 5167/8167 (80/sheet), or 22806 round (10/sheet).',
  },
  {
    icon: Barcode,
    title: '2. Enter Data + Type',
    desc: `Pick a barcode type (Code128, EAN-13, UPC-A, Data Matrix, PDF417, or ${TOTAL_BARCODE_TYPES}+ more). Enter one value per line — or a single value to fill every label.`,
  },
  {
    icon: Download,
    title: '3. Generate & Print',
    desc: 'Click "Generate Labels PDF" — get a print-ready Letter-size PDF. Load an Avery sheet, print at 100% scale, and your barcodes land exactly on the die-cut labels.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Shelf Labels', desc: 'Print Code128 or EAN-13 product barcodes on Avery 5160 address labels for retail shelf-edge pricing and SKU identification.' },
  { icon: Package, name: 'Shipping & Carton Labels', desc: 'Generate GS1-128 / Code128 barcodes on Avery 5163 (2"×4") shipping labels with carton ID, PO number, and SSCC codes.' },
  { icon: Building2, name: 'Asset & Property Tags', desc: 'Print sequential Code128 asset tags on Avery 5167 (80/sheet) for fixed-asset tracking — laptops, monitors, office equipment.' },
  { icon: Smartphone, name: 'Event & Raffle Tickets', desc: 'Use Avery 5164 (3/sheet) for large barcode labels on event tickets, raffle entries, or coat-check tags — high-visibility PDF417 or QR.' },
  { icon: Users, name: 'Visitor & Member Badges', desc: 'Generate round barcode labels on Avery 22806 (2" Ø) for visitor badges, member cards, or wristband barcodes — PDF417 for high-density data.' },
  { icon: Boxes, name: 'Warehouse Bin Labels', desc: 'Print Code128 bin-location labels on Avery 5160/5163 sheets — paste on racks, shelves, and totes for accurate picking.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the barcode label generator free?',
    a: 'Yes. No signup, no API key, no watermark, no ads on the PDF. Generate as many label sheets as you want — completely free, forever.',
  },
  {
    q: 'Which Avery label templates are supported?',
    a: 'Avery 5160 / 8160 (3×10 = 30 labels, 1"×2.625"), Avery 5163 / 8163 (2×5 = 10 labels, 4"×2"), Avery 5164 / 8164 (1×3 = 3 labels, 4"×3.33"), Avery 5167 / 8167 (4×20 = 80 labels, 1.75"×0.5"), and Avery 22806 (2×5 = 10 round labels, 2" diameter).',
  },
  {
    q: 'Can I repeat the same barcode on every label?',
    a: 'Yes. Type one barcode value into the textarea and the tool fills every label on the sheet with that same value. Or type one value per line and each label gets a different barcode — the tool cycles through your list across all label positions.',
  },
  {
    q: `What barcode types can I put on a label?`,
    a: `Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, ISBN, and ${TOTAL_BARCODE_TYPES}+ more — all rendered in your browser via bwip-js.`,
  },
  {
    q: 'How do I print the labels?',
    a: 'Click "Generate Labels PDF" — the tool produces a Letter-size (8.5"×11") PDF with barcodes positioned in the exact label grid. Load an Avery label sheet into your printer, print at 100% scale (turn OFF "fit to page"), and your barcodes land exactly on the die-cut labels.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Every barcode label is rendered 100% in your browser via bwip-js (WebAssembly). No data, no barcode values, no PDF content ever leaves your device. The PDF is generated client-side with jsPDF.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeLabelsClient() {
  const [dataText, setDataText] = useState('ABC-001\nABC-002\nABC-003');
  const [selectedType, setSelectedType] = useState('code128');
  const [layoutId, setLayoutId] = useState('avery-5160');
  const [scale, setScale] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const bwipjsRef = useRef<unknown>(null);
  const [bwipReady, setBwipReady] = useState(false);

  // Load bwip-js
  useEffect(() => {
    let cancelled = false;
    import('bwip-js')
      .then((mod) => {
        if (cancelled) return;
        bwipjsRef.current = mod.default || mod;
        setBwipReady(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const currentType = useMemo(() => findBarcodeType(selectedType), [selectedType]);
  const layout = useMemo(
    () => LABEL_LAYOUTS.find((l) => l.id === layoutId) || LABEL_LAYOUTS[0],
    [layoutId],
  );
  const totalLabels = layout.cols * layout.rows;

  // Parse textarea into a clean list of values
  const parseData = useCallback((raw: string): string[] => {
    return raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }, []);

  // Render a single barcode value to a temp canvas, return PNG data URL + dims
  const renderBarcode = useCallback(
    (text: string): { dataUrl: string; width: number; height: number; ok: boolean; error?: string } => {
      const bwipjs = bwipjsRef.current as {
        toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      } | null;
      if (!bwipjs) return { dataUrl: '', width: 0, height: 0, ok: false, error: 'bwip-js not loaded' };
      const canvas = document.createElement('canvas');
      try {
        const opts: Record<string, unknown> = {
          bcid: selectedType,
          text,
          scale,
          height: 8,
          includetext: true,
          barcolor: '000000',
          backgroundcolor: 'ffffff',
          paddingwidth: 2,
          paddingheight: 1,
        };
        bwipjs.toCanvas(canvas, opts);
        return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, ok: true };
      } catch (e) {
        return {
          dataUrl: '',
          width: 0,
          height: 0,
          ok: false,
          error: e instanceof Error ? e.message : 'Render failed',
        };
      }
    },
    [selectedType, scale],
  );

  // Generate the labels PDF and the page-1 preview
  const handleGenerate = useCallback(async () => {
    if (!bwipReady || !bwipjsRef.current) {
      setError('Barcode engine is still loading — please try again in a moment.');
      return;
    }
    const items = parseData(dataText);
    if (items.length === 0) {
      setError('Enter at least one barcode value (one per line) to fill labels.');
      return;
    }
    setError(null);
    setGenerating(true);
    setProgress({ current: 0, total: totalLabels });
    setPreviewDataUrl(null);

    try {
      const { jsPDF } = await import('jspdf');
      // Letter at 72 DPI: 612 × 792 pt. Use inch units instead.
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' });

      // Allocate the values to fill every label position (cycle if too few)
      const values: string[] = [];
      for (let i = 0; i < totalLabels; i++) {
        values.push(items[i % items.length]);
      }

      let renderedCount = 0;
      let firstPageDataUrl: string | null = null;

      for (let r = 0; r < layout.rows; r++) {
        for (let c = 0; c < layout.cols; c++) {
          const idx = r * layout.cols + c;
          const value = values[idx];
          const x = layout.marginLeft + c * (layout.labelW + layout.hGap);
          const y = layout.marginTop + r * (layout.labelH + layout.vGap);

          const rendered = renderBarcode(value);
          if (rendered.ok && rendered.dataUrl) {
            // Compute scaled barcode size that fits inside label cell (preserve aspect)
            // Reserve ~0.18" at bottom for caption (only for labelH >= 0.7")
            const hasCaption = layout.labelH >= 0.7;
            const captionH = hasCaption ? 0.15 : 0;
            const cellW = layout.labelW - 0.16; // ~0.08" margin on each side
            const cellH = layout.labelH - 0.16 - captionH;
            const aspect = rendered.width > 0 && rendered.height > 0 ? rendered.width / rendered.height : 2;
            let w = cellW;
            let h = w / aspect;
            if (h > cellH) {
              h = cellH;
              w = h * aspect;
            }
            const xOff = x + (layout.labelW - w) / 2;
            const yOff = y + (layout.labelH - captionH - h) / 2 + (captionH ? 0 : 0);
            pdf.addImage(rendered.dataUrl, 'PNG', xOff, yOff, w, h, undefined, 'FAST');

            // Caption with the data value
            if (hasCaption) {
              pdf.setFontSize(5);
              pdf.setTextColor(60, 60, 60);
              const cap = value.length > 36 ? value.slice(0, 33) + '…' : value;
              pdf.text(cap, x + layout.labelW / 2, y + layout.labelH - 0.05, { align: 'center' });
            }
          } else {
            // Mark the failed label with a tiny red X mark
            pdf.setDrawColor(220, 38, 38);
            pdf.setLineWidth(0.02);
            pdf.line(
              x + 0.1,
              y + 0.1,
              x + layout.labelW - 0.1,
              y + layout.labelH - 0.1,
            );
          }
          renderedCount++;
          setProgress({ current: renderedCount, total: totalLabels });
          // Yield every 6 labels
          if (renderedCount % 6 === 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
      }

      // Capture page 1 as PNG for preview
      firstPageDataUrl = pdf.output('dataurlstring');
      setPreviewDataUrl(firstPageDataUrl);

      // Save the PDF
      const fname = `barcode-labels-${layout.id}-${selectedType}-${Date.now()}.pdf`;
      pdf.save(fname);
    } catch (e) {
      setError(e instanceof Error ? `PDF generation failed: ${e.message}` : 'PDF generation failed');
    } finally {
      setGenerating(false);
    }
  }, [bwipReady, parseData, dataText, totalLabels, layout, renderBarcode, selectedType]);

  // Build a clean layout preview spec for display
  const previewLayoutInfo = useMemo(() => {
    return {
      cols: layout.cols,
      rows: layout.rows,
      total: totalLabels,
      cellW: layout.labelW,
      cellH: layout.labelH,
    };
  }, [layout, totalLabels]);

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
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Layers className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    5 Avery Templates
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Print-Ready PDF
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Barcode Label Generator
              </h1>
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Pick an Avery label size, enter your barcode data, and generate a print-ready
                Letter-size PDF with barcodes positioned on the label grid. 100% browser-based, no signup.
              </p>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">5</span>
                  <span className="text-[10px] text-white/60">Avery Templates</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">{TOTAL_BARCODE_TYPES}+</span>
                  <span className="text-[10px] text-white/60">Barcode Types</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">PDF</span>
                  <span className="text-[10px] text-white/60">Print-Ready</span>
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
            SECTION 3: LABEL GENERATOR TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="labels-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Label Generator
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Generate Avery Barcode Labels
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Pick a label template, enter your data, choose a barcode type, click Generate.
                </p>
              </div>

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                    {/* ── Left: settings ── */}
                    <div className="lg:col-span-2 space-y-4">
                      {/* Label size selector */}
                      <div>
                        <Label className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                          <StickyNote className="h-4 w-4" /> Label Template
                        </Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {LABEL_LAYOUTS.map((l) => {
                            const isActive = l.id === layoutId;
                            const ShapeIcon =
                              l.shape === 'round'
                                ? Circle
                                : l.labelH < l.labelW
                                  ? RectangleHorizontal
                                  : Square;
                            return (
                              <button
                                key={l.id}
                                type="button"
                                onClick={() => setLayoutId(l.id)}
                                className={`text-left p-3 rounded-lg border transition-all ${
                                  isActive
                                    ? 'border-primary bg-primary/5 shadow-sm'
                                    : 'border-border/40 bg-card hover:border-border/80'
                                }`}
                              >
                                <div className="flex items-start gap-2">
                                  <ShapeIcon
                                    className={`h-4 w-4 shrink-0 mt-0.5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}
                                  />
                                  <div className="min-w-0">
                                    <div className={`text-xs font-bold ${isActive ? 'text-primary' : 'text-foreground'}`}>
                                      {l.name}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{l.desc}</div>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Data input */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label htmlFor="labels-data" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Tag className="h-4 w-4" /> Barcode Data
                          </Label>
                          <Badge variant="secondary" className="text-[10px]">
                            {previewLayoutInfo.cols} × {previewLayoutInfo.rows} = {previewLayoutInfo.total} labels
                          </Badge>
                        </div>
                        <Textarea
                          id="labels-data"
                          value={dataText}
                          onChange={(e) => setDataText(e.target.value)}
                          placeholder={'One value per line — values cycle across all label positions.\nABC-001\nABC-002\nABC-003'}
                          className="text-xs font-mono h-32 sm:h-40 resize-y"
                          spellCheck={false}
                        />
                        <p className="mt-2 text-[10px] text-muted-foreground/70">
                          {currentType ? `Format: ${currentType.hint}. ` : ''}Enter one value per line — values cycle to fill every label position on the sheet.
                        </p>
                      </div>
                    </div>

                    {/* ── Right: type + scale + generate ── */}
                    <div className="space-y-4">
                      {/* Barcode type */}
                      <div>
                        <Label htmlFor="labels-type" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                          <Barcode className="h-4 w-4" /> Barcode Type
                        </Label>
                        <select
                          id="labels-type"
                          value={selectedType}
                          onChange={(e) => setSelectedType(e.target.value)}
                          className="w-full h-10 rounded-md border border-input bg-background px-3 text-xs font-medium"
                        >
                          {BARCODE_CATEGORIES.map((cat) => (
                            <optgroup key={cat.label} label={cat.label}>
                              {cat.types.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {currentType && (
                          <p className="mt-1.5 text-[10px] text-muted-foreground/70 leading-tight">
                            {currentType.desc}
                          </p>
                        )}
                      </div>

                      {/* Scale */}
                      <div>
                        <Label htmlFor="labels-scale" className="text-xs font-bold text-foreground mb-2 block">
                          Scale (Density)
                        </Label>
                        <div className="flex items-center gap-2">
                          <input
                            id="labels-scale"
                            type="range"
                            min={1}
                            max={5}
                            value={scale}
                            onChange={(e) => setScale(parseInt(e.target.value, 10))}
                            className="flex-1 h-2 cursor-pointer accent-primary"
                          />
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            value={scale}
                            onChange={(e) => setScale(Math.min(5, Math.max(1, parseInt(e.target.value || '2', 10) || 2)))}
                            className="w-16 h-9 text-xs"
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground/70">
                          Higher scale = sharper barcode, larger file size.
                        </p>
                      </div>

                      {/* Generate */}
                      <Button
                        onClick={handleGenerate}
                        disabled={generating || !bwipReady}
                        className="w-full h-11 font-semibold"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating…
                          </>
                        ) : (
                          <>
                            <FileText className="h-4 w-4 mr-2" /> Generate Labels PDF
                          </>
                        )}
                      </Button>

                      {/* Progress */}
                      {generating && (
                        <div className="rounded-lg border border-border/40 bg-card p-3">
                          <div className="flex items-center justify-between text-[10px] font-mono text-foreground mb-1.5">
                            <span>
                              Layout {progress.current} of {progress.total} labels…
                            </span>
                            <span>{progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to transition-all duration-150"
                              style={{
                                width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Print tip */}
                      {!generating && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/30 p-3">
                          <div className="flex items-start gap-2">
                            <Printer className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed">
                              Print at 100% scale (turn OFF "fit to page") so label positions align exactly with the die-cut Avery sheet.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Preview of the generated PDF (page 1) */}
                  {previewDataUrl && !generating && (
                    <div className="mt-5">
                      <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5" /> PDF Preview (page 1)
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-3 overflow-auto max-h-[60vh] custom-scrollbar">
                        {/* The PDF data URL is shown in an <iframe> for an embedded preview */}
                        <iframe
                          src={previewDataUrl}
                          title="Label PDF preview"
                          className="w-full h-[60vh] rounded border border-border/60 bg-white"
                        />
                        <a
                          href={previewDataUrl}
                          download={`barcode-labels-${layout.id}-${selectedType}.pdf`}
                          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" /> Re-download PDF
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Layout grid visualization */}
                  <div className="mt-5">
                    <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Grid3x3 className="h-3.5 w-3.5" /> Layout Grid
                      <span className="text-muted-foreground/60 normal-case font-medium">
                        ({previewLayoutInfo.cols} × {previewLayoutInfo.rows} = {previewLayoutInfo.total} cells)
                      </span>
                    </div>
                    <div
                      className="grid gap-1 p-2 rounded border border-border bg-card"
                      style={{
                        gridTemplateColumns: `repeat(${previewLayoutInfo.cols}, minmax(0, 1fr))`,
                        aspectRatio: previewLayoutInfo.cellW > previewLayoutInfo.cellH ? `${previewLayoutInfo.cols * previewLayoutInfo.cellW} / ${previewLayoutInfo.rows * previewLayoutInfo.cellH}` : `${previewLayoutInfo.cols * previewLayoutInfo.cellW} / ${previewLayoutInfo.rows * previewLayoutInfo.cellH}`,
                      }}
                    >
                      {Array.from({ length: previewLayoutInfo.total }).map((_, i) => (
                        <div
                          key={i}
                          className={`bg-muted/40 border border-border/60 flex items-center justify-center text-[9px] text-muted-foreground/50 font-mono ${
                            layout.shape === 'round' ? 'rounded-full' : 'rounded-sm'
                          }`}
                          style={{
                            aspectRatio: `${previewLayoutInfo.cellW} / ${previewLayoutInfo.cellH}`,
                          }}
                        >
                          {i + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode label generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-labels.png"
                  alt="Free barcode label generator for Avery 5160, 5163, 5164 templates — print barcode labels on A4 and Letter sheets"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate barcode labels on Avery 5160, 5163, 5164, 8160 templates or custom A4/Letter sheets. Print-ready PDF output. 100% browser-based.</figcaption>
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
                The Best Free Barcode Label Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Five Avery templates, position-perfect grids, print-ready PDF. No signup, no watermark.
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
                Print Barcode Labels in 3 Steps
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
                Barcode Labels for Every Use
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From shelf labels to event tickets — pick the Avery template that matches your workflow.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode label generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcode Label Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode labels, Avery templates, and how to print barcode labels free.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Barcode Label Generator?</h3>
                <p>
                  A barcode label generator is a tool that puts barcodes into label templates so you can print many labels on one sheet of paper. For example, an Avery 5160 sheet has 30 labels on it. The generator takes your list of barcode values and places one barcode in each of those 30 spots. When you print the sheet on a real Avery label sheet, every label already has its own barcode. This saves you from typing each barcode one by one or paying for special label software. You just type, click, and print. The tool works in your web browser, so you do not need to install anything.
                </p>

                <h3>Why Use Our Free Barcode Label Generator?</h3>
                <p>Our generator makes label printing easy and fast. Here is why people choose it for their daily work:</p>
                <ul>
                  <li>Works with Avery 5160, 5163, 5164, 5167, and 22806 templates</li>
                  <li>Supports both A4 (Europe) and Letter (US) paper sizes</li>
                  <li>Produces a print-ready PDF you can print at home or at work</li>
                  <li>Runs 100% in your browser — no install, no signup, no login</li>
                  <li>Free and unlimited, with no watermark on the PDF output</li>
                </ul>
                <p>You can use it from any computer, tablet, or phone with a browser.</p>

                <h3>How Barcode Labels Are Generated: A Simple Explanation</h3>
                <p>
                  When you click &quot;Generate Labels PDF,&quot; here is what happens behind the screen. First, you type your barcode values — one value per line. Next, you pick an Avery template. For example, Avery 5160 fits 30 labels on one Letter sheet. The tool then takes each value, turns it into a real barcode using a library called bwip-js, and places that barcode in the next empty spot on the label sheet. When all 30 spots are full, the sheet is done. The tool then makes a PDF file with the barcodes in the exact right positions, ready for an Avery sheet. The whole process runs in your browser. No data ever leaves your computer.
                </p>

                <h3>Step-by-Step: Using the Barcode Label Generator</h3>
                <p>Follow these four simple steps to make your label sheet:</p>
                <ol>
                  <li>Type your barcode values in the text box. Put one value on each line. You can also type just one value to repeat it on every label.</li>
                  <li>Pick an Avery template from the list. Choose 5160 for 30 small labels, 5163 for 10 medium labels, 5164 for 3 big labels, 5167 for 80 tiny labels, or 22806 for 10 round labels.</li>
                  <li>Look at the live preview. You will see exactly how your barcodes fit on the page before you print.</li>
                  <li>Click &quot;Generate Labels PDF.&quot; Save the PDF and print it on a real Avery sheet. Make sure your printer is set to 100% scale, not &quot;fit to page.&quot;</li>
                </ol>

                <h3>Real-World Examples of Barcode Labels</h3>
                <p>Here are three real examples of how people use the tool every day:</p>
                <ul>
                  <li><strong>30 product EAN-13s on Avery 5160:</strong> A small shop owner makes 30 price labels for new products. Each label shows the EAN-13 barcode and the number under it. The owner sticks them on the shelves next to the prices.</li>
                  <li><strong>10 shipping SSCC-18s on Avery 5163:</strong> A warehouse prints 10 large shipping labels for pallets going out the door. Each pallet gets one big label so the truck driver can scan it.</li>
                  <li><strong>6 asset tags on Avery 5164:</strong> A school puts asset tags on 6 new laptops. Each laptop gets a Code 128 barcode label so the school can track who borrowed it.</li>
                </ul>
                <p>You can also print student ID labels, file folder labels, event tickets, name tags, and bin labels.</p>

                <h3>Who Uses a Barcode Label Generator? Industries and Roles</h3>
                <p>Many jobs use barcode labels every single day:</p>
                <ul>
                  <li><strong>Retail:</strong> Shops print price labels for shelves and products. Each label helps a cashier scan the price fast.</li>
                  <li><strong>Logistics:</strong> Shipping and warehouse teams print SSCC-18 labels for boxes and pallets. Each label tracks the box on its journey.</li>
                  <li><strong>Manufacturing:</strong> Factories print asset tags for tools and machines. Each tag tells the team who owns the tool and when it was checked.</li>
                  <li><strong>Education:</strong> Schools print student ID labels and library book labels. Each label helps the school know who borrowed what.</li>
                  <li><strong>Offices:</strong> Offices print file folder labels and equipment tags. Each tag keeps files and gear in the right place.</li>
                </ul>
                <p>Any person who needs to print many barcodes on one sheet can use this tool.</p>

                <h3>Barcode Label Glossary: Key Terms Explained</h3>
                <p>Here are some words you may see when making labels. Learn these and label printing will feel easy:</p>
                <dl>
                  <dt>Label</dt>
                  <dd>A small sticker on a sheet. One sheet has many labels in a grid.</dd>
                  <dt>Avery Template</dt>
                  <dd>A layout made by the Avery company. It tells you where each label sits on the sheet and how big it is.</dd>
                  <dt>A4</dt>
                  <dd>A paper size used in Europe and most of the world. It measures 210 × 297 mm.</dd>
                  <dt>Letter</dt>
                  <dd>A paper size used in the United States and Canada. It measures 8.5 × 11 inches.</dd>
                  <dt>Margin</dt>
                  <dd>The empty space around the edge of the page. Printers need it so the print does not get cut off.</dd>
                  <dt>Gutter</dt>
                  <dd>The empty space between two labels on the same sheet. It stops one label from touching the next.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips for clean, scannable labels every time:</p>
                <ol>
                  <li><strong>Pick the right template for your label sheets.</strong> Check the Avery box to find the number. Using the wrong template makes the barcodes print in the wrong spots.</li>
                  <li><strong>Test print on plain paper first.</strong> Hold the printed page over a real label sheet up to the light. If the barcodes line up with the labels, you are good to print.</li>
                  <li><strong>Calibrate your printer.</strong> Some printers shift the print a tiny bit. Fix this once and save the setting so every page comes out right.</li>
                  <li><strong>Use the vector PDF output.</strong> Vector barcodes stay sharp at any size. PNG or JPG can look fuzzy.</li>
                  <li><strong>Leave the quiet zone.</strong> The quiet zone is the white space around a barcode. Scanners need it to read the code.</li>
                </ol>

                <h3>Common Mistakes to Avoid</h3>
                <p>Watch out for these four common mistakes:</p>
                <ol>
                  <li><strong>Wrong template for your label sheets:</strong> If you pick 5160 but your sheet is 5163, the barcodes will not line up with the die-cut labels. The print is wasted.</li>
                  <li><strong>Low-resolution print:</strong> Always print barcodes at 600 dpi or higher. Low dpi makes fuzzy barcodes that scanners cannot read.</li>
                  <li><strong>Forgetting the quiet zone:</strong> The white border around a barcode is part of the code. Without it, scanners fail. Leave at least a small white border.</li>
                  <li><strong>Misaligned margins:</strong> Always print at 100% scale. Do not pick &quot;fit to page&quot; — that shrinks the print and breaks the layout.</li>
                </ol>

                <h3>Barcode Label Generator vs Label Software</h3>
                <p>
                  Our free tool is great for most people. It runs in your browser, needs no install, and makes clean PDFs in seconds. You can use it from any computer, tablet, or phone. It works for small shops, schools, home projects, and one-off office jobs. There is no signup, no login, and no watermark.
                </p>
                <p>
                  Paid label software like Avery Design &amp; Print or BarTender has more power. It can pull data from Excel, link to a database, and print to many printers at once. Big factories and big warehouses often pay for these tools because they print thousands of labels every day. But for one sheet or even a hundred sheets, our free generator does the job well and costs you nothing.
                </p>

                <h3>Ready to Generate Barcode Labels?</h3>
                <p>
                  You now know what a barcode label generator is, how it works, and how to use it the right way. Pick your Avery template, type your values, and download your print-ready PDF in seconds. <a href="#labels-tool">Jump back to the label generator above ↑</a>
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
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Print Barcode Labels?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. 5 Avery templates, {TOTAL_BARCODE_TYPES}+ barcode types. Print-ready Letter PDF.
            </p>
            <a
              href="#labels-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileText className="h-4 w-4" /> Start Generating
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Need bulk barcodes (no label sheet)?{' '}
              <a
                href="/bulk-barcode/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the Bulk Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Single Barcode Generator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
