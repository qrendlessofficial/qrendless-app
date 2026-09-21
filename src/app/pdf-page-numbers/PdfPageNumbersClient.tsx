'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  FileText,
  UploadCloud,
  Download,
  Loader2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Hash,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Smartphone,
  Briefcase,
  X,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Hash, label: '6 Positions', detail: 'Top/bottom · left/center/right' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: '4 Formats', detail: '1 · Page 1 · 1 of N · 1/N' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Numbering', desc: 'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Six Positions', desc: 'Pick top-left, top-center, top-right, bottom-left, bottom-center, or bottom-right. A small margin keeps the number clear of the page edge.', color: 'from-amber-600 to-amber-500' },
  { icon: Type, title: 'Pick Size & Format', desc: 'Font size 8 to 24 points. Four formats: plain number, "Page 1", "1 of N", or "1/N". Number from page 1 or skip the cover.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Reports & Essays', desc: 'Add page numbers to a school essay or work report so a teacher or boss can cite page 3, page 7, page 12 with no guesswork.' },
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
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  // ─── Load file: validate, set state ───
  const loadFile = useCallback((file: File) => {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setPageCount(0);
    setProgress(0);
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setOriginalFile(file);
    setOriginalSize(file.size);
    // Read page count async (best-effort) so we can show it in the UI
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await file.arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  }, [loadFile]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }, [loadFile]);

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
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            loadFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadFile]);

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

      // Load the source PDF (ignoreEncryption so it does not fail on locked-but-not-encrypted docs)
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const total = pdfDoc.getPageCount();
      setProgress(55);

      // Embed the chosen standard PDF font (one of the 14 PDF base fonts)
      const stdFont =
        font === 'Times' ? StandardFonts.TimesRoman :
        font === 'Courier' ? StandardFonts.Courier :
        StandardFonts.Helvetica;
      const fontObj = await pdfDoc.embedFont(stdFont);
      const textColor = rgb(0.1, 0.1, 0.1); // near-black
      setProgress(65);

      const startPos = Math.max(1, Math.min(startPage, total));
      const numberForDisplay = (pageIdx0: number) => pageIdx0 - (startPos - 1) + 1;
      const totalDisplay = total - (startPos - 1);
      const edgeMargin = MARGIN_PT[margin];

      // Loop pages and draw the page number text
      const pages = pdfDoc.getPages();
      for (let i = 0; i < pages.length; i += 1) {
        if (i < startPos - 1) continue; // skip pages before start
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
        // Compute x,y at baseline (pdf-lib uses bottom-left origin)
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
        // Update progress in chunks
        if (i % 5 === 0) {
          setProgress(65 + Math.round(((i + 1) / pages.length) * 25));
          // Yield to the event loop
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
    setOriginalFile(null);
    setOriginalSize(0);
    setPageCount(0);
    setResultBytes(null);
    setResultSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
  }, []);

  const positionList = Object.keys(POSITION_META) as Position[];
  const formatList = Object.keys(FORMAT_META) as NumFormat[];

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 sm:mb-4">
                <Hash className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                PDF Page Numbers
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Add page numbers to any PDF in your browser. Pick where the number goes, the font size, and the format (1, Page 1, 1 of N, 1/N). 100% browser-based — your PDF never leaves your device.
              </p>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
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
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4">
            <div className="max-w-2xl mx-auto">
              {!originalFile ? (
                /* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/60 bg-card'}`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  aria-label="Upload a PDF: click, drag and drop, or paste from clipboard"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                    {isProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">
                    {dragOver ? 'Drop your PDF here' : 'Drop PDF files here'}
                  </h3>
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="rounded-full px-6 py-2.5 h-auto"
                  >
                    <UploadCloud className="h-4 w-4" /> Select PDF file
                  </Button>
                  <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
                    100% browser-based · No upload to server
                  </p>
                  {error && (
                    <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                      {error}
                    </div>
                  )}
                </div>
              ) : (
                /* ── FULL TOOL UI ── */
                <div className="space-y-4 sm:space-y-5">
                  {/* 1. PDF info row with X remove */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                          <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                            <span className="tabular-nums">{formatBytes(originalSize)}</span>
                            {pageCount > 0 ? <><span className="text-border/60">·</span><span>{pageCount} page{pageCount === 1 ? '' : 's'}</span></> : null}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleReset}
                          aria-label="Remove file"
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-5 w-5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2. Position selector */}
                  {!hasResult && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5">
                        <Label className="text-[10px] sm:text-xs font-semibold">Position</Label>
                        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                          {positionList.map((p) => {
                            const meta = POSITION_META[p];
                            const Icon = meta.icon;
                            const active = position === p;
                            return (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setPosition(p)}
                                className={`text-left p-2.5 sm:p-3 rounded-lg border transition-all no-underline ${active ? 'border-primary bg-primary/5' : 'border-border/60 bg-muted/30 hover:bg-muted/60'}`}
                                aria-pressed={active}
                              >
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                                  <span className={`text-xs sm:text-sm font-bold ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</span>
                                  {active && <Check className="h-3.5 w-3.5 text-primary ml-auto" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 3. Format + size + font + margin + start page */}
                  {!hasResult && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5 space-y-3 sm:space-y-4">
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Number format</Label>
                          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                            {formatList.map((f) => {
                              const meta = FORMAT_META[f];
                              const active = format === f;
                              return (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => setFormat(f)}
                                  className={`text-left p-2 sm:p-2.5 rounded-lg border transition-all no-underline ${active ? 'border-primary bg-primary/5' : 'border-border/60 bg-muted/30 hover:bg-muted/60'}`}
                                  aria-pressed={active}
                                >
                                  <div className={`text-[11px] sm:text-xs font-bold tabular-nums ${active ? 'text-primary' : 'text-foreground'}`}>{meta.sample}</div>
                                  <div className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5">{meta.label}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Font</Label>
                          <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
                            {(Object.keys(FONT_META) as NumFont[]).map((f) => {
                              const meta = FONT_META[f];
                              const active = font === f;
                              return (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => setFont(f)}
                                  className={`text-left p-2 sm:p-2.5 rounded-lg border transition-all no-underline ${active ? 'border-primary bg-primary/5' : 'border-border/60 bg-muted/30 hover:bg-muted/60'}`}
                                  aria-pressed={active}
                                >
                                  <div className="flex items-center gap-1.5 mb-0.5">
                                    <Type className={`h-3.5 w-3.5 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                                    <span className={`text-[11px] sm:text-xs font-bold ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</span>
                                  </div>
                                  <div className="text-[9px] sm:text-[10px] text-muted-foreground" style={{ fontFamily: meta.css }}>
                                    Aa Bb 123
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <Label className="text-[10px] sm:text-xs font-semibold">Font size</Label>
                            <span className="text-[10px] sm:text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            type="range"
                            min={8}
                            max={24}
                            step={1}
                            value={fontSize}
                            onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                            className="w-full accent-primary"
                            aria-label="Font size in points"
                          />
                          <div className="flex justify-between mt-0.5 text-[9px] sm:text-[10px] text-muted-foreground/70 tabular-nums">
                            <span>8</span><span>16</span><span>24</span>
                          </div>
                        </div>

                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Margin from page edge</Label>
                          <div className="mt-2 grid grid-cols-4 gap-2">
                            {(Object.keys(MARGIN_PT) as NumMargin[]).map((m) => {
                              const active = margin === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setMargin(m)}
                                  className={`px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all border capitalize no-underline ${active ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted border-border/60'}`}
                                  aria-pressed={active}
                                >
                                  {m}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-1 text-[10px] text-muted-foreground/80 leading-snug">
                            Distance from page edge to the number text. None = flush to edge ({MARGIN_PT.none} pt). Large = {MARGIN_PT.large} pt from edge.
                          </p>
                        </div>

                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Start page (skip cover or title)</Label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, pageCount)}
                            value={startPage}
                            onChange={(e) => setStartPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            className="mt-1.5 w-full sm:w-32 px-3 py-2 rounded-lg border border-border/60 bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary tabular-nums"
                            aria-label="Start page"
                          />
                          <p className="mt-1 text-[10px] text-muted-foreground/80 leading-snug">
                            Page 1 stays clean. Numbering starts on the page you pick. The first number shown is "1".
                          </p>
                        </div>

                        {/* Live SVG preview — shows a sample page with the number at the chosen position */}
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Live preview</Label>
                          <div className="mt-2 mx-auto max-w-[260px] aspect-[3/4] rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative">
                            <svg viewBox="0 0 300 400" className="w-full h-full" aria-label="Page number live preview">
                              {/* Faint page background lines so the page looks like a real document */}
                              {Array.from({ length: 12 }).map((_, idx) => (
                                <line
                                  key={idx}
                                  x1={32}
                                  x2={268}
                                  y1={40 + idx * 26}
                                  y2={40 + idx * 26}
                                  stroke="#e5e7eb"
                                  strokeWidth={2}
                                />
                              ))}
                              {/* The number text positioned at the chosen spot */}
                              <text
                                x={
                                  POSITION_META[position].align === 'left' ? MARGIN_PT[margin] + 6 :
                                  POSITION_META[position].align === 'center' ? 150 :
                                  300 - MARGIN_PT[margin] - 6
                                }
                                y={
                                  POSITION_META[position].vertical === 'top'
                                    ? MARGIN_PT[margin] + 6 + (fontSize * 0.75)
                                    : 400 - MARGIN_PT[margin] - 6
                                }
                                textAnchor={
                                  POSITION_META[position].align === 'left' ? 'start' :
                                  POSITION_META[position].align === 'center' ? 'middle' : 'end'
                                }
                                fontFamily={FONT_META[font].css}
                                fontSize={fontSize * 1.1}
                                fill="#1f2937"
                              >
                                {FORMAT_META[format].sample.replace(/10$/, String(pageCount || 10)).replace('1 of N', `1 of ${pageCount || 10}`).replace('1/N', `1/${pageCount || 10}`).replace('Page 1', 'Page 1')}
                              </text>
                            </svg>
                          </div>
                          <p className="mt-1 text-center text-[10px] text-muted-foreground/80 leading-snug">
                            Shows where the number will appear on each page. Not an exact render of your PDF.
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 4. Progress bar (while processing) */}
                  {isProcessing && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center gap-2 mb-2">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span className="text-xs sm:text-sm font-semibold text-foreground">Adding page numbers…</span>
                          <span className="ml-auto text-xs font-bold text-primary tabular-nums">{progress}%</span>
                        </div>
                        <Progress value={progress} />
                      </CardContent>
                    </Card>
                  )}

                  {/* 5. Add numbers button */}
                  {!hasResult && !isProcessing && (
                    <Button
                      onClick={handleAddNumbers}
                      disabled={isProcessing || !originalFile}
                      className="rounded-full px-6 py-2.5 h-auto text-xs sm:text-sm font-bold w-full sm:w-auto"
                    >
                      <Hash className="h-4 w-4" /> Add Page Numbers
                    </Button>
                  )}

                  {/* 6. Result card */}
                  {hasResult && (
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
                  )}

                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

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
                      <div className="inline-flex h-9 w-11 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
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
                Add Page Numbers for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From school essays to long contracts — number every page the easy way.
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
            SECTION 6.5: RELATED PDF TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related PDF Tools</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                More Free PDF Tools
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                All free, all browser-based. Pick the right tool for the job.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <a href="/pdf-protect/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Shield className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Protect</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Lock a PDF with a password</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-unlock/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Unlock</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Remove PDF password</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-watermark/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Watermark</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Stamp text on PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-remover/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <X className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Remover</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Delete pages from PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-reorder/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Reorder</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Reorder PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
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
              Ready to Number Your PDF?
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
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-unlock/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Unlock</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
