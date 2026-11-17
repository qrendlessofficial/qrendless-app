'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Tag,
  Loader2,
  Download,
  Settings2,
  Shield,
  ArrowRight,
  Grid3x3,
  AlertCircle,
  Barcode,
  FileText,
  Printer,
  StickyNote,
  Circle,
  Square,
  RectangleHorizontal,
} from '@/components/shared/sprite-icons';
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
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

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

const FAQ_ITEMS = [
  {
    q: 'Is the barcode label generator free?',
    a: 'Yes. No API key, no ads on the PDF. Generate as many label sheets as you want — completely free, forever.',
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
            SECTION 1+2: HERO + STATS BAR removed per user request —
            label generator tool section below now leads the marketing view.
            ═══════════════════════════════════════════════════════════════════ */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1.5: HEADER (Blueprint Bench)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><StickyNote className="h-5 w-5" /></div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Barcode Labels — Design &amp; Print Custom Labels</h1>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Create print-ready barcode labels on A4 sheets. Choose label size, spacing, and barcode type. Download as PDF and print.</p>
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
        <section className="qre-grid scroll-mt-14" id="labels-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">

                {/* ── LEFT panel — label template, data, type, scale, generate ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</div>

                  {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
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

                  <div className="mt-4 space-y-4 border-t border-border/40 pt-4">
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

                {/* ── RIGHT panel — PDF preview + layout grid ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Output</div>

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
                  <div className="mt-5 flex-1">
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
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-labels/" family="Barcode Tools" />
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
                  src="/images/barcode-tools/barcode-labels.webp"
                  alt="Free barcode label generator for Avery 5160, 5163, 5164 templates — print barcode labels on A4 and Letter sheets"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate barcode labels on Avery 5160, 5163, 5164, 8160 templates or custom A4/Letter sheets. Print-ready PDF output.</figcaption>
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
                The Best Free Barcode Label Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Five Avery templates, position-perfect grids, print-ready PDF.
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
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Print Barcode Labels?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Generate print-ready PDFs in seconds. No watermark, no account needed.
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
