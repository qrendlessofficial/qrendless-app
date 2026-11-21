'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
  Download,
  Zap,
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  BookOpen,
  CheckCircle2,
  RotateCw,
  Printer,
  Grid3x3,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Print-Ready Booklets', desc: 'Click "Create Booklet" and the tool re-orders every page into the classic saddle-stitch sequence — last page next to the first — and lays them two-up on landscape sheets.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: BookOpen, title: 'Saddle-Stitch Order', desc: 'Fold the printed stack in half and the pages read 1, 2, 3… in order — exactly like a magazine. Blank pages are added automatically so every sheet has a front and back.', color: 'from-amber-600 to-amber-500' },
  { icon: Grid3x3, title: 'N-Up Too', desc: 'Not folding? Switch to N-up mode to place 2 or 4 pages per sheet in reading order — the easiest way to save paper on big printouts.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: BookOpen, name: 'Zines & Newsletters', desc: 'Turn an 8-page PDF into a foldable zine: print, fold, staple — pages land in the right place automatically.' },
  { icon: Printer, name: 'Event Programs', desc: 'Print ceremony or wedding programs as booklets so guests flip through them naturally.' },
  { icon: Layers, name: 'Training Manuals', desc: 'Workshop handouts read like real booklets instead of a stapled corner of loose pages.' },
  { icon: FileDown, name: 'Paper-Saving Handouts', desc: '4-up mode puts four slides on one sheet — a 40-page deck becomes 10 sheets.' },
  { icon: MousePointerClick, name: 'Comic & Photo Books', desc: 'Lay out a small photo book or comic digest with proper spread order before sending it to a print shop.' },
  { icon: Globe, name: 'Church & Community Bulletins', desc: 'Weekly bulletins fold into a tidy half-letter booklet with zero manual page sorting.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Booklet or N-Up', desc: 'Booklet mode arranges pages for folding. N-up mode places 2 or 4 pages per sheet in reading order. Pick the sheet size and margin.' },
  { icon: FileDown, title: '3. Build and Download', desc: 'Click the action button. The imposed PDF is built page by page in your browser, then Download saves it ready for printing.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF booklet maker free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Make one booklet or a hundred — same free price forever.' },
  { q: 'How does booklet mode arrange the pages?', a: 'It uses the classic saddle-stitch order: for a 12-page PDF (padded to 12) the sheets carry [12 | 1], [2 | 11], [10 | 3], [4 | 9], [8 | 5], [6 | 7]. Print double-sided (flip on short edge), fold in the middle, and the pages read 1, 2, 3… in order.' },
  { q: 'Why did the page count grow?', a: 'Booklets need a page count divisible by 4 so every sheet has a front and a back. The tool adds blank pages at the end automatically — that is normal and matches what print shops do.' },
  { q: 'How do I print the booklet correctly?', a: 'In your printer dialog choose double-sided printing with "Flip on short edge", then fold the stack in half. The landscape sheets come out of this tool already paired, so no extra settings are needed in the tool itself.' },
  { q: 'What does N-up mode do?', a: 'N-up places several pages on one sheet in plain reading order — 2 side by side, or 4 in a 2×2 grid. It does not reorder anything; it just shrinks pages to fit. Great for saving paper on draft printouts.' },
  { q: 'Does the imposed PDF keep my text and images sharp?', a: 'Yes. The tool embeds the original pages as vector content and scales them to fit each sheet — no screenshots, no re-render. Text stays crisp at any print size.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All imposition happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Saddle-stitch sequence: pairs of page positions per sheet face.
// Padded to a multiple of 4 with blanks; positions beyond the real page
// count render as blank cells.
function bookletSequence(numPages: number): number[] {
  const padded = Math.ceil(numPages / 4) * 4;
  const seq: number[] = [];
  let lo = 0;
  let hi = padded - 1;
  while (lo < hi) {
    seq.push(hi, lo);
    hi -= 1;
    lo += 1;
  }
  return seq; // pairs: [padded-1, 0], [1, padded-2], ...
}

// Per-sheet booklet layout (PDFCraft sheets.rs Layout::Booklet): sheet k of
// n4/4 carries front (n4-1-2k | 2k) and back (2k+1 | n4-2-2k), pages padded to
// a multiple of 4 with blanks. Indices >= pageCount render as blank cells.
function bookletSheets(numPages: number): Array<{ front: [number, number]; back: [number, number] }> {
  const padded = Math.ceil(numPages / 4) * 4;
  const at = (i: number): number => (i >= 0 && i < padded ? i : -1);
  const out: Array<{ front: [number, number]; back: [number, number] }> = [];
  for (let k = 0; k < padded / 4; k += 1) {
    out.push({
      front: [at(padded - 1 - 2 * k), at(2 * k)],
      back: [at(2 * k + 1), at(padded - 2 - 2 * k)],
    });
  }
  return out;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfBookletClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [outStats, setOutStats] = useState<{ sheets: number; pages: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings
  const [mode, setMode] = useState<'booklet' | 'nup'>('booklet');
  const [nup, setNup] = useState<'2' | '4'>('2');
  const [sheet, setSheet] = useState<'auto' | 'a4' | 'letter'>('auto');
  const [marginPt, setMarginPt] = useState(18);
  // Booklet options (PDFCraft parity: BookletSubset both/front/back, Binding left/right,
  // creep in points shifting each inner sheet toward the fold, max 10 pt)
  const [bookletSubset, setBookletSubset] = useState<'both' | 'front' | 'back'>('both');
  const [binding, setBinding] = useState<'left' | 'right'>('left');
  const [creep, setCreep] = useState(0);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  const originalFile = files[0] ?? null;
  const cols = mode === 'booklet' ? 2 : parseInt(nup, 10) === 4 ? 2 : 2;
  const rows = mode === 'booklet' ? 1 : parseInt(nup, 10) === 4 ? 2 : 1;
  const perSheet = mode === 'booklet' ? 2 : parseInt(nup, 10);
  const padded = pageCount > 0 ? Math.ceil(pageCount / 4) * 4 : 0;
  // Booklet sides: both = 2 faces per signature sheet, front or back = 1.
  const bookletFaces = mode === 'booklet' ? (bookletSubset === 'both' ? 2 : 1) : 0;
  const estSheets = pageCount > 0 ? Math.ceil((mode === 'booklet' ? (padded / 2) * (bookletFaces / 2) : pageCount) / perSheet) : 0;

  // Sheet 1 arrangement mock (for booklet)
  const sheet1Mock = (() => {
    if (pageCount <= 0) return null;
    if (mode === 'booklet') {
      const seq = bookletSequence(pageCount);
      const label = (n: number) => (n < pageCount ? String(n + 1) : 'blank');
      return { left: label(seq[0]), right: label(seq[1]) };
    }
    return {
      left: '1',
      right: nup === '4' ? '2' : '2',
    };
  })();

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setOutStats(null);
    setProgress(0);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, [resetResult]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Engine: impose ────────────────────────────────────────────────────────
  const handleImpose = useCallback(async () => {
    if (!originalFile || pageCount <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(15);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');

      // Measure source pages (use the largest as the cell reference)
      const srcPages = src.getPages();
      let maxW = 0;
      let maxH = 0;
      for (const p of srcPages) {
        const { width, height } = p.getSize();
        if (width > maxW) maxW = width;
        if (height > maxH) maxH = height;
      }

      // Build the placement sequence: for each output sheet, list of source page indices (0-based) or -1 for blank
      const cells: number[][] = [];
      if (mode === 'booklet') {
        // PDFCraft Layout::Booklet: sheet k carries front (n4-1-2k | 2k) and back
        // (2k+1 | n4-2-2k); subset front/back keeps one face, binding right swaps sides.
        for (const sh of bookletSheets(pageCount)) {
          const sides: Array<[number, number]> = [];
          if (bookletSubset !== 'back') sides.push(sh.front);
          if (bookletSubset !== 'front') sides.push(sh.back);
          for (const side of sides) {
            let l = side[0];
            let r = side[1];
            if (binding === 'right') {
              const t = l;
              l = r;
              r = t;
            }
            cells.push([l, r]);
          }
        }
      } else {
        const n = parseInt(nup, 10);
        for (let i = 0; i < pageCount; i += n) {
          const cellRow: number[] = [];
          for (let k = 0; k < n; k += 1) {
            cellRow.push(i + k < pageCount ? i + k : -1);
          }
          cells.push(cellRow);
        }
      }

      // Sheet dimensions
      const gap = marginPt;
      let sheetW: number;
      let sheetH: number;
      if (sheet === 'auto') {
        sheetW = cols * maxW + (cols + 1) * gap;
        sheetH = rows * maxH + (rows + 1) * gap;
      } else {
        // Landscape fixed sheets
        sheetW = sheet === 'a4' ? 842 : 792;
        sheetH = sheet === 'a4' ? 595 : 612;
      }

      const out = await PDFDocument.create();
      // Embed every needed source page once
      const needed: number[] = [];
      for (const row of cells) for (const idx of row) if (idx >= 0 && idx < pageCount) needed.push(idx);
      const embedded = await out.embedPdf(srcBytes, needed);
      const embedByIndex = new Map<number, (typeof embedded)[number]>();
      needed.forEach((srcIdx, k) => embedByIndex.set(srcIdx, embedded[k]));

      // PDFCraft creep support: inner sheets shift toward the fold and are clipped
      // there, so the margins match after folding. Needs raw content operators.
      const useCreep = mode === 'booklet' && creep > 0;
      const { PDFOperator } = await import('pdf-lib');

      for (let s = 0; s < cells.length; s += 1) {
        const page = out.addPage([sheetW, sheetH]);
        const row = cells[s];
        const innerW = sheetW - (cols + 1) * gap;
        const innerH = sheetH - (rows + 1) * gap;
        const cellW = innerW / cols;
        const cellH = innerH / rows;
        // Signature sheet index for creep: faces of one signature share it.
        const signatureK = mode === 'booklet' ? Math.floor(s / Math.max(1, bookletFaces)) : 0;
        const foldX = gap + cellW + gap / 2;
        for (let c = 0; c < row.length; c += 1) {
          const srcIdx = row[c];
          if (srcIdx < 0 || srcIdx >= pageCount) continue;
          const ep = embedByIndex.get(srcIdx);
          if (!ep) continue;
          // Fit preserving aspect
          const scale = Math.min(cellW / ep.width, cellH / ep.height);
          const dw = ep.width * scale;
          const dh = ep.height * scale;
          const col = c % cols;
          const r = Math.floor(c / cols);
          const x = gap + col * (cellW + gap) + (cellW - dw) / 2;
          const y = sheetH - gap - r * (cellH + gap) - cellH + (cellH - dh) / 2;
          if (useCreep && mode === 'booklet' && cols === 2) {
            // PDFCraft sheets.rs creep_toward_fold: shift toward the fold by
            // creep * k, left cell rightward and right cell leftward, clipped at the fold.
            const toward = col === 0 ? 1 : -1;
            const shift = toward * creep * signatureK;
            const cellX0 = gap + col * (cellW + gap);
            const cellX1 = cellX0 + cellW;
            const clipX0 = col === 0 ? cellX0 : Math.min(cellX1, foldX);
            const clipX1 = col === 0 ? Math.max(cellX0, foldX) : cellX1;
            const clipY0 = sheetH - gap - cellH;
            const key = page.node.newXObject('BookletPage', ep.ref);
            const sx = dw / ep.width;
            const sy = dh / ep.height;
            const tx = x + shift;
            const ty = y;
            page.pushOperators(
              PDFOperator.of('q'),
              PDFOperator.of('re', [String(clipX0), String(clipY0), String(Math.max(0, clipX1 - clipX0)), String(cellH)]),
              PDFOperator.of('W'),
              PDFOperator.of('n'),
              PDFOperator.of('cm', [String(sx), '0', '0', String(sy), String(tx), String(ty)]),
              PDFOperator.of('Do', [String(key)]),
              PDFOperator.of('Q')
            );
          } else {
            page.drawPage(ep, { x, y, width: dw, height: dh });
          }
        }
        setProgress(20 + Math.round(((s + 1) / cells.length) * 75));
      }

      const outBytes = await out.save({ useObjectStreams: false });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + (mode === 'booklet' ? '-booklet.pdf' : `-${nup}up.pdf`));
      setResultSize(outBytes.length);
      setOutStats({ sheets: cells.length, pages: cells.length });
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while building the booklet. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, pageCount, mode, nup, sheet, marginPt, bookletSubset, binding, creep, bookletFaces, cols, rows]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'booklet.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || pageCount <= 0;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Booklet Maker"
            tagline="Turn any PDF into a fold-ready booklet with the classic saddle-stitch page order — or save paper with 2-up and 4-up sheets. Print double-sided, fold in half, done. 100% browser-based — your PDF never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="max-w-3xl mx-auto">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your {mode === 'booklet' ? 'booklet' : `${nup}-up`} PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{resultName} · {formatBytes(resultSize)} · {outStats?.sheets ?? 0} sheets</div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    {mode === 'booklet' && (
                      <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                        Print double-sided with &quot;Flip on short edge&quot;, then fold the stack in half — pages read 1, 2, 3… in order.
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-booklet/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title={mode === 'booklet' ? 'Create Booklet' : `Create ${nup}-Up Sheets`}
                    icon={<BookOpen className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel={mode === 'booklet' ? 'Create Booklet' : `Create ${nup}-Up PDF`}
                    onAction={handleImpose}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={pageCount > 0 ? `${pageCount} pages → ${estSheets} landscape sheet${estSheets === 1 ? '' : 's'}${mode === 'booklet' && padded !== pageCount ? ` (${padded - pageCount} blank page${padded - pageCount === 1 ? '' : 's'} added for folding)` : ''}` : undefined}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="max-w-md mx-auto w-full space-y-3 py-4">
                          {/* Sheet-1 arrangement mock */}
                          <div className="rounded border border-border/60 bg-card p-4">
                            <div className="text-xs font-bold text-foreground mb-3 flex items-center gap-1.5">
                              <Printer className="h-4 w-4 text-primary" /> Sheet 1 layout{mode === 'booklet' ? ' (front face)' : ''}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {[sheet1Mock?.left ?? '1', mode === 'booklet' ? (sheet1Mock?.right ?? '') : nup === '4' ? '2' : '2'].map((cell, i) => (
                                <div key={i} className="relative aspect-[3/4] rounded border-2 border-dashed border-border bg-muted/30 flex items-center justify-center">
                                  <span className="text-2xl font-black text-primary tabular-nums">{cell}</span>
                                  <span className="absolute bottom-1 right-1.5 text-[9px] text-muted-foreground">page</span>
                                </div>
                              ))}
                            </div>
                            {mode === 'booklet' && (
                              <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                                Saddle-stitch order: the last page prints beside page 1. Fold the sheet in half and the pages read in order.
                              </p>
                            )}
                            {mode === 'nup' && (
                              <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                                {nup === '4' ? '2×2 grid' : 'Side by side'} in plain reading order — pages are only shrunk, never re-ordered.
                              </p>
                            )}
                          </div>
                          <div className="rounded border border-border/60 bg-card p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <BookOpen className="h-5 w-5 text-primary" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">{formatBytes(originalFile.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}</div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div className="text-center p-2 rounded bg-muted/40 border border-border/40">
                                <div className="text-[10px] text-muted-foreground">Output sheets</div>
                                <div className="text-sm font-bold tabular-nums text-foreground">{estSheets}</div>
                              </div>
                              <div className="text-center p-2 rounded bg-primary/5 border border-primary/20">
                                <div className="text-[10px] text-muted-foreground">Layout</div>
                                <div className="text-sm font-bold text-primary">{mode === 'booklet' ? 'Booklet 2-up' : `${nup}-up`}</div>
                              </div>
                            </div>
                          </div>
                          <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                            Every output sheet is a landscape page holding {perSheet} of your pages at full vector quality.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setMode('booklet')}
                            aria-pressed={mode === 'booklet'}
                            className={'rounded border p-3 text-left transition-colors ' + (mode === 'booklet' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40')}
                          >
                            <BookOpen className={'h-5 w-5 mb-1.5 ' + (mode === 'booklet' ? 'text-primary' : 'text-muted-foreground')} />
                            <div className="text-xs font-bold text-foreground">Booklet</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">Saddle-stitch fold order</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMode('nup')}
                            aria-pressed={mode === 'nup'}
                            className={'rounded border p-3 text-left transition-colors ' + (mode === 'nup' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40')}
                          >
                            <Grid3x3 className={'h-5 w-5 mb-1.5 ' + (mode === 'nup' ? 'text-primary' : 'text-muted-foreground')} />
                            <div className="text-xs font-bold text-foreground">N-Up</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">2 or 4 pages per sheet</div>
                          </button>
                        </div>

                        {mode === 'nup' && (
                          <div>
                            <div className="text-xs font-bold text-foreground mb-1">Pages per sheet</div>
                            <PdfPillSelect<'2' | '4'>
                              value={nup}
                              onChange={(v) => setNup(v)}
                              options={[
                                { value: '2', label: '2 per sheet (side by side)' },
                                { value: '4', label: '4 per sheet (2×2 grid)' },
                              ]}
                            />
                          </div>
                        )}

                        {mode === 'booklet' && (
                          <>
                            <div>
                              <div className="text-xs font-bold text-foreground mb-1">Booklet sides</div>
                              <PdfPillSelect<'both' | 'front' | 'back'>
                                value={bookletSubset}
                                onChange={(v) => setBookletSubset(v)}
                                options={[
                                  { value: 'both', label: 'Both sides (print double-sided)' },
                                  { value: 'front', label: 'Front sides only' },
                                  { value: 'back', label: 'Back sides only' },
                                ]}
                              />
                              <p className="text-[11px] text-muted-foreground mt-1">Front or back only prints one pass for manual double-sided printing.</p>
                            </div>
                            <div>
                              <div className="text-xs font-bold text-foreground mb-1">Binding</div>
                              <PdfPillSelect<'left' | 'right'>
                                value={binding}
                                onChange={(v) => setBinding(v)}
                                options={[
                                  { value: 'left', label: 'Left (Western books)' },
                                  { value: 'right', label: 'Right (RTL books)' },
                                ]}
                              />
                              <p className="text-[11px] text-muted-foreground mt-1">Right binding mirrors the spread so the fold sits on the right.</p>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bk-creep">Creep — {creep} pt per sheet</label>
                              <input id="bk-creep" type="range" min={0} max={10} step={0.5} value={creep} onChange={(e) => setCreep(parseFloat(e.target.value) || 0)} className="w-full accent-[var(--primary)]" />
                              <p className="text-[11px] text-muted-foreground mt-1">Pushes inner sheets toward the fold so margins match after folding. 0 is fine for thin booklets.</p>
                            </div>
                          </>
                        )}

                        <div>
                          <div className="text-xs font-bold text-foreground mb-1">Sheet size (landscape)</div>
                          <PdfPillSelect<'auto' | 'a4' | 'letter'>
                            value={sheet}
                            onChange={(v) => setSheet(v)}
                            options={[
                              { value: 'auto', label: 'Auto (fit pages)' },
                              { value: 'a4', label: 'A4 landscape' },
                              { value: 'letter', label: 'Letter landscape' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Auto sizes each sheet to your pages; A4/Letter match standard printers.</p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bk-margin">Margin between pages — {marginPt} pt</label>
                          <input id="bk-margin" type="range" min={0} max={48} step={2} value={marginPt} onChange={(e) => setMarginPt(parseInt(e.target.value, 10))} className="w-full accent-[hsl(var(--primary))]" />
                        </div>

                        {mode === 'booklet' && pageCount > 0 && padded !== pageCount && (
                          <p className="text-[11px] text-muted-foreground rounded border border-border/50 bg-muted/30 p-2">
                            {padded - pageCount} blank page{padded - pageCount === 1 ? ' is' : 's are'} added so the count divides by 4 — every sheet gets a front and back.
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={openSettingsNow}
                          className="lg:hidden fixed bottom-20 right-4 z-[180] inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold shadow-lg"
                        >
                          <Settings2 className="h-4 w-4" /> Settings
                        </button>
                      </div>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a Fold-Ready PDF</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Makes Booklets from PDFs?</h2>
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

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Fold That PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Saddle-stitch order, N-up saving, vector quality. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <BookOpen className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-organizer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Organizer</a>{' · '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-print/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Print Prep</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-booklet/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
