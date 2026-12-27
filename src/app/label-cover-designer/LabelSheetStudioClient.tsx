'use client';

/**
 * Label Sheet Studio — the /label-cover-designer tool.
 * ─────────────────────────────────────────────────────────────────────────────
 * A deliberately DIFFERENT designer type from the Book Cover Designer:
 * a sheet/batch production studio instead of a free-form layer canvas.
 *
 * Workflow: pick a real sheet preset (Avery / A4 / thermal roll / round
 * stickers) → design ONE label with a structured editor → add batch rows
 * (typed or pasted CSV) → print a print-perfect PDF at true page scale.
 *
 * Engine: ./label-sheet-engine.ts (pure client-side, bwip-js barcodes +
 * the site-wide `qrcode` engine + jsPDF). Fonts: ./designer-fonts.ts.
 * Nothing uploads; the project auto-saves to localStorage.
 */

import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label as UILabel } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Tag, Truck, Layers, Sparkles, Type, Upload, Download, Trash2, Plus, Copy,
  Printer, FileText, ChevronLeft, ChevronRight, Loader2, FileImage, ShieldCheck,
  Info, QrCode, Table2,
} from '@/components/shared/sprite-icons';
import {
  FeatureList, HowItWorksSteps, ToolFaq, UseCaseList, RelatedToolGrid,
} from '@/components/shared/ToolLanding';

import { FONTS } from './designer-fonts';
import {
  type LabelSheetDoc, type LabelRow, type LabelDesign, type SheetPreset,
  type BarcodeKind, type FillMode, type LogoCache, type CodeAssetCache,
  SHEET_PRESETS, getSheetPreset, cellsPerSheet, sheetsNeeded,
  labelsCount, ensureCodeAssets, barcodeHint,
  parseCsvRows, newRow, defaultDoc, saveDoc, loadDoc, clearStoredDoc,
  exportSheetPdf, exportPngSheets, ensureDesignFonts, renderSheetToCanvas,
} from './label-sheet-engine';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import ContentPageShell from '@/components/shared/ContentPageShell';

// ─── Landing content (truthful to the shipped feature set) ──────────────────

const FEATURES = [
  { icon: Layers, title: 'Real sheet presets, matched to the labels you buy', desc: 'Avery 5160 / 5161 / 5163 / 5164 on US Letter, 24 / 65 / 8-up A4 grids, thermal roll dies from 4×6" down to 58×30 mm, and round jar stickers — laid out to the millimeter.' },
  { icon: Sparkles, title: 'Design one label, print a whole batch', desc: 'Add rows for every product — or paste a CSV straight from your spreadsheet — and each label gets its own title, price and barcode while keeping one clean design.' },
  { icon: Tag, title: 'Real, scannable barcodes', desc: 'Code 128, EAN-13, UPC-A, Code 39 and ITF-14 rendered by bwip-js at the correct module aspect, so hand-held scanners and checkout tills read them first try.' },
  { icon: FileImage, title: 'Real QR codes with your link', desc: 'Every label can carry a QR code — menu, shop URL, product page — built by the same engine that powers the QREndless QR Generator (ECC levels L → H).' },
  { icon: Printer, title: 'Print-perfect PDF at true page scale', desc: 'The PDF is sized exactly to the sheet or roll — print it at 100% "Actual size" and the labels line up with your die-cut paper. Standard or high (≈305 DPI) quality.' },
  { icon: Type, title: 'Brand it your way', desc: '50+ Google fonts, brand colors, logo upload, borders, divider line and alignment — a clean structured editor instead of a fiddly art canvas.' },
  { icon: ShieldCheck, title: 'Private and always saved', desc: '100% browser-based — nothing uploads to any server. Your project auto-saves in your browser, so tomorrow\'s batch is exactly where you left it.' },
  { icon: Download, title: 'PNG sheets for print shops', desc: 'Need to send the artwork out? Export every sheet as a hi-res PNG in one click, one file per page.' },
];

const HOW_IT_WORKS = [
  { icon: Layers, title: 'Pick your sheet', desc: 'Choose the preset that matches your label paper — Avery 5160 address labels, 4×2" shipping sheets, a 4×6" thermal roll, or round jar stickers.' },
  { icon: Sparkles, title: 'Design one label', desc: 'Type your brand, product name, details and price, pick fonts and colors, add your logo, and switch on the barcode and QR code.' },
  { icon: Table2, title: 'Add batch rows', desc: 'Type a row per product or paste a CSV (title, subtitle, price, barcode). One design, every label filled — no copy-paste marathons.' },
  { icon: Printer, title: 'Print at 100%', desc: 'Download the PDF and print at "Actual size" — labels land exactly on the die-cut grid. Or export PNG sheets for your print shop.' },
];

const USE_CASES = [
  { icon: Tag, name: 'Product price labels', desc: 'Small shops and market stalls print price + barcode labels for every SKU in one run.' },
  { icon: Truck, name: 'Shipping sheets', desc: 'Avery 5163 / A4 parcel layouts for order batches, with the customer address rows pasted straight from your orders CSV.' },
  { icon: FileImage, name: 'Jar, candle & soap stickers', desc: 'Round Ø63.5 mm and Ø38.1 mm stickers with logo, flavor, weight and a QR to the product story.' },
  { icon: Layers, name: 'Return address labels', desc: '30-up or 65-up mini labels — design once, print hundreds, keep the project saved for next time.' },
  { icon: Sparkles, name: 'Asset & inventory tags', desc: 'Code 128 or ITF-14 asset tags with serial rows pasted from your inventory sheet.' },
  { icon: Printer, name: 'Thermal roll printing', desc: 'Exact die-size pages (4×6", 4×2", 3×2", 2×2", 58×40, 58×30) that feed Zebra, DYMO, Brother and Xprinter rolls correctly.' },
];

const FAQS = [
  { q: 'Which sheet layouts are included?', a: 'US Letter: Avery 5160 (30 up), 5161 (20 up), 5163 (10 up) and 5164 (6 up). A4: 24-up (70×36 mm), 65-up (38.1×21.2 mm) and 8-up parcel (99×67.5 mm). Thermal rolls: 4×6", 4×2", 3×2", 2×2", 58×40 mm and 58×30 mm. Plus round stickers Ø63.5 mm (12 up) and Ø38.1 mm (24 up).' },
  { q: 'Are the barcodes really scannable?', a: 'Yes — they are rendered by bwip-js, the industry symbology library, at the correct module aspect ratio. Code 128, EAN-13, UPC-A, Code 39 and ITF-14 are supported. Print at 100% scale on a laser or thermal printer and test-scan one label before running the whole batch.' },
  { q: 'How do I print so the labels line up with my paper?', a: 'In the print dialog choose "Actual size" / 100% (never "Fit to page"), select US Letter or A4 to match your preset, and turn off any printer scaling. Run one test sheet on plain paper first and hold it against your label paper against a light.' },
  { q: 'What is the CSV format for batch rows?', a: 'One row per label with the columns: title, subtitle, price, barcode, qr. The header line is optional, and commas, semicolons or tabs all work — so you can paste straight from Excel, Google Sheets or Numbers.' },
  { q: 'Can I print on a thermal label printer?', a: 'Yes. Pick a thermal roll preset and the export is a page at the exact die size (for example 101.6 × 152.4 mm for 4×6" rolls). Export the PDF or PNG at high quality and your printer driver treats it like a native roll label.' },
  { q: 'Is my design uploaded anywhere?', a: 'No. The studio runs 100% in your browser — labels, logos, CSV data and exports never leave your device. The project auto-saves in your own browser storage, and you can reset it any time.' },
];

const RELATED = [
  { icon: FileImage, name: 'Book Cover Designer', desc: 'Kindle & print covers', href: '/book-cover-designer/' },
  { icon: Tag, name: 'Barcode Generator', desc: '105+ symbologies', href: '/barcode-generator/' },
  { icon: Layers, name: 'Bulk Barcode', desc: 'CSV → ZIP of codes', href: '/bulk-barcode/' },
  { icon: Tag, name: 'Barcode Labels', desc: 'Printable label sheets', href: '/barcode-labels/' },
  { icon: QrCode, name: 'QR Generator', desc: '1,400+ QR types', href: '/qr-generator/' },
  { icon: FileText, name: 'ZPL Generator', desc: 'Thermal printer commands', href: '/zpl-generator/' },
];

// ─── Small shared pieces ─────────────────────────────────────────────────────

const COLOR_SWATCHES = ['#ffffff', '#fffbeb', '#fef3c7', '#fde68a', '#e7f6f2', '#dcfce7', '#fde8e8', '#fce7f3', '#e0e7ff', '#1c1917', '#111827', '#14532d'];

function PanelSection({ title, icon: Icon, children, defaultOpen = false }: {
  title: string; icon: typeof Tag; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-bold text-foreground hover:bg-muted/50 transition-colors"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 text-primary shrink-0" />
          <span className="truncate">{title}</span>
        </span>
        <ChevronRight className={'h-4 w-4 text-muted-foreground transition-transform shrink-0' + (open ? ' rotate-90' : '')} />
      </button>
      {open && <div className="border-t border-border/60 px-3.5 py-3 space-y-3">{children}</div>}
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <UILabel className="text-xs font-semibold text-foreground">{label}</UILabel>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground leading-snug">{hint}</p>}
    </div>
  );
}

function SizeRow({ label, value, onChange, min, max, step = 0.5 }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-24 shrink-0 text-xs font-semibold text-muted-foreground">{label}</span>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} className="flex-1" />
      <span className="w-10 text-right text-xs font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function LabelSheetStudioClient() {
  const [view, setView] = useState<'marketing' | 'tool'>('marketing');
  const [doc, setDoc] = useState<LabelSheetDoc>(() => defaultDoc());
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);

  const [sheetPage, setSheetPage] = useState(0);
  const [mobilePane, setMobilePane] = useState<'design' | 'preview' | 'rows'>('preview');
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [busy, setBusy] = useState<'' | 'pdf' | 'png'>('');
  const [quality, setQuality] = useState<'standard' | 'high'>('standard');
  const [rowWarn, setRowWarn] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  const cacheRef = useRef<CodeAssetCache>(new Map());
  const logoRef = useRef<LogoCache>({ src: null, img: null });
  const logoInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preset = useMemo<SheetPreset>(() => getSheetPreset(doc.sheetId), [doc.sheetId]);
  const sheets = sheetsNeeded(doc, preset);
  const total = labelsCount(doc);
  const perSheet = cellsPerSheet(preset);

  // Restore the saved project once on mount (browser only) + deep-link the
  // studio: /label-cover-designer/?view=studio reopens the editor directly
  // (refresh / shared link). Browser Back/Forward stays in sync via popstate.
  // SSR always renders the marketing landing — SEO markup untouched.
  useLayoutEffect(() => {
    const saved = loadDoc();
    if (saved) setDoc(saved);
    setLoaded(true);
    const isStudio = () => new URLSearchParams(window.location.search).get('view') === 'studio';
    if (isStudio()) setView('tool');
    const onPop = () => setView(isStudio() ? 'tool' : 'marketing');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Open the studio: swaps the view and pushes a history entry so the browser
  // Back button returns to the landing (popstate syncs the view back).
  const openStudio = useCallback((patch?: Partial<LabelSheetDoc>) => {
    if (patch) setDoc((d) => ({ ...d, ...patch }));
    setMobilePane('preview');
    setView('tool');
    if (!(window.history.state as { labelStudio?: boolean } | null)?.labelStudio) {
      window.history.pushState({ labelStudio: true }, '', '/label-cover-designer/?view=studio');
    }
  }, []);

  // Back to the landing: if the studio entry was pushed, walk history back
  // (popstate syncs the view); deep links clear the param in place.
  const backToLanding = useCallback(() => {
    if ((window.history.state as { labelStudio?: boolean } | null)?.labelStudio) {
      window.history.back();
    } else {
      window.history.replaceState(null, '', '/label-cover-designer/');
      setView('marketing');
    }
  }, []);

  // Every doc change: load fonts + code assets, refresh warnings, persist,
  // redraw. Debounced save keeps typing smooth.
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    const run = async () => {
      await ensureDesignFonts(doc.design);
      const changed = await ensureCodeAssets(doc, cacheRef.current);
      if (cancelled) return;
      if (changed) bump();
      // Per-row barcode warnings from the asset cache
      const warns: Record<string, string> = {};
      if (doc.design.barcode.on) {
        for (const row of doc.rows) {
          const value = row.barcode.trim();
          if (!value) continue;
          const key = `bc|${doc.design.barcode.type}|${doc.design.barcode.showText ? 1 : 0}|${value}`;
          const asset = cacheRef.current.get(key);
          if (asset && asset.kind === 'error') warns[row.id] = asset.message;
        }
      }
      setRowWarn(warns);
      bump();
    };
    void run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, loaded]);

  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDoc(doc), 400);
  }, [doc, loaded]);

  // Logo image loading (after upload or restore)
  useEffect(() => {
    const src = doc.design.logo;
    if (!src) { logoRef.current = { src: null, img: null }; bump(); return; }
    if (logoRef.current.src === src && logoRef.current.img) return;
    const img = new Image();
    img.onload = () => { logoRef.current = { src, img }; bump(); };
    img.onerror = () => { logoRef.current = { src: null, img: null }; };
    img.src = src;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.design.logo]);

  // Sheet page clamp when the batch shrinks
  useEffect(() => {
    setSheetPage((p) => Math.min(p, sheets - 1));
  }, [sheets]);

  // Preview redraw
  useEffect(() => {
    if (view !== 'tool') return;
    const canvas = previewRef.current;
    if (!canvas) return;
    const s = preset.paper === 'roll' ? 8 : 5.5;
    renderSheetToCanvas(canvas, { doc, preset, sheetIndex: sheetPage, s, cache: cacheRef.current, logo: logoRef.current, guides: preset.paper !== 'roll' });
  }, [view, doc, preset, sheetPage, tick]);

  // ── Doc mutators ──
  const patchDesign = useCallback((patch: Partial<LabelDesign>) => {
    setDoc((d) => ({ ...d, design: { ...d.design, ...patch } }));
  }, []);

  const patchRow = useCallback((id: string, patch: Partial<LabelRow>) => {
    setDoc((d) => ({ ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);

  const addRow = useCallback(() => {
    setDoc((d) => {
      if (d.rows.length >= 500) { toast.error('Row limit reached (500 labels per batch).'); return d; }
      return { ...d, rows: [...d.rows, newRow()] };
    });
  }, []);

  const dupRow = useCallback((id: string) => {
    setDoc((d) => {
      const src = d.rows.find((r) => r.id === id);
      if (!src || d.rows.length >= 500) return d;
      const idx = d.rows.findIndex((r) => r.id === id);
      const copy: LabelRow = {
        ...src,
        id: `row-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      };
      const rows = [...d.rows];
      rows.splice(idx + 1, 0, copy);
      return { ...d, rows };
    });
  }, []);

  const delRow = useCallback((id: string) => {
    setDoc((d) => {
      if (d.rows.length <= 1) return d;
      return { ...d, rows: d.rows.filter((r) => r.id !== id) };
    });
  }, []);

  const importCsv = useCallback(() => {
    const rows = parseCsvRows(csvText);
    if (rows.length === 0) { toast.error('No rows found — check the CSV format.'); return; }
    setDoc((d) => ({ ...d, rows, fillMode: 'rows' }));
    setCsvOpen(false);
    setCsvText('');
    setMobilePane('preview');
    toast.success(`${rows.length} labels imported.`);
  }, [csvText]);

  const downloadCsvTemplate = useCallback(() => {
    const csv = 'title,subtitle,price,barcode,qr\nWildflower Honey,Raw · 340 g,$ 8.50,QRS-0001,\nClover Honey,Raw · 340 g,$ 9.20,QRS-0002,\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrendless-label-rows-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const onLogoFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { toast.error('Use a PNG, JPEG, WebP or GIF logo.'); return; }
    if (file.size > 2_000_000) { toast.error('Logo must be under 2 MB.'); return; }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('read failed'));
      r.readAsDataURL(file);
    });
    patchDesign({ logo: dataUrl });
    toast.success('Logo added to every label.');
  }, [patchDesign]);

  const doExportPdf = useCallback(async () => {
    setBusy('pdf');
    try {
      await ensureDesignFonts(doc.design);
      await ensureCodeAssets(doc, cacheRef.current);
      await exportSheetPdf(doc, preset, cacheRef.current, logoRef.current, quality);
      toast.success(`PDF ready — ${sheetsNeeded(doc, preset)} page${sheetsNeeded(doc, preset) > 1 ? 's' : ''} at ${quality === 'high' ? '≈305' : '≈203'} DPI. Print at 100% "Actual size".`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setBusy('');
    }
  }, [doc, preset, quality]);

  const doExportPng = useCallback(async () => {
    setBusy('png');
    try {
      await ensureDesignFonts(doc.design);
      await ensureCodeAssets(doc, cacheRef.current);
      const n = await exportPngSheets(doc, preset, cacheRef.current, logoRef.current, preset.paper === 'roll' ? 10 : 8);
      toast.success(`${n} PNG sheet${n > 1 ? 's' : ''} downloaded.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'PNG export failed.');
    } finally {
      setBusy('');
    }
  }, [doc, preset]);

  const resetAll = useCallback(() => {
    if (!window.confirm('Reset the whole project — sheet, design and all rows?')) return;
    clearStoredDoc();
    setDoc(defaultDoc());
    setSheetPage(0);
    toast.success('Project reset to the starter label.');
  }, []);

  const grouped = useMemo(() => {
    const groups: Record<string, SheetPreset[]> = {};
    for (const p of SHEET_PRESETS) {
      (groups[p.group] ??= []).push(p);
    }
    return groups;
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // MARKETING LANDING (view === 'marketing')
  // ─────────────────────────────────────────────────────────────────────────
  if (view === 'marketing') {
    return (
      <ContentPageShell>
      <div className="flex min-h-full flex-col">
        <section className="bg-background scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-5 sm:py-8">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                <Tag className="h-3.5 w-3.5 text-primary" /> Label Sheet Studio — batch labels, real barcodes
              </div>
              <h1 className="text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-4xl">
                Free Label Sheet Maker — Design One Label, Print a Whole Batch
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Pick a real sheet preset — Avery 5160 / 5163, A4 grids, thermal rolls or round stickers — design one
                label, paste your product rows, and print a PDF that lines up perfectly at 100%. Real barcodes and QR
                codes on every label. 100% browser-based, no signup.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openStudio()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-lg transition-all hover:bg-primary/90 active:scale-95"
                >
                  <Sparkles className="h-4 w-4" /> Open Label Sheet Studio
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Nothing uploads — your labels stay on your device
                </span>
              </div>

              {/* Preset chip strip — every chip is a shortcut: one click picks
                  that sheet preset and jumps straight into the studio */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {SHEET_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openStudio({ sheetId: p.id })}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-foreground active:scale-95"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FeatureList
          title="Why Choose Our Label Sheet Maker"
          sub="Built for real label paper: millimeter-exact presets, scannable codes, batch rows and a print-perfect PDF — all free, all in your browser."
          features={FEATURES}
          band="light"
        />
        <HowItWorksSteps
          title="Print Perfect Label Sheets in 4 Steps"
          sub="From blank page to a sheet of finished labels in about two minutes."
          steps={HOW_IT_WORKS}
          band="muted"
        />
        <UseCaseList
          title="One Tool for Every Label Job"
          sub="From market-stall price tags to full shipping batches — the Label Sheet Studio keeps every print run quick and repeatable."
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />
        <RelatedToolGrid
          title="More Free QR & Barcode Tools"
          tools={RELATED.map((t) => ({ icon: t.icon, label: t.name, subtitle: t.desc, href: t.href }))}
          currentHref="/label-cover-designer/"
          family="Designer tools"
        />
        <ToolFaq
          title="Frequently Asked Questions"
          sub="Everything about sheet presets, scannability, CSV import and printing alignment."
          faqs={FAQS}
          band="light"
        />

        {/* FINAL CTA — LAST SECTION (before footer) */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 py-8 text-center sm:py-12 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <h2 className="mb-2 text-lg font-bold text-white sm:text-2xl">Ready to print your first sheet?</h2>
            <p className="mx-auto mb-4 max-w-md text-xs text-white/70 sm:text-sm">Free, no signup, no watermark. 100% in your browser.</p>
            <button
              type="button"
              onClick={() => openStudio()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-primary shadow-lg transition-transform hover:bg-white/90 active:scale-95 sm:min-h-0 sm:text-sm"
            >
              <Tag className="h-4 w-4" /> Start Designing Labels
            </button>
          </div>
        </section>

        <PremiumFooter />
      </div>
      </ContentPageShell>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // STUDIO (view === 'tool')
  // ─────────────────────────────────────────────────────────────────────────
  const design = doc.design;
  return (
    <ContentPageShell>
    <div className="flex min-h-full flex-col bg-muted/20">
      {/* Studio top bar — sticky below the site header (inside the shell's
          scroll container, so top-0 is correct here) */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 sm:px-5">
          <Button variant="ghost" size="sm" onClick={backToLanding} className="gap-1.5 text-xs">
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex min-w-0 items-center gap-2">
            <Tag className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate text-sm font-bold text-foreground">Label Sheet Studio</span>
            <span className="hidden rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:inline">
              {total} label{total === 1 ? '' : 's'} · {sheets} sheet{sheets === 1 ? '' : 's'}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Select value={quality} onValueChange={(v) => setQuality(v as 'standard' | 'high')}>
              <SelectTrigger className="h-9 w-[112px] text-xs" aria-label="PDF quality">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">PDF ≈203 DPI</SelectItem>
                <SelectItem value="high">PDF ≈305 DPI</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={doExportPng} disabled={busy !== '' || total === 0} className="gap-1.5 text-xs">
              {busy === 'png' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} PNG
            </Button>
            <Button size="sm" onClick={doExportPdf} disabled={busy !== '' || total === 0} className="gap-1.5 text-xs">
              {busy === 'pdf' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />} Print PDF
            </Button>
          </div>
        </div>

        {/* Sheet preset picker + mobile pane tabs */}
        <div className="flex items-center gap-2 overflow-x-auto px-3 pb-2 sm:px-5" style={{ scrollbarWidth: 'none' }}>
          <Select value={doc.sheetId} onValueChange={(v) => { setDoc((d) => ({ ...d, sheetId: v })); setSheetPage(0); }}>
            <SelectTrigger className="h-8 w-[220px] shrink-0 text-xs" aria-label="Sheet preset">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(grouped).map(([g, items]) => (
                <SelectGroup key={g}>
                  <SelectLabel>{g}</SelectLabel>
                  {items.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
          <p className="hidden text-[11px] text-muted-foreground md:block">{preset.hint}</p>
          <div className="ml-auto flex gap-1 lg:hidden">
            {(['design', 'preview', 'rows'] as const).map((pane) => (
              <button
                key={pane}
                type="button"
                onClick={() => setMobilePane(pane)}
                className={
                  'rounded-full px-3 py-1.5 text-xs font-bold capitalize transition-colors ' +
                  (mobilePane === pane ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')
                }
              >
                {pane}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Studio body */}
      <div className="grid flex-1 grid-cols-1 gap-3 p-3 sm:px-5 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)_minmax(0,340px)] lg:gap-4 lg:p-4">
        {/* DESIGN PANEL */}
        <div className={(mobilePane === 'design' ? 'block' : 'hidden') + ' lg:block'}>
          <div className="space-y-2.5">
            <PanelSection title="Content" icon={Type} defaultOpen>
              <Field label="Brand line (top of every label)">
                <Input value={design.brand} onChange={(e) => patchDesign({ brand: e.target.value })} placeholder="SUNRISE HONEY CO." className="h-9 text-sm" />
              </Field>
              <Field label="Product title (per-row values override)">
                <Input value={design.title} onChange={(e) => patchDesign({ title: e.target.value })} placeholder="Wildflower Honey" className="h-9 text-sm" />
              </Field>
              <Field label="Subtitle / details">
                <Input value={design.subtitle} onChange={(e) => patchDesign({ subtitle: e.target.value })} placeholder="Raw · Unfiltered · 340 g" className="h-9 text-sm" />
              </Field>
              <Field label="Price / badge line">
                <Input value={design.price} onChange={(e) => patchDesign({ price: e.target.value })} placeholder="$ 8.50" className="h-9 text-sm" />
              </Field>
              <div className="space-y-2 pt-1">
                <SizeRow label="Brand size" value={design.brandSize} min={4} max={14} onChange={(v) => patchDesign({ brandSize: v })} />
                <SizeRow label="Title size" value={design.titleSize} min={6} max={28} onChange={(v) => patchDesign({ titleSize: v })} />
                <SizeRow label="Subtitle size" value={design.subtitleSize} min={4} max={16} onChange={(v) => patchDesign({ subtitleSize: v })} />
                <SizeRow label="Price size" value={design.priceSize} min={6} max={24} onChange={(v) => patchDesign({ priceSize: v })} />
              </div>
            </PanelSection>

            <PanelSection title="Style" icon={Sparkles} defaultOpen>
              <Field label="Font">
                <Select value={design.fontFamily} onValueChange={(v) => patchDesign({ fontFamily: v })}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(['Sans', 'Serif', 'Display', 'Script', 'Mono'] as const).map((cat) => (
                      <SelectGroup key={cat}>
                        <SelectLabel>{cat}</SelectLabel>
                        {FONTS.filter((f) => f.category === cat).map((f) => (
                          <SelectItem key={f.name} value={f.name}>{f.name}</SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Alignment">
                <div className="flex gap-1.5">
                  {(['left', 'center', 'right'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => patchDesign({ align: a })}
                      aria-pressed={design.align === a}
                      className={'flex-1 rounded-lg border px-2 py-1.5 text-xs font-bold capitalize transition-colors ' + (design.align === a ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted/60')}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Background color">
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={'Background ' + c}
                      onClick={() => patchDesign({ bgColor: c })}
                      className={'h-7 w-7 rounded-md border transition-transform ' + (design.bgColor === c ? 'border-primary ring-2 ring-primary/40' : 'border-border')}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom background color"
                    value={design.bgColor}
                    onChange={(e) => patchDesign({ bgColor: e.target.value })}
                    className="h-7 w-9 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
                  />
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Title color">
                  <input type="color" aria-label="Title color" value={design.titleColor} onChange={(e) => patchDesign({ titleColor: e.target.value })} className="h-8 w-full cursor-pointer rounded-md border border-border bg-transparent p-0.5" />
                </Field>
                <Field label="Accent / border">
                  <input type="color" aria-label="Accent color" value={design.accentColor} onChange={(e) => patchDesign({ accentColor: e.target.value })} className="h-8 w-full cursor-pointer rounded-md border border-border bg-transparent p-0.5" />
                </Field>
              </div>
              <Field label="Border">
                <div className="flex gap-1.5">
                  {(['none', 'solid', 'dashed', 'thick'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => patchDesign({ borderStyle: b })}
                      aria-pressed={design.borderStyle === b}
                      className={'flex-1 rounded-lg border px-2 py-1.5 text-xs font-bold capitalize transition-colors ' + (design.borderStyle === b ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted/60')}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </Field>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <UILabel className="text-xs font-semibold">Divider line</UILabel>
                <Switch checked={design.showDivider} onCheckedChange={(v) => patchDesign({ showDivider: v })} aria-label="Toggle divider line" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <UILabel className="text-xs font-semibold">Uppercase brand</UILabel>
                <Switch checked={design.uppercaseBrand} onCheckedChange={(v) => patchDesign({ uppercaseBrand: v })} aria-label="Toggle uppercase brand" />
              </div>
            </PanelSection>

            <PanelSection title="Logo" icon={Upload}>
              {design.logo ? (
                <div className="flex items-center gap-3">
                  <img src={design.logo} alt="Label logo preview" className="h-12 w-12 rounded-lg border border-border object-contain p-1" />
                  <Button size="sm" variant="outline" onClick={() => patchDesign({ logo: null })} className="gap-1.5 text-xs">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              ) : (
                <>
                  <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => void onLogoFile(e.target.files?.[0])} />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-border px-4 py-5 text-center transition-colors hover:border-primary/60"
                  >
                    <Upload className="h-5 w-5 text-primary" />
                    <span className="text-xs font-bold text-foreground">Upload a logo</span>
                    <span className="font-mono text-[10px] text-muted-foreground">PNG · JPEG · WebP · max 2 MB</span>
                  </button>
                </>
              )}
            </PanelSection>

            <PanelSection title="Barcode" icon={Tag}>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <UILabel className="text-xs font-semibold">Show barcode</UILabel>
                <Switch checked={design.barcode.on} onCheckedChange={(v) => patchDesign({ barcode: { ...design.barcode, on: v } })} aria-label="Toggle barcode" />
              </div>
              {design.barcode.on && (
                <>
                  <Field label="Symbology">
                    <Select value={design.barcode.type} onValueChange={(v) => patchDesign({ barcode: { ...design.barcode, type: v as BarcodeKind } })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="code128">Code 128 — any text</SelectItem>
                        <SelectItem value="ean13">EAN-13 — retail (13 digits)</SelectItem>
                        <SelectItem value="upca">UPC-A — US retail (12 digits)</SelectItem>
                        <SelectItem value="code39">Code 39 — letters + digits</SelectItem>
                        <SelectItem value="itf14">ITF-14 — cartons (14 digits)</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <p className="text-[11px] text-muted-foreground">{barcodeHint(design.barcode.type)}</p>
                  <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <UILabel className="text-xs font-semibold">Print code text</UILabel>
                    <Switch checked={design.barcode.showText} onCheckedChange={(v) => patchDesign({ barcode: { ...design.barcode, showText: v } })} aria-label="Toggle barcode text" />
                  </div>
                </>
              )}
            </PanelSection>

            <PanelSection title="QR code" icon={Info}>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <UILabel className="text-xs font-semibold">Show QR code</UILabel>
                <Switch checked={design.qr.on} onCheckedChange={(v) => patchDesign({ qr: { ...design.qr, on: v } })} aria-label="Toggle QR code" />
              </div>
              {design.qr.on && (
                <>
                  <Field label="QR data (URL, text, Wi-Fi…)" hint="Per-row values in the Rows panel override this for their own label.">
                    <Input value={design.qr.data} onChange={(e) => patchDesign({ qr: { ...design.qr, data: e.target.value } })} placeholder="https://your-shop.com" className="h-9 text-sm" />
                  </Field>
                  <Field label="Error correction">
                    <Select value={design.qr.ecc} onValueChange={(v) => patchDesign({ qr: { ...design.qr, ecc: v as 'L' | 'M' | 'Q' | 'H' } })}>
                      <SelectTrigger className="h-9 w-full text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="L">L — smallest modules</SelectItem>
                        <SelectItem value="M">M — balanced (recommended)</SelectItem>
                        <SelectItem value="Q">Q — robust</SelectItem>
                        <SelectItem value="H">H — most robust</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </>
              )}
            </PanelSection>

            <Button variant="outline" onClick={resetAll} className="w-full gap-1.5 text-xs text-destructive hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" /> Reset project
            </Button>
          </div>
        </div>

        {/* SHEET PREVIEW */}
        <div className={(mobilePane === 'preview' ? 'block' : 'hidden') + ' lg:block'}>
          <div className="flex h-full flex-col rounded-xl border border-border bg-card p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSheetPage((p) => Math.max(0, p - 1))}
                  disabled={sheetPage === 0}
                  aria-label="Previous sheet"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-muted/60 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-bold tabular-nums text-foreground">Sheet {sheetPage + 1} / {sheets}</span>
                <button
                  type="button"
                  onClick={() => setSheetPage((p) => Math.min(sheets - 1, p + 1))}
                  disabled={sheetPage >= sheets - 1}
                  aria-label="Next sheet"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-muted/60 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {preset.pageW} × {preset.pageH} mm · {perSheet} up · print at 100%
              </span>
            </div>
            <div className="flex-1 overflow-auto rounded-lg bg-muted/40 p-3" style={{ maxHeight: 'calc(100dvh - 300px)' }}>
              <canvas
                ref={previewRef}
                aria-label="Label sheet preview"
                className="mx-auto block h-auto w-full max-w-[640px] rounded-md bg-white shadow-md ring-1 ring-black/10"
              />
              {preset.paper !== 'roll' && (
                <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
                  Dashed outlines are screen guides only — they never print. Empty cells stay blank on the sheet.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ROWS PANEL */}
        <div className={(mobilePane === 'rows' ? 'block' : 'hidden') + ' lg:block'}>
          <div className="flex h-full flex-col rounded-xl border border-border bg-card">
            <div className="border-b border-border/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-foreground">Batch rows</span>
                <div className="flex gap-1">
                  {(['rows', 'copies'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDoc((d) => ({ ...d, fillMode: m as FillMode }))}
                      aria-pressed={doc.fillMode === m}
                      className={
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ' +
                        (doc.fillMode === m ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70')
                      }
                    >
                      {m === 'rows' ? 'One per row' : 'Copies'}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                {doc.fillMode === 'rows'
                  ? 'Every row prints as its own label — perfect for product batches.'
                  : `Prints ${Math.min(500, doc.copies)} copies of row 1 — perfect for address labels.`}
              </p>
              {doc.fillMode === 'copies' && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">Copies</span>
                  <Slider value={[Math.min(doc.copies, 500)]} min={1} max={500} step={1} onValueChange={(v) => setDoc((d) => ({ ...d, copies: v[0] }))} className="flex-1" />
                  <span className="w-10 text-right text-xs font-bold tabular-nums">{Math.min(doc.copies, 500)}</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 overflow-y-auto p-3" style={{ maxHeight: 'calc(100dvh - 380px)' }}>
              {doc.rows.map((row, idx) => (
                <div key={row.id} className="rounded-xl border border-border bg-background p-2.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-primary">{idx + 1}</span>
                      Label {idx + 1}
                    </span>
                    <span className="flex gap-1">
                      <button type="button" onClick={() => dupRow(row.id)} aria-label={'Duplicate label ' + (idx + 1)} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => delRow(row.id)} aria-label={'Delete label ' + (idx + 1)} disabled={doc.rows.length <= 1} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-30 dark:hover:bg-red-950/40">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <Input value={row.title} onChange={(e) => patchRow(row.id, { title: e.target.value })} placeholder="Product title" className="h-8 text-xs" aria-label={'Label ' + (idx + 1) + ' title'} />
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input value={row.subtitle} onChange={(e) => patchRow(row.id, { subtitle: e.target.value })} placeholder="Subtitle" className="h-8 text-xs" aria-label={'Label ' + (idx + 1) + ' subtitle'} />
                      <Input value={row.price} onChange={(e) => patchRow(row.id, { price: e.target.value })} placeholder="Price" className="h-8 text-xs" aria-label={'Label ' + (idx + 1) + ' price'} />
                    </div>
                    {design.barcode.on && (
                      <div>
                        <Input
                          value={row.barcode}
                          onChange={(e) => patchRow(row.id, { barcode: e.target.value })}
                          placeholder={'Barcode — ' + barcodeHint(design.barcode.type)}
                          className={'h-8 font-mono text-xs ' + (rowWarn[row.id] ? 'border-red-400 focus-visible:ring-red-400' : '')}
                          aria-label={'Label ' + (idx + 1) + ' barcode value'}
                        />
                        {rowWarn[row.id] && (
                          <p className="mt-1 flex items-start gap-1 text-[10px] leading-snug text-red-600 dark:text-red-400">
                            <Info className="mt-0.5 h-3 w-3 shrink-0" /> {rowWarn[row.id]}
                          </p>
                        )}
                      </div>
                    )}
                    {design.qr.on && (
                      <Input value={row.qr} onChange={(e) => patchRow(row.id, { qr: e.target.value })} placeholder="QR override (optional)" className="h-8 text-xs" aria-label={'Label ' + (idx + 1) + ' QR override'} />
                    )}
                  </div>
                </div>
              ))}
              <Button variant="outline" onClick={addRow} disabled={doc.rows.length >= 500} className="w-full gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add label row
              </Button>
            </div>

            {/* CSV import */}
            <div className="border-t border-border/60 p-3">
              {csvOpen ? (
                <div className="space-y-2">
                  <textarea
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={'title,subtitle,price,barcode\nWildflower Honey,Raw · 340 g,$ 8.50,QRS-0001\nClover Honey,Raw · 340 g,$ 9.20,QRS-0002'}
                    rows={5}
                    className="w-full rounded-lg border border-border bg-background p-2 font-mono text-[11px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    aria-label="Paste CSV rows"
                  />
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={importCsv} className="flex-1 gap-1.5 text-xs">Import rows</Button>
                    <Button size="sm" variant="ghost" onClick={() => setCsvOpen(false)} className="text-xs">Cancel</Button>
                  </div>
                  <button type="button" onClick={downloadCsvTemplate} className="text-[11px] font-semibold text-primary underline-offset-2 hover:underline">
                    Download a CSV template
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCsvOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2.5 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
                >
                  <Upload className="h-3.5 w-3.5" /> Paste CSV — fill every label at once
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
    </ContentPageShell>
  );
}
