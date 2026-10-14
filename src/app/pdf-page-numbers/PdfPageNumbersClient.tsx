'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
  Download,
  Zap,
  Shield,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Hash,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Smartphone,
  Briefcase,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("6 Positions", "100% Browser-Based", "No Sign-up Needed",
// "4 Formats") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Numbering', desc: 'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Six Positions', desc: 'Pick top-left, top-center, top-right, bottom-left, bottom-center, or bottom-right. A small margin keeps the number clear of the page edge.', color: 'from-amber-600 to-amber-500' },
  { icon: Type, title: 'Pick Size & Format', desc: 'Font size 8 to 24 points. Four formats: plain number, "Page 1", "1 of N", or "1/N". Number from page 1 or skip the cover.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Reports & Essays', desc: 'Add page numbers to a school essay or work report so a teacher or boss can cite page 3, page 7, page 12 with no guesswork.' },
  { icon: Briefcase, name: 'Contracts', desc: 'Number every page of a contract before you sign and send. Both sides can refer to the same page when something needs to be checked.' },
  { icon: Smartphone, name: 'Phone Scans', desc: 'Scans made on a phone often have no page numbers. Add them so a print-out is easy to follow and re-order if pages get mixed up.' },
  { icon: Layers, name: 'Long Books', desc: 'A 100-page book draft needs page numbers so beta readers can leave notes like "page 47, fix typo". Easy to add and re-add after edits.' },
  { icon: Globe, name: 'Web Print-outs', desc: 'A web page saved as a PDF has no page numbers. Add them before you print so the pages stay in order if dropped on the floor.' },
  { icon: Hash, name: 'Slide Decks', desc: 'A PDF slide deck for a class or talk needs page numbers so the audience can jump to a slide by number during the Q&A.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Position, Size, Format', desc: 'Choose where the number goes (top or bottom, left, center, or right). Pick font size 8 to 24. Pick a format like "1 of N". Set a start page if you want.' },
  { icon: FileDown, title: '3. Add Numbers and Download', desc: 'Click "Add Page Numbers". The tool draws the number on every page in seconds. Then click Download to save the numbered PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page numberer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page numberer work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws a small text string (the page number) at the position you pick. The font, size, and format are applied on every page. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What positions can I pick for page numbers?', a: 'You can pick from six positions: top-left, top-center, top-right, bottom-left, bottom-center, and bottom-right. Bottom-center is the most common choice. The tool adds a small margin from the page edge so the number does not get cut off in print.' },
  { q: 'What number formats can I use?', a: 'Pick from four formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the total page count), or "1/N". All formats use the page number that matches the page position in the document.' },
  { q: 'Can I pick the font size?', a: 'Yes. The font size slider runs from 8 to 24 points. The default is 12 points. A bigger size is good for big pages or posters. A smaller size is good for dense documents with little white space at the edges.' },
  { q: 'Can I skip the first page (cover or title)?', a: 'Yes. Set the start page to 2 (or any number) to begin numbering from that page. Page 1 (the cover) stays clean with no number. The numbers themselves can still start from 1, so the second physical page shows "1".' },
  { q: 'Will the page numbers reduce PDF quality?', a: 'No. Adding page numbers is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. Only a few new text objects (the numbers) are added on top. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Position = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
type NumFormat = 'plain' | 'page' | 'of-n' | 'slash-n';
// Font options as required by iLovePDF spec. Maps to pdf-lib StandardFonts.
type NumFont = 'Helvetica' | 'Times' | 'Courier';
// Margin presets: distance from page edge to the page number text.
// None = flush to edge (2 pt), Small = 8 pt, Medium = 28 pt, Large = 56 pt.
type NumMargin = 'none' | 'small' | 'medium' | 'large';

const POSITION_META: Record<Position, { label: string; icon: typeof AlignLeft; align: 'left' | 'center' | 'right'; vertical: 'top' | 'bottom' }> = {
  'top-left': { label: 'Top Left', icon: AlignLeft, align: 'left', vertical: 'top' },
  'top-center': { label: 'Top Center', icon: AlignCenter, align: 'center', vertical: 'top' },
  'top-right': { label: 'Top Right', icon: AlignRight, align: 'right', vertical: 'top' },
  'bottom-left': { label: 'Bottom Left', icon: AlignLeft, align: 'left', vertical: 'bottom' },
  'bottom-center': { label: 'Bottom Center', icon: AlignCenter, align: 'center', vertical: 'bottom' },
  'bottom-right': { label: 'Bottom Right', icon: AlignRight, align: 'right', vertical: 'bottom' },
};

const FORMAT_META: Record<NumFormat, { label: string; sample: string }> = {
  plain: { label: '1, 2, 3...', sample: '1' },
  page: { label: 'Page 1', sample: 'Page 1' },
  'of-n': { label: '1 of N', sample: '1 of 10' },
  'slash-n': { label: '1/N', sample: '1/10' },
};

const FONT_META: Record<NumFont, { label: string; css: string }> = {
  Helvetica: { label: 'Helvetica', css: 'Helvetica, Arial, sans-serif' },
  Times: { label: 'Times', css: 'Times, "Times New Roman", serif' },
  Courier: { label: 'Courier', css: 'Courier, "Courier New", monospace' },
};

// Page-edge margin (in points) for each NumMargin preset.
const MARGIN_PT: Record<NumMargin, number> = {
  none: 2,
  small: 8,
  medium: 28,
  large: 56,
};

const NUMBER_PADDING = 4; // points inside the position cell

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageNumbersClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number>(0);
  const [position, setPosition] = useState<Position>('bottom-center');
  const [fontSize, setFontSize] = useState<number>(12);
  const [font, setFont] = useState<NumFont>('Helvetica');
  const [margin, setMargin] = useState<NumMargin>('medium');
  const [format, setFormat] = useState<NumFormat>('plain');
  const [startPage, setStartPage] = useState<number>(1);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // ─── Add files (bulk support — append to array) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setPageCount(0);
    setProgress(0);
    setPreviewRotation(0);
    setRotations({});
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Read page count of the first file async (best-effort)
    const first = pdfs[0];
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await first.arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, []);

  // ─── Render first page of EACH uploaded PDF to its own canvas ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          const canvas = (i === 0 && files.length === 1)
            ? previewCanvasRef.current
            : document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await f.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const targetWidth = 120;
            const viewportBase = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewportBase.width;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
          } catch {
            // skip files that fail to render
          }
        }
      } catch {
        // pdfjs failed to load
      }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── File input + drag/drop + paste handlers (bulk — accept multiple) ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard (window-level listener)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Add page numbers (100% browser-based via pdf-lib) ───
  const handleAddNumbers = useCallback(async () => {
    if (!originalFile) return;
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const total = pdfDoc.getPageCount();
      setProgress(55);

      const stdFont =
        font === 'Times' ? StandardFonts.TimesRoman :
        font === 'Courier' ? StandardFonts.Courier :
        StandardFonts.Helvetica;
      const fontObj = await pdfDoc.embedFont(stdFont);
      const textColor = rgb(0.1, 0.1, 0.1);
      setProgress(65);

      const startPos = Math.max(1, Math.min(startPage, total));
      const numberForDisplay = (pageIdx0: number) => pageIdx0 - (startPos - 1) + 1;
      const totalDisplay = total - (startPos - 1);
      const edgeMargin = MARGIN_PT[margin];

      const pages = pdfDoc.getPages();
      for (let i = 0; i < pages.length; i += 1) {
        if (i < startPos - 1) continue;
        const page = pages[i];
        const { width, height } = page.getSize();
        const display = numberForDisplay(i);
        let text: string;
        switch (format) {
          case 'plain':
            text = String(display);
            break;
          case 'page':
            text = `Page ${display}`;
            break;
          case 'of-n':
            text = `${display} of ${totalDisplay}`;
            break;
          case 'slash-n':
            text = `${display}/${totalDisplay}`;
            break;
          default:
            text = String(display);
            break;
        }
        const textWidth = fontObj.widthOfTextAtSize(text, fontSize);
        const meta = POSITION_META[position];
        let x: number;
        if (meta.align === 'left') {
          x = edgeMargin + NUMBER_PADDING;
        } else if (meta.align === 'center') {
          x = (width - textWidth) / 2;
        } else {
          x = width - edgeMargin - NUMBER_PADDING - textWidth;
        }
        let y: number;
        if (meta.vertical === 'top') {
          y = height - edgeMargin - fontSize - NUMBER_PADDING;
        } else {
          y = edgeMargin + NUMBER_PADDING;
        }
        try {
          page.drawText(text, { x, y, size: fontSize, font: fontObj, color: textColor });
        } catch {
          // Skip this page if drawText fails (rare; possible on broken/empty pages)
        }
        if (i % 5 === 0) {
          setProgress(65 + Math.round(((i + 1) / pages.length) * 25));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(92);

      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      setProgress(98);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add page numbers to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, position, fontSize, font, margin, format, startPage]);

  // ─── Download numbered PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBytes || !originalFile) return;
    const outBuf = resultBytes.slice().buffer;
    const blob = new Blob([outBuf], { type: 'application/pdf' });
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'document';
    a.href = url;
    a.download = `${baseName}-numbered.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setFiles([]);
    setPageCount(0);
    setResultBytes(null);
    setResultSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const positionList = Object.keys(POSITION_META) as Position[];
  const formatList = Object.keys(FORMAT_META) as NumFormat[];

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Page Numbers"
            tagline="Add page numbers to any PDF in your browser. Pick where the number goes, the font size, and the format (1, Page 1, 1 of N, 1/N). 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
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
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your numbered PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">With Numbers</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-emerald-500/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-page-numbers/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                  `}</style>
                  {/* Persistent file input — always in DOM so "Add more PDFs" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Page Numbers"
                    icon={<Hash className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-indigo-100 dark:border-slate-700">
                              <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <canvas
                                  ref={previewCanvasRef}
                                  data-file-idx={0}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${previewRotation}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                {pageCount > 0 ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                    {pageCount}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${originalFile.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={originalFile.name}>{originalFile.name}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatBytes(originalSize)}
                                  {pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewRotation((r) => (r + 90) % 360)}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate preview"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more PDFs
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove ${f.name}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={f.name}>{f.name}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(f.size)}</p>
                                  </div>
                                </div>
                              ))}
                              {/* Add more card — box type, SAME SIZE/structure as PDF cards (thumbnail area + footer) */}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="group/card relative rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col"
                              >
                                <div className="relative flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                  <div className="flex flex-col items-center gap-1">
                                    <UploadCloud className="h-5 w-5" />
                                    <span className="text-[10px] font-semibold">Add more</span>
                                  </div>
                                </div>
                                <div className="px-2 py-1">
                                  <p className="text-[11px] font-medium text-transparent select-none">.</p>
                                  <p className="text-[10px] text-transparent select-none">.</p>
                                </div>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Position button rows — bordered section (compressor pattern) */}
                        {positionList.map((p) => {
                          const meta = POSITION_META[p];
                          const Icon = meta.icon;
                          const active = position === p;
                          const subtitle = meta.vertical === 'top' ? 'Top of the page' : 'Bottom of the page';
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setPosition(p)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1 flex items-center gap-2">
                                <Icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                                <div className="min-w-0">
                                  <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
                                </div>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Number format button rows — bordered section */}
                        {formatList.map((f) => {
                          const meta = FORMAT_META[f];
                          const active = format === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setFormat(f)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">Sample: {meta.sample}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Font button rows — bordered section */}
                        {(Object.keys(FONT_META) as NumFont[]).map((f) => {
                          const meta = FONT_META[f];
                          const active = font === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setFont(f)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug" style={{ fontFamily: meta.css }}>The quick brown fox</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Font size — raw input range slider (compressor pattern) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Font size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            id="pn-size"
                            type="range"
                            min={8}
                            max={24}
                            step={1}
                            value={fontSize}
                            onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Font size in points"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">8pt</span>
                            <span className="text-muted-foreground">24pt</span>
                          </div>
                        </div>

                        {/* Margin preset button rows — bordered section */}
                        {(Object.keys(MARGIN_PT) as NumMargin[]).map((m) => {
                          const active = margin === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setMargin(m)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide capitalize ${active ? 'text-primary' : 'text-foreground'}`}>{m}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">Distance from page edge: {MARGIN_PT[m]} pt</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Start page — number input (compressor pattern: bordered section) */}
                        <div className="py-4 px-3 -mx-1">
                          <label htmlFor="pn-start" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Start at page (skip cover or title)</label>
                          <input
                            id="pn-start"
                            type="number"
                            min={1}
                            max={Math.max(1, pageCount)}
                            value={startPage}
                            onChange={(e) => setStartPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            className="w-full sm:w-32 px-3 py-2 rounded-lg border border-border/60 bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary tabular-nums"
                            aria-label="Start page"
                          />
                          <p className="mt-1 text-[10px] text-muted-foreground/80 leading-snug">
                            Pages before this stay clean. The first number shown is "1".
                          </p>
                        </div>
                      </div>
                    }
                    actionLabel="Add Page Numbers"
                    onAction={handleAddNumbers}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionHint="Page numbers are drawn on every page using the position, font, size, format, and margin you pick."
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

        {!originalFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Page Numberer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Six positions, four formats, any font size. No signup, no watermark, no limits. 100% browser-based.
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
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Add Page Numbers in 3 Steps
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Number Pages for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From school essays to slide decks — number any PDF fast.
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
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding page numbers to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Page Numbers: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding page numbers to a PDF — positions, formats, fonts, sizes, and how to start numbering from any page.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Page Numbers Tool?</h3>
                <p>
                  A <strong>PDF Page Numbers tool</strong> stamps a small number on every page of
                  a PDF file. You pick the position (top or bottom, left, center, or right), the
                  format (plain number, Page 1, 1 of N, or 1/N), the font, the size, and the
                  starting page. The tool loops through every page and draws the right number on
                  top.
                </p>
                <p>
                  Think of it as a printed book page number, but added to a PDF after the fact.
                  Once you click Add Page Numbers, every page shows its number in the position
                  you picked, with the format you picked. Anyone who opens the PDF can see the
                  numbers and use them to navigate or reference the file.
                </p>
                <p>
                  This is different from a digital bookmark or thumbnail — the numbers are drawn
                  directly on the page, just like text. They show up in print, in any PDF reader,
                  and stay in the file forever. Use Page Numbers for reports, contracts, essays,
                  scans, and any document people will reference by page.
                </p>

                <h3>Why Use Our Free PDF Page Numbers Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Six positions.</strong> Pick top-left, top-center, top-right,
                    bottom-left, bottom-center, or bottom-right. Bottom-center is the most common
                    choice and matches the look of printed books.
                  </li>
                  <li>
                    <strong>Four formats.</strong> Pick plain number (1, 2, 3), Page 1, 1 of N
                    (where N is the total page count), or 1/N. Choose the format that matches the
                    way your readers will cite the file.
                  </li>
                  <li>
                    <strong>Three fonts, six sizes.</strong> Pick Helvetica for clean sans-serif,
                    Times for classic serif, or Courier for typewriter look. Pick a size from 8
                    to 24 points. Match the look of any document.
                  </li>
                  <li>
                    <strong>Start from any page.</strong> Skip the cover by starting on page 2,
                    or start the visible numbering at 1 on the third physical page. The tool
                    handles start page and number start independently so you stay in control.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library loops through every
                    page and draws the number on top. No upload, no signup, no server. Your file
                    stays on your device.
                  </li>
                </ul>

                <h3>How Adding Page Numbers Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw text on a page, and save the result. When
                  you click Add Page Numbers, the tool follows a simple loop.
                </p>
                <p>
                  For every page in the document, the tool computes the page number from the
                  starting number you picked and the current page index. It formats the string
                  (for example, "Page 3" or "3 of 10") using the format you chose. It then
                  computes the X and Y coordinates from the position you picked (top or bottom,
                  left, center, or right) and the page size. Finally, it calls
                  <code>page.drawText()</code> to drop the number on the page in the font and
                  size you picked.
                </p>
                <p>
                  After every page is processed, the tool saves the PDFDocument as a fresh file
                  and gives you a download link. The original text, images, and layout of your
                  PDF stay exactly as they were. Only a small text string is added to each page.
                </p>

                <h3>Step-by-Step: Using the PDF Page Numbers Tool</h3>
                <p>Follow these four steps to add page numbers to any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and shows
                    the page count. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Pick position and format.</strong> Choose where the number goes
                    (top or bottom, left, center, or right). Pick a format like plain number,
                    Page 1, 1 of N, or 1/N. Pick the font and a size from 8 to 24 points.
                  </li>
                  <li>
                    <strong>Set start options.</strong> Pick which physical page should start
                    showing a number (use 2 to skip a cover). Pick what number to show on the
                    first numbered page (use 1 to start fresh, or 4 to continue from a previous
                    section).
                  </li>
                  <li>
                    <strong>Click Add Page Numbers.</strong> The tool loops through every page
                    and draws the right number. The result is built as a fresh PDF. Click
                    Download to save the numbered PDF to your device.
                  </li>
                </ol>

                <h3>Real-World Examples of Numbering a PDF</h3>
                <p>Here are three real jobs where a Page Numbers tool saves time:</p>
                <ul>
                  <li>
                    <strong>Number a school essay.</strong> A student writes a 12-page essay in
                    Google Docs, exports to PDF, and notices the page numbers are missing. They
                    upload the PDF, pick bottom-center, plain number, size 12, start from page 1,
                    and click Add Page Numbers. Every page is now numbered for the teacher to
                    reference.
                  </li>
                  <li>
                    <strong>Number a contract with a cover.</strong> A lawyer has a 20-page
                    contract with a 1-page cover and wants the cover to stay clean. They upload
                    the PDF, pick bottom-right, "Page 1" format, size 10, start on physical page
                    2, start number at 1. The cover stays blank and pages 2 through 20 show
                    Page 1 through Page 19.
                  </li>
                  <li>
                    <strong>Number a slide deck for a Q&amp;A.</strong> A speaker exports 40
                    slides to PDF and wants the audience to be able to call out slide numbers
                    during the talk. They upload the deck, pick bottom-center, 1 of N format,
                    size 10, start from page 1. Every slide is numbered and the audience can
                    say slide 27 when they have a question.
                  </li>
                </ul>

                <h3>Who Uses a PDF Page Numbers Tool? Industries and Roles</h3>
                <p>Lots of people need to add page numbers to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Students and teachers.</strong> Students number essays and reports
                    so teachers can cite page 3 or page 7. Teachers number worksheets and slide
                    decks so students can follow along and reference the right page.
                  </li>
                  <li>
                    <strong>Legal — contracts and briefs.</strong> Lawyers number contracts and
                    court filings so both sides can reference page 4 of 12 during negotiations
                    or arguments. Page numbers are required on most court filings.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants number every
                    page of a proposal so the client can reference specific sections. Page
                    numbers turn a long PDF into a navigable document.
                  </li>
                  <li>
                    <strong>Accounting — statements and invoices.</strong> Accountants number
                    multi-page financial statements so reviewers can cite page 7 of the
                    balance sheet. Numbers make audit and review easier.
                  </li>
                  <li>
                    <strong>Authors and self-publishers.</strong> Authors add page numbers to
                    manuscript drafts so beta readers can leave feedback like fix typo on page
                    47. Numbers make collaboration on long documents possible.
                  </li>
                </ul>

                <h3>PDF Page Numbers Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about page numbering a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the number lands. Six options: top-left, top-center,
                    top-right, bottom-left, bottom-center, and bottom-right. Bottom-center is
                    the most common choice for printed books.</dd>
                  </div>
                  <div>
                    <dt><strong>Format</strong></dt>
                    <dd>How the page number looks as a string. Plain number shows just "3". Page
                    shows "Page 3". Of-N shows "3 of 10". Slash-N shows "3/10". Pick the format
                    your readers expect.</dd>
                  </div>
                  <div>
                    <dt><strong>Start Page</strong></dt>
                    <dd>The first physical page that should show a number. Set to 2 to skip a
                    cover page. Pages before the start page stay clean with no number on them.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>Start Number</strong></dt>
                    <dd>The number to show on the first numbered page. Usually 1, but if you are
                    continuing from a previous section you can start at 4 or 12 so the reader
                    sees a continuous sequence.</dd>
                  </div>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for text size. One point is 1/72 of an inch.
                    Page numbers are typically 10 to 12 points — small enough to be unobtrusive
                    but readable on print and screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Margin</strong></dt>
                    <dd>The distance from the page edge to the page number text. The tool adds
                    a small margin so the number does not get cut off in print. Default is
                    small; pick medium or large for more breathing room.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your page numbers will look clean and stay readable:</p>
                <ul>
                  <li>
                    <strong>Pick bottom-center for printed documents.</strong> That is where
                    readers expect page numbers. Top-center is fine for slide decks. Bottom-right
                    works for contracts where the page number should be easy to flip to.
                  </li>
                  <li>
                    <strong>Use 1 of N for reference documents.</strong> Contracts, briefs, and
                    reports benefit from the total page count next to each number. Readers can
                    see at a glance they are on page 4 of 20.
                  </li>
                  <li>
                    <strong>Match the font to the document.</strong> Helvetica for clean modern
                    look. Times for academic and legal. Courier for code listings or technical
                    documents. The number font should match the body font when possible.
                  </li>
                  <li>
                    <strong>Skip the cover with start page 2.</strong> Cover pages look cleaner
                    without a number. Set start page to 2 and start number to 1 so the cover is
                    blank and page 2 shows "1" (or "Page 1", or "1 of N").
                  </li>
                  <li>
                    <strong>Test on a 3-page PDF first.</strong> Run the tool on a short PDF,
                    open the result, and confirm the position, format, and font look right. Then
                    run it on the full document. Faster than redoing a 200-page PDF.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most page-numbering problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to skip the cover.</strong> If you leave start page at 1,
                    your cover shows "1" or "Page 1" right on the artwork. Always set start page
                    to 2 (or higher) when you have a cover, title, or contents page.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point number is
                    hard to read on a print-out and invisible on a phone screen. Stick to 10 or
                    12 points for most documents.
                  </li>
                  <li>
                    <strong>Picking a position that overlaps content.</strong> If your PDF has
                    page footers already, the bottom-center position may overlap. Check the
                    preview or open the downloaded PDF and make sure the number does not cover
                    existing text.
                  </li>
                  <li>
                    <strong>Re-numbering an already-numbered PDF.</strong> If your PDF already
                    has page numbers, running this tool adds a second set on top. Strip the old
                    numbers first (or use a different position so they do not overlap).
                  </li>
                </ul>

                <h3>PDF Page Numbers vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> stamps one big centered piece of text on
                  every page. You could type "Page 1" as a watermark, but the size and position
                  are preset for a big centered look. Page Numbers gives you small numbers in
                  the corner — the standard look readers expect.
                </p>
                <p>
                  A <strong>PDF Add Text tool</strong> lets you place any text at any X and Y on
                  one page or every page. You could manually add a number to every page with
                  Add Text, but you would have to compute and type each number yourself. Page
                  Numbers automates the loop — you set the format once, the tool fills in the
                  right number on every page.
                </p>
                <p>
                  Use <strong>Page Numbers</strong> when you want small numbered labels in the
                  corner of every page. Use Watermark when you want a big stamp across every
                  page. Use Add Text when you want to place a specific string at a specific spot
                  on one page. Most users keep all three tools around and pick the right one for
                  the job.
                </p>

                <h3>Ready to Number Your PDF?</h3>
                <p>
                  You now know what a PDF Page Numbers tool is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, pick a position, format, font, and size, set the start
                  page and start number, and click Add Page Numbers. In a few seconds you will
                  have a numbered PDF ready to share or print. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Page Numbers tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding page numbers to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Page Numbers: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding page numbers to a PDF — positions, formats, fonts, sizes, and how to start numbering from any page.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Page Numbers Tool?</h3>
                <p>
                  A <strong>PDF Page Numbers tool</strong> stamps a small number on every page of
                  a PDF file. You pick the position (top or bottom, left, center, or right), the
                  format (plain number, Page 1, 1 of N, or 1/N), the font, the size, and the
                  starting page. The tool loops through every page and draws the right number on
                  top.
                </p>
                <p>
                  Think of it as a printed book page number, but added to a PDF after the fact.
                  Once you click Add Page Numbers, every page shows its number in the position
                  you picked, with the format you picked. Anyone who opens the PDF can see the
                  numbers and use them to navigate or reference the file.
                </p>
                <p>
                  This is different from a digital bookmark or thumbnail — the numbers are drawn
                  directly on the page, just like text. They show up in print, in any PDF reader,
                  and stay in the file forever. Use Page Numbers for reports, contracts, essays,
                  scans, and any document people will reference by page.
                </p>

                <h3>Why Use Our Free PDF Page Numbers Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Six positions.</strong> Pick top-left, top-center, top-right,
                    bottom-left, bottom-center, or bottom-right. Bottom-center is the most common
                    choice and matches the look of printed books.
                  </li>
                  <li>
                    <strong>Four formats.</strong> Pick plain number (1, 2, 3), Page 1, 1 of N
                    (where N is the total page count), or 1/N. Choose the format that matches the
                    way your readers will cite the file.
                  </li>
                  <li>
                    <strong>Three fonts, six sizes.</strong> Pick Helvetica for clean sans-serif,
                    Times for classic serif, or Courier for typewriter look. Pick a size from 8
                    to 24 points. Match the look of any document.
                  </li>
                  <li>
                    <strong>Start from any page.</strong> Skip the cover by starting on page 2,
                    or start the visible numbering at 1 on the third physical page. The tool
                    handles start page and number start independently so you stay in control.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library loops through every
                    page and draws the number on top. No upload, no signup, no server. Your file
                    stays on your device.
                  </li>
                </ul>

                <h3>How Adding Page Numbers Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw text on a page, and save the result. When
                  you click Add Page Numbers, the tool follows a simple loop.
                </p>
                <p>
                  For every page in the document, the tool computes the page number from the
                  starting number you picked and the current page index. It formats the string
                  (for example, "Page 3" or "3 of 10") using the format you chose. It then
                  computes the X and Y coordinates from the position you picked (top or bottom,
                  left, center, or right) and the page size. Finally, it calls
                  <code>page.drawText()</code> to drop the number on the page in the font and
                  size you picked.
                </p>
                <p>
                  After every page is processed, the tool saves the PDFDocument as a fresh file
                  and gives you a download link. The original text, images, and layout of your
                  PDF stay exactly as they were. Only a small text string is added to each page.
                </p>

                <h3>Step-by-Step: Using the PDF Page Numbers Tool</h3>
                <p>Follow these four steps to add page numbers to any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and shows
                    the page count. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Pick position and format.</strong> Choose where the number goes
                    (top or bottom, left, center, or right). Pick a format like plain number,
                    Page 1, 1 of N, or 1/N. Pick the font and a size from 8 to 24 points.
                  </li>
                  <li>
                    <strong>Set start options.</strong> Pick which physical page should start
                    showing a number (use 2 to skip a cover). Pick what number to show on the
                    first numbered page (use 1 to start fresh, or 4 to continue from a previous
                    section).
                  </li>
                  <li>
                    <strong>Click Add Page Numbers.</strong> The tool loops through every page
                    and draws the right number. The result is built as a fresh PDF. Click
                    Download to save the numbered PDF to your device.
                  </li>
                </ol>

                <h3>Real-World Examples of Numbering a PDF</h3>
                <p>Here are three real jobs where a Page Numbers tool saves time:</p>
                <ul>
                  <li>
                    <strong>Number a school essay.</strong> A student writes a 12-page essay in
                    Google Docs, exports to PDF, and notices the page numbers are missing. They
                    upload the PDF, pick bottom-center, plain number, size 12, start from page 1,
                    and click Add Page Numbers. Every page is now numbered for the teacher to
                    reference.
                  </li>
                  <li>
                    <strong>Number a contract with a cover.</strong> A lawyer has a 20-page
                    contract with a 1-page cover and wants the cover to stay clean. They upload
                    the PDF, pick bottom-right, "Page 1" format, size 10, start on physical page
                    2, start number at 1. The cover stays blank and pages 2 through 20 show
                    Page 1 through Page 19.
                  </li>
                  <li>
                    <strong>Number a slide deck for a Q&amp;A.</strong> A speaker exports 40
                    slides to PDF and wants the audience to be able to call out slide numbers
                    during the talk. They upload the deck, pick bottom-center, 1 of N format,
                    size 10, start from page 1. Every slide is numbered and the audience can
                    say slide 27 when they have a question.
                  </li>
                </ul>

                <h3>Who Uses a PDF Page Numbers Tool? Industries and Roles</h3>
                <p>Lots of people need to add page numbers to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Students and teachers.</strong> Students number essays and reports
                    so teachers can cite page 3 or page 7. Teachers number worksheets and slide
                    decks so students can follow along and reference the right page.
                  </li>
                  <li>
                    <strong>Legal — contracts and briefs.</strong> Lawyers number contracts and
                    court filings so both sides can reference page 4 of 12 during negotiations
                    or arguments. Page numbers are required on most court filings.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants number every
                    page of a proposal so the client can reference specific sections. Page
                    numbers turn a long PDF into a navigable document.
                  </li>
                  <li>
                    <strong>Accounting — statements and invoices.</strong> Accountants number
                    multi-page financial statements so reviewers can cite page 7 of the
                    balance sheet. Numbers make audit and review easier.
                  </li>
                  <li>
                    <strong>Authors and self-publishers.</strong> Authors add page numbers to
                    manuscript drafts so beta readers can leave feedback like fix typo on page
                    47. Numbers make collaboration on long documents possible.
                  </li>
                </ul>

                <h3>PDF Page Numbers Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about page numbering a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the number lands. Six options: top-left, top-center,
                    top-right, bottom-left, bottom-center, and bottom-right. Bottom-center is
                    the most common choice for printed books.</dd>
                  </div>
                  <div>
                    <dt><strong>Format</strong></dt>
                    <dd>How the page number looks as a string. Plain number shows just "3". Page
                    shows "Page 3". Of-N shows "3 of 10". Slash-N shows "3/10". Pick the format
                    your readers expect.</dd>
                  </div>
                  <div>
                    <dt><strong>Start Page</strong></dt>
                    <dd>The first physical page that should show a number. Set to 2 to skip a
                    cover page. Pages before the start page stay clean with no number on them.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>Start Number</strong></dt>
                    <dd>The number to show on the first numbered page. Usually 1, but if you are
                    continuing from a previous section you can start at 4 or 12 so the reader
                    sees a continuous sequence.</dd>
                  </div>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for text size. One point is 1/72 of an inch.
                    Page numbers are typically 10 to 12 points — small enough to be unobtrusive
                    but readable on print and screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Margin</strong></dt>
                    <dd>The distance from the page edge to the page number text. The tool adds
                    a small margin so the number does not get cut off in print. Default is
                    small; pick medium or large for more breathing room.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your page numbers will look clean and stay readable:</p>
                <ul>
                  <li>
                    <strong>Pick bottom-center for printed documents.</strong> That is where
                    readers expect page numbers. Top-center is fine for slide decks. Bottom-right
                    works for contracts where the page number should be easy to flip to.
                  </li>
                  <li>
                    <strong>Use 1 of N for reference documents.</strong> Contracts, briefs, and
                    reports benefit from the total page count next to each number. Readers can
                    see at a glance they are on page 4 of 20.
                  </li>
                  <li>
                    <strong>Match the font to the document.</strong> Helvetica for clean modern
                    look. Times for academic and legal. Courier for code listings or technical
                    documents. The number font should match the body font when possible.
                  </li>
                  <li>
                    <strong>Skip the cover with start page 2.</strong> Cover pages look cleaner
                    without a number. Set start page to 2 and start number to 1 so the cover is
                    blank and page 2 shows "1" (or "Page 1", or "1 of N").
                  </li>
                  <li>
                    <strong>Test on a 3-page PDF first.</strong> Run the tool on a short PDF,
                    open the result, and confirm the position, format, and font look right. Then
                    run it on the full document. Faster than redoing a 200-page PDF.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most page-numbering problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to skip the cover.</strong> If you leave start page at 1,
                    your cover shows "1" or "Page 1" right on the artwork. Always set start page
                    to 2 (or higher) when you have a cover, title, or contents page.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point number is
                    hard to read on a print-out and invisible on a phone screen. Stick to 10 or
                    12 points for most documents.
                  </li>
                  <li>
                    <strong>Picking a position that overlaps content.</strong> If your PDF has
                    page footers already, the bottom-center position may overlap. Check the
                    preview or open the downloaded PDF and make sure the number does not cover
                    existing text.
                  </li>
                  <li>
                    <strong>Re-numbering an already-numbered PDF.</strong> If your PDF already
                    has page numbers, running this tool adds a second set on top. Strip the old
                    numbers first (or use a different position so they do not overlap).
                  </li>
                </ul>

                <h3>PDF Page Numbers vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> stamps one big centered piece of text on
                  every page. You could type "Page 1" as a watermark, but the size and position
                  are preset for a big centered look. Page Numbers gives you small numbers in
                  the corner — the standard look readers expect.
                </p>
                <p>
                  A <strong>PDF Add Text tool</strong> lets you place any text at any X and Y on
                  one page or every page. You could manually add a number to every page with
                  Add Text, but you would have to compute and type each number yourself. Page
                  Numbers automates the loop — you set the format once, the tool fills in the
                  right number on every page.
                </p>
                <p>
                  Use <strong>Page Numbers</strong> when you want small numbered labels in the
                  corner of every page. Use Watermark when you want a big stamp across every
                  page. Use Add Text when you want to place a specific string at a specific spot
                  on one page. Most users keep all three tools around and pick the right one for
                  the job.
                </p>

                <h3>Ready to Number Your PDF?</h3>
                <p>
                  You now know what a PDF Page Numbers tool is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, pick a position, format, font, and size, set the start
                  page and start number, and click Add Page Numbers. In a few seconds you will
                  have a numbered PDF ready to share or print. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Page Numbers tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-page-numbers/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Add Page Numbers?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Six positions, four formats, any font size. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Hash className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
