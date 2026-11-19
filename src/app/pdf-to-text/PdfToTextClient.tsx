'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF to Text — extract plain text from any PDF.
 * PDFCraft parity: create.export-text (plain text export).
 *
 * 100% browser-based: pdf.js reads each page's text content, the TXT file is
 * generated as a Blob download. The PDF is never uploaded anywhere.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  Copy,
  ScanLine,
  AlertCircle,
  Loader2,
  Type,
  Braces,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type ExtractResult = {
  text: string;
  pages: number;
  words: number;
  chars: number;
  emptyPages: number;
  fileName: string;
};

const FEATURE_CARDS = [
  { icon: Type, title: 'Clean Plain Text', desc: 'Every page becomes readable text with sensible line breaks. Page markers keep long documents easy to navigate.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Braces, title: 'Three Separators', desc: 'Choose how pages join: a blank line, a dashed line, or nothing at all. One click to change and re-extract.', color: 'from-primary to-primary' },
  { icon: Copy, title: 'Preview and Copy', desc: 'See the full text in a scrollable preview before you download. Copy everything to your clipboard with one click.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Extraction runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Writers and Editors', desc: 'Pull article or book text out of a PDF for editing in any plain-text editor.' },
  { icon: Hash, name: 'Data Processing', desc: 'Feed extracted text into scripts, spreadsheets, or translation tools that only accept TXT.' },
  { icon: ScanLine, name: 'Searchable Archives', desc: 'Keep a lightweight text copy of contracts, papers, and manuals for fast searching.' },
  { icon: Copy, name: 'Quoting and Citations', desc: 'Copy exact passages from reports and papers without retyping a word.' },
  { icon: AlertCircle, name: 'Scanned Files', desc: 'Image-only PDFs return no text — the tool tells you right away and points you to OCR.' },
  { icon: Shield, name: 'Confidential Files', desc: 'NDAs, medical records, legal drafts — files that must never leave your device are safe here.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Choose Text Settings', desc: 'Pick a page separator and whether to add page markers. Defaults work for most files.' },
  { icon: FileDown, title: '3. Extract and Save', desc: 'Click "Extract Text". Preview the result, copy it, or download it as a .txt file.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to Text tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How is the text extracted?', a: 'The tool reads each page\'s text layer with pdf.js inside your browser and joins the pieces into clean plain text. Nothing is sent to a server.' },
  { q: 'Why does my PDF show no text?', a: 'Scanned PDFs are pictures of text rather than real text, so there is nothing to extract. Run the PDF through the OCR tool first to add a text layer, then extract.' },
  { q: 'Are page markers required?', a: 'No. Turn them off for a single continuous block of text. Turn them on to keep track of where each page starts — useful for citations and proofreading.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Extraction runs in your browser. The PDF is never uploaded, stored, or tracked.' },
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

function downloadTextFile(text: string, name: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfToTextClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageMarkers, setPageMarkers] = useState(true);
  const [separator, setSeparator] = useState<'blank' | 'none' | 'dashed' | 'formfeed'>('blank');

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [copied, setCopied] = useState(false);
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
      const buf = await f.arrayBuffer();
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
      setFile(f);
      setPageCount(doc.numPages);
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

  // ─── Engine: extract text ──────────────────────────────────────────────────
  const handleExtract = useCallback(async () => {
    if (isProcessing || !file) return;
    setError(null);
    setIsProcessing(true);
    setProgress(6);
    setResult(null);
    try {
      const buf = await file.arrayBuffer();
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
      const total = doc.numPages;

      const pageTexts: string[] = [];
      let emptyPages = 0;
      for (let p = 1; p <= total; p += 1) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        let text = '';
        for (const item of content.items) {
          const it = item as { str?: string; hasEOL?: boolean };
          if (typeof it.str === 'string') {
            text += it.str;
            if (it.hasEOL) text += '\n';
          }
        }
        const clean = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        if (clean.length === 0) emptyPages += 1;
        pageTexts.push(clean);
        page.cleanup();
        setProgress(6 + Math.round((p / total) * 88));
        if (p % 3 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      // 'formfeed' matches PDFCraft doc_export_text: pages separated by a single
      // form-feed control character (many text tools treat it as a page break).
      const sep = separator === 'none' ? '' : separator === 'blank' ? '\n\n' : separator === 'formfeed' ? '\f' : '\n\n--------\n\n';
      let out = '';
      pageTexts.forEach((t, i) => {
        if (i > 0 && sep) out += sep;
        if (pageMarkers) out += `--- Page ${i + 1} ---\n`;
        out += t;
      });
      out = out.trim();

      const words = out.length === 0 ? 0 : out.replace(/\s+/g, ' ').trim().split(' ').filter((w) => w.length > 0).length;

      if (out.length === 0) {
        setError('No text found. This looks like a scanned PDF — use the PDF OCR tool first to add a text layer, then extract again.');
        setIsProcessing(false);
        setProgress(0);
        return;
      }

      setResult({
        text: out,
        pages: total,
        words,
        chars: out.length,
        emptyPages,
        fileName: file.name,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [file, isProcessing, pageMarkers, separator, closeSettingsNow]);

  const baseName = file ? file.name.replace(/\.pdf$/i, '') : 'document';

  const handleCopy = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadTextFile(result.text, `${baseName}.txt`, 'text/plain');
    }
  }, [result, baseName]);

  const handleDownload = useCallback(() => {
    if (!result) return;
    downloadTextFile(result.text, `${baseName}.txt`, 'text/plain');
  }, [result, baseName]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setCopied(false);
    setFile(null);
    setPageCount(0);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<Type className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to Text — Extract Plain Text Online"
            tagline="Pull clean plain text out of any PDF, page by page or as one block. Add page markers, pick a separator, preview everything, then copy or download a .txt file. 100% browser-based — the PDF is never uploaded."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Text extracted</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName} · {result.pages} page{result.pages === 1 ? '' : 's'}
                        </div>
                      </div>
                      <Button
                        onClick={handleCopy}
                        variant="outline"
                        className="rounded-full px-5 py-2.5 h-auto"
                      >
                        {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? 'Copied' : 'Copy all'}
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.pages)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.words)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Characters</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.chars)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Empty pages</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{result.emptyPages}</div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border/60 bg-background/70 overflow-hidden">
                      <div className="max-h-96 overflow-y-auto p-3">
                        <pre className="font-mono text-xs text-foreground whitespace-pre-wrap break-words">{result.text}</pre>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleDownload} className="rounded-full px-5 py-2.5 h-auto">
                        <FileDown className="h-4 w-4" /> Download .txt
                      </Button>
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Convert another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-to-text/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdftext-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdftext-ws button, .pdftext-ws div, .pdftext-ws canvas, .pdftext-ws aside { border-radius: 0 !important; }
                    .pdftext-ws { overflow: hidden !important; }
                    .pdftext-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdftext-ws aside { overflow-y: auto !important; }
                    .pdftext-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdftext-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdftext-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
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
                    title="Extract Text from PDF"
                    icon={<Type className="h-5 w-5" />}
                    infoText="Extraction runs in your browser with pdf.js. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Extract Text"
                    onAction={handleExtract}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} · text will be extracted in order`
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
                                  <div className="text-[10px] text-muted-foreground">Output</div>
                                  <div className="text-sm font-bold text-foreground">Plain text</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Extraction happens inside this browser tab with pdf.js.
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
                        {/* PAGE MARKERS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page markers</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Add a "--- Page N ---" line before each page.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPageMarkers(true)}
                              aria-pressed={pageMarkers}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                pageMarkers
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setPageMarkers(false)}
                              aria-pressed={!pageMarkers}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !pageMarkers
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        {/* SEPARATOR */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page separator</div>
                          <p className="text-[11px] text-muted-foreground mb-2">How pages join together in the output.</p>
                          <div className="flex flex-wrap gap-2">
                            {([
                              { id: 'blank', label: 'Blank line' },
                              { id: 'dashed', label: 'Dashed line' },
                              { id: 'formfeed', label: 'Form feed' },
                              { id: 'none', label: 'None' },
                            ] as const).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSeparator(opt.id)}
                                aria-pressed={separator === opt.id}
                                className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                  separator === opt.id
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-background text-foreground border-border hover:border-primary/50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded border border-border/60 bg-card p-3">
                          <div className="text-xs font-bold text-foreground mb-2">What you get</div>
                          <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                            <li className="flex items-start gap-1.5"><Type className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Clean plain text from every page</li>
                            <li className="flex items-start gap-1.5"><Hash className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Word, character, and page stats</li>
                            <li className="flex items-start gap-1.5"><Copy className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> One-click copy of the full text</li>
                            <li className="flex items-start gap-1.5"><FileDown className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Download as a .txt file</li>
                          </ul>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Reading pages and joining text…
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
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF to Text Converter</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Text Extraction in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs PDF to Text?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Extract Your Text?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Page markers, separators, copy and download. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Type className="h-4 w-4" /> Extract Text
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-word/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Word</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-ocr/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF OCR</a>{' · '}
              <a href="/pdf-word-count/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Word Count</a>{' · '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-to-text/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
