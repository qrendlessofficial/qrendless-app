'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  PdfToolWorkspace,
  PdfFileCard,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  Scissors,
  Upload,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileImage,
  Minimize2,
  Merge,
  Crop,
  Code2,
  Type as TypeIcon,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Scissors, label: 'Pick Pages', detail: 'Single pages or ranges' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'One New PDF', detail: 'Only the pages you pick' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Extraction', desc: 'Type your page list, click Extract Pages, get a new PDF with only those pages in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Flexible Syntax', desc: 'Type "1, 3, 5-7" for pages 1, 3, 5, 6, 7. Commas for single pages, dashes for ranges. Whitespace is ignored.', color: 'from-amber-600 to-amber-500' },
  { icon: Scissors, title: 'One New PDF', desc: 'The output is one PDF with only the pages you picked, in document order. Different from a splitter that creates many PDFs.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Save Only What You Need', desc: 'Have a 50-page PDF but only need 3 pages? Pull those 3 pages out into a small, easy-to-share PDF.' },
  { icon: Eye, name: 'Share a Section', desc: 'Send just the relevant pages of a long report or contract. Skip the parts that do not matter to the reader.' },
  { icon: Smartphone, name: 'Mobile Friendly', desc: 'Small PDFs are easier to open on phones and tablets. Extract only the pages you want to read on the go.' },
  { icon: Boxes, name: 'Print Selection', desc: 'Pick the exact pages you want to print, save them as a new PDF, and print only those. Save paper, save ink.' },
  { icon: FileDown, name: 'Email a Page', desc: 'Most email services block big attachments. Pull out a few pages and send the small new PDF instead.' },
  { icon: Globe, name: 'Web Upload', desc: 'Many websites ask for a small PDF. Extract the right pages so the upload goes through the first time.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows the page count. Your file stays on your device.' },
  { icon: Settings2, title: '2. Type the Pages You Want', desc: 'Enter page numbers or ranges in the box. Example: "1, 3, 5-7" gives you pages 1, 3, 5, 6, and 7. Out-of-range pages are skipped.' },
  { icon: FileDown, title: '3. Download the New PDF', desc: 'Click "Extract Pages". The tool builds a new PDF with only the pages you picked. Click Download and the new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page extractor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page extractor work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. It reads your page list (like "1, 3, 5-7"), turns it into page indices, copies only those pages from the source PDF into a new PDF using copyPages(), and saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page extraction happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How is this different from the PDF splitter?', a: 'The splitter takes one PDF and breaks it into many separate PDF files. This extractor takes one PDF and pulls out only the pages you pick into ONE new PDF. Use the splitter to break a big PDF into smaller files. Use the extractor to keep only the pages you need in a single file.' },
  { q: 'What page range syntax can I type?', a: 'Use commas to separate single pages and dashes for ranges. Example: "1, 3, 5-7" means page 1, page 3, and pages 5, 6, 7. Page numbers start at 1. Whitespace is ignored. Out-of-range pages (like page 99 in a 10-page PDF) are skipped silently.' },
  { q: 'Do the extracted pages keep their original layout?', a: 'Yes. The tool uses pdf-lib copyPages() which copies page objects as-is. Text, fonts, images, links, and layout all carry over to the new PDF exactly as they were in the source. No re-rendering, no quality loss.' },
  { q: 'Can I extract pages in a different order?', a: 'Yes. The new PDF has the pages in the order you type them. For example, "3, 1, 5" produces a PDF with page 3 first, then page 1, then page 5. This is a fast way to reorder pages too. For full reordering with drag-and-drop, use our PDF Page Reorder tool.' },
  { q: 'Can I extract pages from a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then extract pages from that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Parse "1, 3, 5-7" → ordered array [1, 3, 5, 6, 7]. Pages outside [1, total] are skipped.
function parsePageRangeOrdered(input: string, total: number): number[] {
  const result: number[] = [];
  if (!input.trim()) return result;
  const seen = new Set<number>();
  const parts = input.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const dash = trimmed.indexOf('-');
    if (dash >= 0) {
      const aStr = trimmed.slice(0, dash).trim();
      const bStr = trimmed.slice(dash + 1).trim();
      const a = parseInt(aStr, 10);
      const b = parseInt(bStr, 10);
      if (!isNaN(a) && !isNaN(b)) {
        const lo = Math.max(1, Math.min(a, b));
        const hi = Math.min(total, Math.max(a, b));
        for (let i = lo; i <= hi; i++) {
          if (!seen.has(i)) {
            seen.add(i);
            result.push(i);
          }
        }
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= total && !seen.has(n)) {
        seen.add(n);
        result.push(n);
      }
    }
  }
  return result;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfExtractPagesClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageRange, setPageRange] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [resultPageCount, setResultPageCount] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setProgress(0);
    setNumPages(null);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // Clear previous result when an option changes.
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setError(null);
  }, []);

  const onRangeChange = useCallback((v: string) => { setPageRange(v); clearResult(); }, [clearResult]);

  // How many pages will be in the output, parsed live from the input.
  const selectedCount = numPages ? parsePageRangeOrdered(pageRange, numPages).length : 0;

  // ─── Extract pages using pdf-lib copyPages ───
  const handleExtract = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    const ordered = parsePageRangeOrdered(pageRange, numPages);
    if (ordered.length === 0) {
      setError('Type the page numbers you want to extract. Example: 1, 3, 5-7');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(50);
      const newPdf = await PDFDocument.create();
      // copyPages takes 0-based indices.
      const zeroBased = ordered.map((p) => p - 1);
      const pages = await newPdf.copyPages(src, zeroBased);
      for (const p of pages) {
        newPdf.addPage(p);
      }
      setProgress(85);
      const outBytes = await newPdf.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setResultPageCount(pages.length);
      setProgress(100);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while extracting pages. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not extract pages from that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, pageRange]);

  // ─── Download the new PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-extracted.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setPageRange('');
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setProgress(0);
    setError(null);
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (clean white, ilovepdf-style)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (<>
        <ScrollFadeSection className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 lg:pt-16 pb-2 sm:pb-3">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-3 sm:mb-4">
                <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
                  <Scissors className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Extract pages
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Pick the pages you want from any PDF and get a new PDF with just those pages, in your chosen order. 100% browser-based.
              </p>
              <div className="mt-3 sm:mt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Shield className="h-3 w-3 text-primary" /> 100% Browser-Based
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Star className="h-3 w-3 text-amber-500" /> No Signup
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Zap className="h-3 w-3 text-primary" /> No Watermark
                </span>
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
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual PDF Extract Pages UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Extract Pages Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Pick Pages and Build a New PDF
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDF, type the page numbers or ranges, click Extract, download the new PDF. 100% in your browser.
              </p>
              <p className="mt-2 text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400/90 leading-relaxed">
                Note: This tool copies your selected pages into one new PDF. It is different from the splitter, which breaks one PDF into many files.
              </p>
            </div>

            <div className={pdfFile && !resultBlobUrl ? 'max-w-5xl mx-auto' : 'max-w-2xl mx-auto'}>
              {!pdfFile ? (
                /* ── UPLOAD AREA ── */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-6 sm:p-10 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/60 bg-muted/20'}`}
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
                  <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                    {isReading ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground mb-1">
                    {dragOver ? 'Drop PDF file here' : 'Drop PDF file here or click to browse'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto mb-4">
                    Pick any .pdf file. You can also paste from your clipboard. Your file never leaves your device.
                  </p>
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="rounded-full px-6 py-2.5 h-auto bg-primary text-primary-foreground hover:brightness-110"
                  >
                    <Upload className="h-4 w-4" /> Select PDF file
                  </Button>
                  {error && (
                    <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                      {error}
                    </div>
                  )}
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (post-process — unchanged from prior audit) ── */
                <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <FileText className="h-5 w-5 sm:h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your extracted PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {resultPageCount} page{resultPageCount === 1 ? '' : 's'} · {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        type="button"
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                        className="rounded-full px-6 py-2.5 h-auto"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a
                        href="/"
                        className="text-[11px] sm:text-xs font-semibold text-muted-foreground hover:text-foreground ml-0 sm:ml-auto"
                      >
                        Back to home
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-extract-pages/" />
                  <div className="flex-1 min-w-0 compressor-workspace">
                    <style>{`
                      .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                      .compressor-workspace { overflow: hidden !important; }
                      .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                      .compressor-workspace aside { overflow-y: auto !important; }
                      html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                      .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                      .compressor-workspace > div > div:first-child, .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                      .compressor-workspace ::-webkit-scrollbar { display: none !important; }
                      .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    `}</style>
                    <PdfToolWorkspace
                      title="Extract Pages"
                      icon={<Scissors className="h-5 w-5" />}
                      className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                      actionLabel={selectedCount > 0 ? `Extract ${selectedCount} page${selectedCount === 1 ? '' : 's'}` : 'Extract Pages'}
                      onAction={handleExtract}
                      isProcessing={isProcessing}
                      progress={isProcessing ? progress : null}
                      actionDisabled={!numPages || selectedCount === 0}
                      actionHint={numPages ? `${numPages} page${numPages === 1 ? '' : 's'} in source · ${formatBytes(pdfFile.size)} · Output is a single PDF with just the pages you enter.` : 'Reading PDF…'}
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
                  leftPane={
                    <div className="flex-1 flex items-center justify-center">
                      <PdfFileCard
                        filename={pdfFile.name}
                        fileSize={formatBytes(pdfFile.size)}
                        pageCount={numPages ?? undefined}
                        onRemove={handleReset}
                        badge={
                          numPages ? (
                            <span className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                              {numPages}
                            </span>
                          ) : undefined
                        }
                      />
                    </div>
                  }
                  rightPane={
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="page-range" className="text-[10px] font-semibold">
                          Pages to extract
                        </Label>
                        <Input
                          id="page-range"
                          type="text"
                          value={pageRange}
                          onChange={(e) => onRangeChange(e.target.value)}
                          placeholder={numPages ? `e.g. 1, 3, 5-${Math.min(7, numPages)}` : 'e.g. 1, 3, 5-7'}
                          className="mt-1.5 text-sm h-10 tabular-nums"
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Use commas for single pages and hyphens for ranges. Page numbers start at 1. Whitespace is ignored. Out-of-range pages are skipped.
                      </p>
                      {pageRange.trim() && (
                        <div className="rounded-lg border border-primary/40 bg-primary/5 px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <FileDown className="h-3.5 w-3.5 text-primary" />
                            <span className="text-xs font-semibold text-primary tabular-nums">
                              {selectedCount} page{selectedCount === 1 ? '' : 's'} will be in the new PDF
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  }
                  onBack={handleReset}
                />
                  </div>
                </div>
              )}
              {error && !resultBlobUrl && (
                <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
            </div>
          </div>
        </section>

        {!pdfFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Why Pick Our PDF Page Extractor
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Fast, private, flexible syntax. No signup, no watermark, no limits. 100% browser-based.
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
                Extract Pages from a PDF in 3 Steps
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
                Pull Just the Pages You Need
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From sharing a section to printing a single page — extract any page from any PDF.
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
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">One PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-markdown/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to Markdown</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF text to .md file</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-add-text/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <TypeIcon className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Add Text to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Write text on PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-remover/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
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
                    <p className="text-[10px] text-muted-foreground mt-1">Drag and drop to reorder</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-crop/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Crop className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Crop</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Trim PDF margins</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Merge className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages as images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Minimize2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-html/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to HTML</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF text to web page</p>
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
              Ready to Extract Pages from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pick the pages you want, get one new PDF with only those pages. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Scissors className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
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
