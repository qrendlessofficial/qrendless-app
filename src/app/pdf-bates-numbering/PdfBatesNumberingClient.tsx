'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * Bates Numbering — sequential stamping for legal and business documents.
 * PDFCraft parity: edit.bates-numbering (Bates stamping).
 *
 * 100% browser-based: pdf-lib stamps each page with prefix + padded number +
 * suffix at the chosen position, with page-rotation compensation. The PDF is
 * never uploaded anywhere.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  FileText,
  Hash,
  CheckCircle2,
  RotateCw,
  AlertCircle,
  Loader2,
  Type,
  Layers,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type BatesResult = {
  pages: number;
  first: string;
  last: string;
  fileName: string;
  outSize: number;
};

const POSITIONS = [
  { id: 'tl', label: 'Top left' },
  { id: 'tc', label: 'Top center' },
  { id: 'tr', label: 'Top right' },
  { id: 'ml', label: 'Middle left' },
  { id: 'mc', label: 'Middle center' },
  { id: 'mr', label: 'Middle right' },
  { id: 'bl', label: 'Bottom left' },
  { id: 'bc', label: 'Bottom center' },
  { id: 'br', label: 'Bottom right' },
] as const;

const FEATURE_CARDS = [
  { icon: Hash, title: 'Sequential Numbers', desc: 'Every page gets the next number in the sequence: prefix + padded number + suffix, like ABC-000001-XYZ. Courts and archives accept this format.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Type, title: 'Your Format', desc: 'Set prefix, suffix, start number, and digit padding from 1 to 10. The live preview shows the exact stamp before you apply it.', color: 'from-primary to-primary' },
  { icon: Layers, title: 'Nine Positions', desc: 'Place the stamp anywhere: corners, edges, or the center. Font size, opacity, and margin are fully adjustable per run.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Stamping runs inside your browser with pdf-lib. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Legal Discovery', desc: 'Stamp production documents with standard Bates numbers so every page has a unique reference.' },
  { icon: Layers, name: 'Court Filings', desc: 'Number exhibits and filings sequentially with your firm prefix before submission.' },
  { icon: Hash, name: 'Contracts and Deals', desc: 'Give every page of a long contract a controlled number so pages cannot be swapped unnoticed.' },
  { icon: Type, name: 'Accounts Payable', desc: 'Prefix invoice batches (e.g. INV2026-0001) so finance teams can reference any page instantly.' },
  { icon: AlertCircle, name: 'Print Shops', desc: 'Prepare numbered handbooks, tickets, and forms for printing — all offline in the browser.' },
  { icon: Shield, name: 'Confidential Files', desc: 'Sensitive case files never leave your device while being numbered.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Build Your Format', desc: 'Set prefix, start number, padding, suffix, position, size, and opacity. The preview chip shows the stamp.' },
  { icon: FileDown, title: '3. Stamp and Save', desc: 'Click "Add Bates Numbers". The numbered PDF downloads instantly with a size report.' },
];

const FAQ_ITEMS = [
  { q: 'Is the Bates numbering tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.' },
  { q: 'What is Bates numbering?', a: 'A sequential page-numbering system used in legal, medical, and business fields. Each page gets a unique number like ABC-000001, so any page in a production can be referenced unambiguously.' },
  { q: 'Does numbering continue across pages of any size?', a: 'Yes. Pages are stamped in order with the next number, no matter their size or orientation. Rotated pages are handled so the stamp stays upright and readable.' },
  { q: 'Can I stamp only some pages?', a: 'Bates numbering is sequential by design, so all pages are stamped in order. To number only specific pages with a fixed label, use the PDF Header & Footer or Add Text tools instead.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Stamping runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

/** Anchor (x, y) for a position id inside the view-space page box. */
function zoneAnchor(pos: string, tw: number, fs: number, viewW: number, viewH: number, margin: number) {
  const x = pos.endsWith('l') ? margin : pos.endsWith('r') ? viewW - tw - margin : (viewW - tw) / 2;
  const y = pos.startsWith('t') ? viewH - margin - fs : pos.startsWith('b') ? margin : (viewH - fs) / 2;
  return { x: Math.max(2, x), y: Math.max(2, y) };
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfBatesNumberingClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [startNum, setStartNum] = useState('1');
  const [digits, setDigits] = useState(4);
  const [position, setPosition] = useState<string>('br');
  const [fontSize, setFontSize] = useState(10);
  const [opacity, setOpacity] = useState(100);
  const [margin, setMargin] = useState(24);

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BatesResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (result) setSettingsOpen(false);
  }, [result]);

  const startNumValid = /^\d{1,7}$/.test(startNum.trim());
  const start = startNumValid ? parseInt(startNum.trim(), 10) : 1;

  const stampLabel = useCallback(
    (n: number) => `${prefix}${String(n).padStart(digits, '0')}${suffix}`,
    [prefix, digits, suffix],
  );
  const previewFirst = stampLabel(start);
  const previewLast = stampLabel(start + Math.max(pageCount, 1) - 1);

  // ─── Upload handling ───────────────────────────────────────────────────────
  const loadFile = useCallback(async (f: File) => {
    if (isProcessing) return;
    setError(null);
    const sizeErr = pdfSizeRejection(f.size, f.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Choose a file that ends with .pdf.');
      return;
    }
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setFile(f);
      setPageCount(doc.getPageCount());
      setResult(null);
    } catch {
      setError('This PDF could not be opened. It may be damaged or password-protected. Try a different copy.');
      setFile(null);
      setPageCount(0);
    }
  }, [isProcessing]);

  const [dragOver, setDragOver] = useState(false);
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void loadFile(f);
  }, [loadFile]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void loadFile(f);
    e.target.value = '';
  }, [loadFile]);

  // ─── Engine: stamp Bates numbers ───────────────────────────────────────────
  const handleStamp = useCallback(async () => {
    if (isProcessing || !file || !startNumValid) return;
    setError(null);
    setIsProcessing(true);
    setProgress(6);
    setResult(null);
    try {
      const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const total = pdfDoc.getPageCount();

      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      const pages = pdfDoc.getPages();
      let lastLabel = '';
      for (let i = 0; i < pages.length; i += 1) {
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;
        const label = stampLabel(start + i);
        lastLabel = label;
        let textWidth = fontSize * label.length * 0.6;
        try {
          textWidth = font.widthOfTextAtSize(label, fontSize);
        } catch {
          // keep fallback
        }
        const anchor = zoneAnchor(position, textWidth, fontSize, viewW, viewH, margin);
        const anchorP = viewToPage(anchor.x, anchor.y, rot, W, H);
        try {
          page.drawText(label, {
            x: anchorP.x,
            y: anchorP.y,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
            opacity: opacity / 100,
            ...(rot ? { rotate: degrees(rot) } : {}),
          });
        } catch {
          // Skip this page if drawText fails (rare; broken/empty page)
        }
        if (i % 5 === 0) {
          setProgress(6 + Math.round(((i + 1) / pages.length) * 88));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(96);

      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.pdf$/i, '')}-bates.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setResult({
        pages: total,
        first: previewFirst,
        last: lastLabel || previewLast,
        fileName: file.name,
        outSize: blob.size,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while stamping. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [file, isProcessing, startNumValid, start, position, fontSize, opacity, margin, previewFirst, previewLast, stampLabel, closeSettingsNow]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setFile(null);
    setPageCount(0);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Bates Numbering — Sequential Stamps for Legal PDFs"
            tagline="Stamp every page with a unique sequential number like ABC-000001-XYZ. Choose prefix, padding, suffix, position, size, and opacity. 100% browser-based — the PDF is never uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {result ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Bates numbers applied</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName} · {formatBytes(result.outSize)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">Pages stamped</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.pages)}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">First stamp</div>
                        <div className="text-sm font-bold text-foreground font-mono">{result.first}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">Last stamp</div>
                        <div className="text-sm font-bold text-foreground font-mono">{result.last}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Stamp another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-bates-numbering/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfbates-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfbates-ws button, .pdfbates-ws div, .pdfbates-ws canvas, .pdfbates-ws aside { border-radius: 0 !important; }
                    .pdfbates-ws { overflow: hidden !important; }
                    .pdfbates-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfbates-ws aside { overflow-y: auto !important; }
                    .pdfbates-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfbates-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfbates-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                    }
                  `}</style>
                  <PdfToolWorkspace
                    title="Add Bates Numbers"
                    icon={<Hash className="h-5 w-5" />}
                    infoText="Stamping runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Add Bates Numbers"
                    onAction={handleStamp}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file || !startNumValid}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : !startNumValid
                          ? 'Enter a start number (digits only).'
                          : `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} · first stamp ${previewFirst}`
                    }
                    leftPane={
                      file ? (
                        <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                          <div className="max-w-md mx-auto w-full space-y-3 py-4">
                            <div className="rounded border border-border/60 bg-card p-4">
                              <div className="flex items-center gap-3">
                                <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-primary/15 text-primary shrink-0">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-foreground truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[11px] text-muted-foreground">{formatBytes(file.size)}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Pages</div>
                                  <div className="text-sm font-bold text-foreground tabular-nums">{pageCount}</div>
                                </div>
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Sequence</div>
                                  <div className="text-sm font-bold text-foreground font-mono truncate">{previewFirst} … {previewLast}</div>
                                </div>
                              </div>
                            </div>
                            <div className="rounded border border-border/60 bg-card p-3">
                              <div className="text-[10px] text-muted-foreground mb-1">Stamp preview</div>
                              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-muted/70 border border-border/60 font-mono text-sm font-semibold text-foreground">
                                {previewFirst}
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Stamping happens inside this browser tab with pdf-lib.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full p-4">
                          <div className="w-full max-w-3xl">
                            <PdfUploadDropzone
                              fileInputRef={fileInputRef}
                              onDrop={onDrop}
                              onDragOver={onDragOver}
                              onDragLeave={onDragLeave}
                              onFileInput={onFileInput}
                              onPasteFile={(f) => void loadFile(f)}
                              dragOver={dragOver}
                              isProcessing={false}
                              error={error}
                              buttonLabel="Select PDF"
                              trustLineClassName="text-white/80"
                              subtitle="Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                            />
                          </div>
                        </div>
                      )
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* FORMAT */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="bates-prefix" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Prefix</label>
                            <Input id="bates-prefix" value={prefix} onChange={(e) => setPrefix(e.target.value.slice(0, 24))} placeholder="ABC-" className="h-10 text-sm" />
                          </div>
                          <div>
                            <label htmlFor="bates-suffix" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Suffix</label>
                            <Input id="bates-suffix" value={suffix} onChange={(e) => setSuffix(e.target.value.slice(0, 24))} placeholder="-XYZ" className="h-10 text-sm" />
                          </div>
                          <div>
                            <label htmlFor="bates-start" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Start number</label>
                            <Input id="bates-start" value={startNum} onChange={(e) => setStartNum(e.target.value.replace(/\D/g, '').slice(0, 7))} inputMode="numeric" className="h-10 text-sm" />
                            {!startNumValid && <p className="text-[11px] text-red-500 mt-1">Digits only.</p>}
                          </div>
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Digits</div>
                            <div className="flex flex-wrap gap-1.5">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setDigits(d)}
                                  aria-pressed={digits === d}
                                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors border ${
                                    digits === d
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : 'bg-background text-foreground border-border hover:border-primary/50'
                                  }`}
                                >
                                  {d}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* POSITION */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Position</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Where the stamp lands on every page.</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {POSITIONS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setPosition(p.id)}
                                aria-pressed={position === p.id}
                                className={`min-h-[36px] px-2 rounded text-[11px] font-semibold transition-colors border ${
                                  position === p.id
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-background text-foreground border-border hover:border-primary/50'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* STYLE */}
                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-foreground mb-1">
                              <span>Font size</span><span className="tabular-nums">{fontSize} pt</span>
                            </div>
                            <input type="range" min={6} max={24} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10))} className="w-full accent-[var(--primary)]" aria-label="Font size" />
                          </div>
                          <div>
                            <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-foreground mb-1">
                              <span>Opacity</span><span className="tabular-nums">{opacity}%</span>
                            </div>
                            <input type="range" min={10} max={100} value={opacity} onChange={(e) => setOpacity(parseInt(e.target.value, 10))} className="w-full accent-[var(--primary)]" aria-label="Opacity" />
                          </div>
                          <div>
                            <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-foreground mb-1">
                              <span>Margin</span><span className="tabular-nums">{margin} pt</span>
                            </div>
                            <input type="range" min={12} max={72} value={margin} onChange={(e) => setMargin(parseInt(e.target.value, 10))} className="w-full accent-[var(--primary)]" aria-label="Margin" />
                          </div>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Stamping pages in sequence…
                          </div>
                        )}
                      </div>
                    }
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Mobile-only settings drawer controls */}
        {!result && file && (
          <>
            <div
              className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={closeSettingsNow}
              className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
              style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
              aria-label="Close settings panel"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
            <button
              type="button"
              onClick={openSettingsNow}
              aria-expanded={settingsOpen}
              aria-label="Open settings panel"
              className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
            >
              <Settings2 className="h-4 w-4" />
              Settings
            </button>
          </>
        )}

        {!result && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This Bates Numbering Tool</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
                  {FEATURE_CARDS.map((f, i) => (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-muted/20">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Bates Stamping in Three Steps</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4 sm:p-5">
                        <s.icon className="h-6 w-6 text-primary mb-3" />
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs Bates Numbering?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USE_CASES.map((u, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4">
                        <u.icon className="h-5 w-5 text-primary mb-2" />
                        <h3 className="text-sm font-bold text-foreground mb-1">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Common Questions</h2>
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
        </section>

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Number Your Pages?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Prefix, padding, suffix, nine positions. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Hash className="h-4 w-4" /> Add Bates Numbers
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-header-footer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Header &amp; Footer</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Sign</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-bates-numbering/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
