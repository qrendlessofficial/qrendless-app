'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Layers,
  Loader2,
  Download,
  Upload,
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
  FileSpreadsheet,
  Image as ImageIcon,
  AlertCircle,
  Grid3x3,
  Archive,
  Layers as LayersIcon,
  Barcode,
} from 'lucide-react';
import { BARCODE_CATEGORIES, findBarcodeType, TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Types ────────────────────────────────────────────────────────────────
interface GeneratedBarcode {
  data: string;
  dataUrl: string; // PNG data URL
  width: number;
  height: number;
  ok: boolean;
  error?: string;
}

// ─── Marketing data ───────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: `${TOTAL_BARCODE_TYPES}+ Barcode Types`, detail: 'Linear, 2D, GS1, postal' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server processing' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'ZIP + Grid PDF', detail: 'Download bulk in 2 formats' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Bulk Generation',
    desc: 'Paste a list or upload a CSV — get hundreds of barcodes rendered in seconds, entirely in your browser via bwip-js WebAssembly.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Archive,
    title: 'ZIP of PNGs',
    desc: 'Download every barcode as an individual high-resolution PNG, zipped into a single archive — perfect for import into your WMS or PIM.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Grid3x3,
    title: 'Print-Ready Grid PDF',
    desc: 'Alternatively, export all barcodes laid out in a grid on a single PDF — print-ready, no further formatting needed.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Your data never leaves your browser. CSV uploads are parsed client-side. Bulk generation runs entirely in your browser.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: FileSpreadsheet,
    title: '1. Paste or Upload Data',
    desc: 'Type or paste one barcode value per line into the textarea, or upload a CSV with one value per line / first column. We strip empty lines and trim whitespace.',
  },
  {
    icon: Settings2,
    title: '2. Pick Type & Scale',
    desc: `Select from ${TOTAL_BARCODE_TYPES}+ barcode types — Code128, EAN-13, UPC-A, Data Matrix, PDF417, GS1-128, ISBN, and more. Adjust scale (1-10) for the output resolution.`,
  },
  {
    icon: Download,
    title: '3. Generate & Download',
    desc: 'Click Generate. Watch progress bar move ("Processing 5 of 50…"). Preview the first 10 thumbnails. Then download all barcodes as a ZIP of PNGs or a grid PDF.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Products', desc: 'Bulk-generate EAN-13 / UPC-A barcodes for an entire SKU catalog from a CSV exported by your POS or PIM system.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Create Code128 / GS1-128 tracking barcodes in bulk for shipping labels, carton IDs, and warehouse pick lists.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Batch-generate Data Matrix codes for parts tracking, production line identification, and quality-control workflows.' },
  { icon: Smartphone, name: 'Event Tickets', desc: 'Generate unique Aztec / PDF417 codes for thousands of event tickets, boarding passes, or one-time coupons.' },
  { icon: Users, name: 'Libraries & Schools', desc: 'Print Codabar / Telepen labels for book collections and student ID cards — one batch per shelf or class.' },
  { icon: Boxes, name: 'Warehouse Inventory', desc: 'Bulk-create ITF-14 / GS1-128 carton labels for inbound shipments — print the grid PDF straight to a label printer.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the bulk barcode generator free?',
    a: `Yes. No signup, no API key, no watermark. Generate as many barcodes as you want in one batch — 100, 500, 1,000 — all for free, all in your browser.`,
  },
  {
    q: 'How many barcodes can I generate at once?',
    a: 'The tool processes as many lines as your browser can render. For best performance, keep batches under ~500 barcodes. The ZIP will include one PNG per barcode and the grid PDF will lay them all out automatically.',
  },
  {
    q: `What barcode types can I generate in bulk?`,
    a: `Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, GS1 Data Matrix, ISBN, and ${TOTAL_BARCODE_TYPES}+ more — all from the same dropdown, all rendered in your browser via bwip-js.`,
  },
  {
    q: 'How does the CSV upload work?',
    a: 'Click "Upload CSV" and select a file. The tool parses it client-side: if a row has multiple columns, the first column is used. Empty lines and whitespace are stripped. No data is sent to a server.',
  },
  {
    q: 'What download formats are supported?',
    a: 'Two formats: (1) a ZIP archive with one PNG per barcode — perfect for importing into inventory systems or printing individually; (2) a single grid PDF with all barcodes laid out in rows and columns — print-ready.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Every barcode is rendered 100% in your browser via bwip-js (WebAssembly). No CSV upload, no list data, no barcode text ever leaves your device. The ZIP and PDF are generated client-side too.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function BulkBarcodeClient() {
  const [dataText, setDataText] = useState('ABC-001\nABC-002\nABC-003\nABC-004\nABC-005\nABC-006\nABC-007\nABC-008\nABC-009\nABC-010');
  const [selectedType, setSelectedType] = useState('code128');
  const [scale, setScale] = useState(3);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [generated, setGenerated] = useState<GeneratedBarcode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const [pdfing, setPdfing] = useState(false);
  const bwipjsRef = useRef<unknown>(null);
  const [bwipReady, setBwipReady] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Parse the textarea into a clean list of barcode values
  const parseData = useCallback((raw: string): string[] => {
    return raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }, []);

  const dataCount = useMemo(() => parseData(dataText).length, [dataText, parseData]);

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        // Parse CSV: take the first column of each row
        const lines = text.split(/\r?\n/).map((line) => {
          // Naive CSV parse — first column only
          const firstComma = line.indexOf(',');
          if (firstComma === -1) return line.trim();
          return line.slice(0, firstComma).trim().replace(/^"|"$/g, '');
        });
        const cleaned = lines.filter((l) => l.length > 0).join('\n');
        setDataText(cleaned || '');
        setError(null);
      } catch {
        setError('Failed to read the CSV file. Make sure it is a valid UTF-8 text file.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [],
  );

  // Render a single barcode to a temp canvas and return its PNG data URL
  const renderBarcode = useCallback(
    (text: string): GeneratedBarcode => {
      const bwipjs = bwipjsRef.current as {
        toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      } | null;
      if (!bwipjs) {
        return { data: text, dataUrl: '', width: 0, height: 0, ok: false, error: 'bwip-js not loaded' };
      }
      const canvas = document.createElement('canvas');
      try {
        const opts: Record<string, unknown> = {
          bcid: selectedType,
          text,
          scale,
          height: 10,
          includetext: true,
          barcolor: '#000000',
          backgroundcolor: '#ffffff',
          paddingwidth: 4,
          paddingheight: 2,
        };
        // Merge per-type default options (e.g. d3aqr needs category:0)
        const typeDef = findBarcodeType(selectedType);
        if (typeDef?.options) Object.assign(opts, typeDef.options);
        bwipjs.toCanvas(canvas, opts);
        return {
          data: text,
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
          ok: true,
        };
      } catch (err) {
        return {
          data: text,
          dataUrl: '',
          width: 0,
          height: 0,
          ok: false,
          error: err instanceof Error ? err.message : 'Render failed',
        };
      }
    },
    [selectedType, scale],
  );

  // Auto-fill sample data when barcode type changes
  useEffect(() => {
    const t = findBarcodeType(selectedType);
    if (t) setDataText(t.sample);
  }, [selectedType]);

  const handleGenerate = useCallback(async () => {
    if (!bwipReady || !bwipjsRef.current) {
      setError('Barcode engine is still loading — please try again in a moment.');
      return;
    }
    const items = parseData(dataText);
    if (items.length === 0) {
      setError('Enter at least one barcode value (one per line) to generate.');
      setGenerated([]);
      return;
    }
    if (items.length > 1000) {
      setError('Too many barcodes — please limit batches to 1,000 at a time for browser performance.');
      return;
    }
    setError(null);
    setGenerating(true);
    setProgress({ current: 0, total: items.length });
    setGenerated([]);

    const results: GeneratedBarcode[] = [];
    for (let i = 0; i < items.length; i++) {
      const r = renderBarcode(items[i]);
      results.push(r);
      setProgress({ current: i + 1, total: items.length });
      // Yield to the event loop every 5 barcodes so the UI updates
      if (i % 5 === 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
    setGenerated(results);
    setGenerating(false);
  }, [bwipReady, parseData, dataText, renderBarcode]);

  // Download all as ZIP of individual PNGs
  const handleDownloadZip = useCallback(async () => {
    if (generated.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const folderName = `bulk-barcode-${selectedType}`;
      const folder = zip.folder(folderName);
      if (!folder) throw new Error('Failed to create ZIP folder');
      generated.forEach((b, i) => {
        if (b.ok && b.dataUrl) {
          const base64 = b.dataUrl.split(',')[1] || '';
          const safeName = (b.data || `barcode-${i + 1}`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 40);
          folder.file(`${String(i + 1).padStart(4, '0')}-${safeName}.png`, base64, { base64: true });
        }
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? `ZIP creation failed: ${e.message}` : 'ZIP creation failed');
    } finally {
      setZipping(false);
    }
  }, [generated, selectedType]);

  // Download all as a grid PDF
  const handleDownloadGridPdf = useCallback(async () => {
    if (generated.length === 0) return;
    setPdfing(true);
    try {
      const { jsPDF } = await import('jspdf');
      const ok = generated.filter((b) => b.ok && b.dataUrl);
      if (ok.length === 0) {
        setError('No successful barcodes to export.');
        return;
      }
      // Compute grid layout
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const cols = 4;
      const rowsPerPage = 8;
      const cellW = (pageW - margin * 2) / cols;
      const cellH = (pageH - margin * 2) / rowsPerPage;
      const maxW = cellW - 4;
      const maxH = cellH - 6;

      let idx = 0;
      ok.forEach((b) => {
        if (idx > 0 && idx % (cols * rowsPerPage) === 0) {
          pdf.addPage();
        }
        const onPageIdx = idx % (cols * rowsPerPage);
        const r = Math.floor(onPageIdx / cols);
        const c = onPageIdx % cols;
        const x = margin + c * cellW;
        const y = margin + r * cellH;
        // Fit barcode into cell preserving aspect ratio
        const aspect = b.width > 0 && b.height > 0 ? b.width / b.height : 2;
        let w = maxW;
        let h = w / aspect;
        if (h > maxH) {
          h = maxH;
          w = h * aspect;
        }
        const xOff = x + (cellW - w) / 2;
        const yOff = y + 1;
        pdf.addImage(b.dataUrl, 'PNG', xOff, yOff, w, h, undefined, 'FAST');
        // Add a tiny caption with the data
        pdf.setFontSize(5);
        pdf.setTextColor(80, 80, 80);
        pdf.text((b.data || '').slice(0, 30), x + 1, y + cellH - 1.5);
        idx++;
      });
      pdf.save(`bulk-barcode-${selectedType}-${Date.now()}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? `PDF creation failed: ${e.message}` : 'PDF creation failed');
    } finally {
      setPdfing(false);
    }
  }, [generated, selectedType]);

  // Show first 10 as preview
  const previewItems = useMemo(() => generated.slice(0, 10), [generated]);
  const okCount = useMemo(() => generated.filter((b) => b.ok).length, [generated]);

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
                    <LayersIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {TOTAL_BARCODE_TYPES}+ Types
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    ZIP + Grid PDF
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Bulk Barcode Generator
              </h1>
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Paste a list or upload a CSV — generate 100+ barcodes at once and download them as a ZIP of PNGs
                or a print-ready grid PDF. 100% browser-based, no signup, no watermark.
              </p>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100+</span>
                  <span className="text-[10px] text-white/60">Per Batch</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">{TOTAL_BARCODE_TYPES}+</span>
                  <span className="text-[10px] text-white/60">Barcode Types</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">2</span>
                  <span className="text-[10px] text-white/60">Export Formats</span>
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
            SECTION 3: BULK TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="bulk-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Bulk Generator
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Generate 100+ Barcodes at Once
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Paste a list (one barcode per line) or upload a CSV. Pick a type, set the scale, hit Generate.
                </p>
              </div>

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {/* Error */}
                  {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                    {/* ── Left: data input ── */}
                    <div className="lg:col-span-2 space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label htmlFor="bulk-data" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <FileSpreadsheet className="h-4 w-4" /> Barcode Data
                            <Badge variant="secondary" className="ml-1 text-[10px] font-mono">
                              {dataCount} value{dataCount === 1 ? '' : 's'}
                            </Badge>
                          </Label>
                          <div className="flex gap-1.5">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".csv,.txt,text/csv,text/plain"
                              onChange={handleFileUpload}
                              className="hidden"
                              id="bulk-csv-upload"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                              className="h-8 text-xs"
                            >
                              <Upload className="h-3.5 w-3.5 mr-1.5" /> Upload CSV
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setDataText('')}
                              className="h-8 text-xs"
                            >
                              Clear
                            </Button>
                          </div>
                        </div>
                        <Textarea
                          id="bulk-data"
                          value={dataText}
                          onChange={(e) => setDataText(e.target.value)}
                          placeholder={'Enter one barcode value per line\nABC-001\nABC-002\nABC-003\n...'}
                          className="text-xs font-mono h-44 sm:h-56 resize-y"
                          spellCheck={false}
                        />
                        <p className="mt-2 text-[10px] text-muted-foreground/70">
                          {currentType ? `Format: ${currentType.hint}` : 'One barcode value per line. Empty lines and whitespace are stripped.'}
                        </p>
                      </div>

                      {/* Preview grid */}
                      {previewItems.length > 0 && (
                        <div>
                          <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5" /> Preview
                            <span className="text-muted-foreground/60 normal-case font-medium">
                              (first 10 of {generated.length})
                            </span>
                          </div>
                          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                            {previewItems.map((b, i) => (
                              <div
                                key={i}
                                className={`aspect-square rounded border bg-white p-0.5 flex items-center justify-center overflow-hidden ${
                                  b.ok ? 'border-border/60' : 'border-red-300'
                                }`}
                                title={b.ok ? b.data : b.error}
                              >
                                {b.ok && b.dataUrl ? (
                                  <img
                                    src={b.dataUrl}
                                    alt={b.data}
                                    className="max-w-full max-h-full object-contain"
                                  />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-red-500" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ── Right: settings + actions ── */}
                    <div className="space-y-4">
                      {/* Barcode type */}
                      <div>
                        <Label htmlFor="bulk-type" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                          <Barcode className="h-4 w-4" /> Barcode Type
                        </Label>
                        <select
                          id="bulk-type"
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
                        <Label htmlFor="bulk-scale" className="text-xs font-bold text-foreground mb-2 block">
                          Scale (Resolution)
                        </Label>
                        <div className="flex items-center gap-2">
                          <input
                            id="bulk-scale"
                            type="range"
                            min={1}
                            max={10}
                            value={scale}
                            onChange={(e) => setScale(parseInt(e.target.value, 10))}
                            className="flex-1 h-2 cursor-pointer accent-primary"
                          />
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            value={scale}
                            onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))}
                            className="w-16 h-9 text-xs"
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground/70">
                          Higher scale = sharper PNG, larger file size.
                        </p>
                      </div>

                      {/* Generate */}
                      <Button
                        onClick={handleGenerate}
                        disabled={generating || !bwipReady || dataCount === 0}
                        className="w-full h-11 font-semibold"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating…
                          </>
                        ) : (
                          <>
                            <Zap className="h-4 w-4 mr-2" /> Generate {dataCount > 0 ? dataCount : ''} Barcode{dataCount === 1 ? '' : 's'}
                          </>
                        )}
                      </Button>

                      {/* Progress */}
                      {generating && (
                        <div className="rounded-lg border border-border/40 bg-card p-3">
                          <div className="flex items-center justify-between text-[10px] font-mono text-foreground mb-1.5">
                            <span>
                              Processing {progress.current} of {progress.total}…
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

                      {/* Result summary + downloads */}
                      {generated.length > 0 && !generating && (
                        <div className="rounded-lg border border-border/40 bg-card p-3 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Generated</span>
                            <span className="font-mono font-bold text-foreground">{okCount}/{generated.length}</span>
                          </div>
                          {okCount < generated.length && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed">
                              {generated.length - okCount} barcode{generated.length - okCount === 1 ? '' : 's'} failed to render — likely invalid data for the selected type.
                            </p>
                          )}
                          <div className="flex flex-col gap-2 pt-1">
                            <Button
                              onClick={handleDownloadZip}
                              disabled={okCount === 0 || zipping}
                              size="sm"
                              className="w-full h-9"
                            >
                              {zipping ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Archive className="h-4 w-4 mr-2" />
                              )}
                              Download ZIP ({okCount} PNGs)
                            </Button>
                            <Button
                              onClick={handleDownloadGridPdf}
                              disabled={okCount === 0 || pdfing}
                              variant="outline"
                              size="sm"
                              className="w-full h-9"
                            >
                              {pdfing ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Grid3x3 className="h-4 w-4 mr-2" />
                              )}
                              Download Grid PDF
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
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
                The Best Free Bulk Barcode Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                More types than most paid bulk generators. CSV upload, ZIP download, grid PDF — all free.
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
                Generate 100 Barcodes in 3 Steps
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
                Bulk Barcodes for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail catalogs to event tickets — generate the right barcodes in bulk for any workflow.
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
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Generate in Bulk?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. {TOTAL_BARCODE_TYPES}+ barcode types. ZIP of PNGs and grid PDF export.
              100% browser-based.
            </p>
            <a
              href="#bulk-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Zap className="h-4 w-4" /> Start Bulk Generate
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Need a single barcode?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the Single Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-labels/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Avery Label Generator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
