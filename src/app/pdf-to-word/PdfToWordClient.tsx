'use client';

/**
 * PDF to Word — convert a PDF into an editable .docx file.
 * PDFCraft parity: create.export-docx (Word export).
 *
 * 100% browser-based: pdf.js extracts positioned text items per page, the
 * items are grouped into lines and paragraphs, and the `docx` library builds
 * a real Word file as a Blob download. The PDF is never uploaded anywhere.
 *
 * Honest limitation shown in the UI: the result is a text-faithful, editable
 * document (paragraph order, headings, page breaks) — complex multi-column
 * layouts are flattened to a single column, and images are not embedded.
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
  CheckCircle2,
  RotateCw,
  ScanLine,
  AlertCircle,
  Loader2,
  Type,
  Rows3,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type WordResult = {
  pages: number;
  paragraphs: number;
  headings: number;
  words: number;
  emptyPages: number;
  fileName: string;
  blobSize: number;
};

const FEATURE_CARDS = [
  { icon: FileText, title: 'Real .docx File', desc: 'The output is a genuine Word document you can open in Word, Google Docs, LibreOffice, or Pages — and edit right away.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Type, title: 'Smart Paragraphs', desc: 'Positioned text is grouped back into lines and paragraphs. Bigger lines become headings, so your document keeps a readable structure.', color: 'from-primary to-primary' },
  { icon: Rows3, title: 'Page Breaks Kept', desc: 'Each PDF page becomes a Word page, so short documents keep their shape and long ones stay easy to navigate.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Conversion runs inside your browser with pdf.js and docx. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Reuse Old Documents', desc: 'Someone sent a PDF but you need to edit it. Convert it back to Word and keep writing.' },
  { icon: Type, name: 'Fix Typos', desc: 'Retyping a ten-page PDF is painful. Convert, fix the mistakes, done.' },
  { icon: Type, name: 'Reports and Papers', desc: 'Turn published reports into editable Word files for your own summaries and citations.' },
  { icon: Rows3, name: 'Contracts and Forms', desc: 'Get agreement text into Word for redlines and tracked changes.' },
  { icon: AlertCircle, name: 'Scanned Files', desc: 'Image-only PDFs have no text layer — run the OCR tool first, then convert.' },
  { icon: Shield, name: 'Confidential Files', desc: 'Legal drafts and medical records never leave your device during conversion.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Pick Extras', desc: 'Choose whether headings are detected automatically. Defaults work for most files.' },
  { icon: FileDown, title: '3. Convert and Save', desc: 'Click "Convert to Word". The .docx downloads instantly, ready to open and edit.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to Word tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How close is the Word file to the original layout?', a: 'The text, paragraph structure, headings, and page breaks are preserved, and the file is fully editable. Complex multi-column layouts are flattened to one column, and images are not embedded. For pixel-perfect copies, keep the PDF; for editing, this is the fastest path.' },
  { q: 'Can I convert a scanned PDF?', a: 'Scanned pages are pictures of text, so there is nothing to convert. Run the PDF through the OCR tool first to add a text layer, then convert to Word.' },
  { q: 'Will the .docx open in Google Docs?', a: 'Yes. The file is a standard .docx that opens in Microsoft Word, Google Docs, LibreOffice, and Apple Pages.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Conversion runs in your browser. The PDF is never uploaded, stored, or tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

type TextItemLike = {
  str: string;
  transform: [number, number, number, number, number, number];
  width: number;
  height: number;
  hasEOL?: boolean;
};

type Line = { y: number; size: number; items: TextItemLike[] };

/** Group positioned text items into visual lines by baseline y. */
function itemsToLines(items: TextItemLike[]): Line[] {
  const usable = items.filter((it) => typeof it.str === 'string' && it.str.trim().length > 0);
  if (usable.length === 0) return [];
  const sorted = [...usable].sort((a, b) => (b.transform[5] - a.transform[5]) || (a.transform[4] - b.transform[4]));
  const heights = sorted.map((it) => Math.abs(it.transform[3]) || it.height || 10).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 10;
  const tol = Math.max(2, medianH * 0.45);
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const size = Math.abs(it.transform[3]) || it.height || 10;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= tol) {
      last.items.push(it);
      last.size = Math.max(last.size, size);
    } else {
      lines.push({ y, size, items: [it] });
    }
  }
  for (const ln of lines) ln.items.sort((a, b) => a.transform[4] - b.transform[4]);
  return lines;
}

/** Turn lines into paragraph blocks; big-font short lines become headings. */
function linesToBlocks(lines: Line[], detectHeadings: boolean) {
  if (lines.length === 0) return [];
  const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
  const medianSize = sizes[Math.floor(sizes.length / 2)] || 10;
  const gaps: number[] = [];
  for (let i = 1; i < lines.length; i += 1) gaps.push(lines[i - 1].y - lines[i].y);
  const posGaps = gaps.filter((g) => g > 0).sort((a, b) => a - b);
  const medianGap = posGaps.length > 0 ? posGaps[Math.floor(posGaps.length / 2)] : 14;

  const blocks: { text: string; isHeading: boolean }[] = [];
  let current = '';
  for (let i = 0; i < lines.length; i += 1) {
    const ln = lines[i];
    const text = ln.items.map((it) => it.str).join('');
    const bigGap = i > 0 && (lines[i - 1].y - ln.y) > medianGap * 1.6 + 2;
    if (i > 0 && bigGap && current.trim().length > 0) {
      blocks.push({ text: current.trim(), isHeading: false });
      current = '';
    }
    if (current.length > 0 && !/\s$/.test(current) && !/^\s/.test(text)) current += ' ';
    current += text;
  }
  if (current.trim().length > 0) blocks.push({ text: current.trim(), isHeading: false });

  if (detectHeadings && blocks.length > 1) {
    for (const ln of lines) {
      if (ln.size >= medianSize * 1.3) {
        const lineText = ln.items.map((it) => it.str).join('').replace(/\s+/g, ' ').trim();
        if (lineText.length > 0 && lineText.length <= 120) {
          for (const b of blocks) {
            if (b.text === lineText) {
              b.isHeading = true;
              break;
            }
          }
        }
      }
    }
  }
  return blocks;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfToWordClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [detectHeadings, setDetectHeadings] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<WordResult | null>(null);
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

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer?.files?.[0];
    if (f) void loadFile(f);
  }, [loadFile]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void loadFile(f);
    e.target.value = '';
  }, [loadFile]);

  // ─── Engine: convert to DOCX ───────────────────────────────────────────────
  const handleConvert = useCallback(async () => {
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

      const docx = await import('docx');
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak } = docx;

      const children: InstanceType<typeof Paragraph>[] = [];
      let paragraphs = 0;
      let headings = 0;
      let words = 0;
      let emptyPages = 0;

      for (let p = 1; p <= total; p += 1) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const lines = itemsToLines(content.items as unknown as TextItemLike[]);
        if (lines.length === 0) {
          emptyPages += 1;
        } else {
          const blocks = linesToBlocks(lines, detectHeadings);
          for (const b of blocks) {
            const trimmed = b.text.replace(/\s+/g, ' ').trim();
            if (trimmed.length === 0) continue;
            paragraphs += 1;
            words += trimmed.split(' ').filter((w) => w.length > 0).length;
            if (b.isHeading) {
              headings += 1;
              children.push(new Paragraph({
                text: trimmed,
                heading: HeadingLevel.HEADING_2,
              }));
            } else {
              children.push(new Paragraph({
                children: [new TextRun(trimmed)],
                spacing: { after: 120 },
              }));
            }
          }
        }
        page.cleanup();
        if (p < total) {
          children.push(new Paragraph({ children: [new PageBreak()] }));
        }
        setProgress(6 + Math.round((p / total) * 84));
        if (p % 2 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      if (paragraphs === 0) {
        setError('No text found. This looks like a scanned PDF — use the PDF OCR tool first to add a text layer, then convert again.');
        setIsProcessing(false);
        setProgress(0);
        return;
      }

      const wordDoc = new Document({
        creator: 'QREndless',
        title: file.name.replace(/\.pdf$/i, ''),
        sections: [{ children }],
      });
      const blob = await Packer.toBlob(wordDoc);

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.pdf$/i, '')}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setResult({
        pages: total,
        paragraphs,
        headings,
        words,
        emptyPages,
        fileName: file.name,
        blobSize: blob.size,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while converting. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [file, isProcessing, detectHeadings, closeSettingsNow]);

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
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to Word — Convert PDF to Editable DOCX"
            tagline="Turn any text PDF into a real Word document: paragraphs, headings, and page breaks, fully editable in Word, Google Docs, or LibreOffice. 100% browser-based — the PDF is never uploaded."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Word file downloaded</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName.replace(/\.pdf$/i, '')}.docx · {formatBytes(result.blobSize)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.pages)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Paragraphs</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.paragraphs)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Headings</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.headings)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.words)}</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        The Word file keeps your text, paragraphs, headings, and page breaks, and is fully editable. Complex multi-column layouts become one column, and images are not embedded. Check the result before you send it onward.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Convert another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-to-word/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfword-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfword-ws button, .pdfword-ws div, .pdfword-ws canvas, .pdfword-ws aside { border-radius: 0 !important; }
                    .pdfword-ws { overflow: hidden !important; }
                    .pdfword-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfword-ws aside { overflow-y: auto !important; }
                    .pdfword-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfword-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfword-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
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
                    title="Convert PDF to Word"
                    icon={<FileText className="h-5 w-5" />}
                    infoText="Conversion runs in your browser with pdf.js and docx. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Convert to Word"
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} · output is an editable .docx file`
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
                                  <div className="text-sm font-bold text-foreground">.docx</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Conversion happens inside this browser tab.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full p-4">
                          <div className="w-full max-w-md">
                            <PdfUploadDropzone
                              fileInputRef={fileInputRef}
                              onDrop={onDrop}
                              onDragOver={onDragOver}
                              onDragLeave={onDragLeave}
                              onFileInput={onFileInput}
                              dragOver={false}
                              isProcessing={false}
                              error={error}
                              buttonLabel="Select PDF"
                              subtitle="Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                            />
                          </div>
                        </div>
                      )
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* HEADINGS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Detect headings</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Bigger lines become Word headings you can restyle.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setDetectHeadings(true)}
                              aria-pressed={detectHeadings}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                detectHeadings
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetectHeadings(false)}
                              aria-pressed={!detectHeadings}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !detectHeadings
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div className="rounded border border-border/60 bg-card p-3">
                          <div className="text-xs font-bold text-foreground mb-2">What you get</div>
                          <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                            <li className="flex items-start gap-1.5"><Type className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Real .docx — open in Word or Google Docs</li>
                            <li className="flex items-start gap-1.5"><Type className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Paragraphs and optional headings</li>
                            <li className="flex items-start gap-1.5"><Rows3 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> One Word page per PDF page</li>
                            <li className="flex items-start gap-1.5"><ScanLine className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Scanned PDFs detected with an OCR hint</li>
                          </ul>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Building your Word file…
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
              className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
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
              className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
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
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF to Word Converter</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Conversion in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs PDF to Word?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Get an Editable Word File?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Real .docx output with paragraphs and headings. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <FileText className="h-4 w-4" /> Convert to Word
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-text/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Text</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/pdf-ocr/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF OCR</a>{' · '}
              <a href="/text-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Text to PDF</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-to-word/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
