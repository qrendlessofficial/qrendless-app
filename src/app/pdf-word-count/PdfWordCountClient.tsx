'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF Word Count — count words and characters per page, totals, reports.
 * PDFCraft parity: core.word-count (Word and character count).
 *
 * 100% browser-based: pdf.js extracts each page's text, the counts run in
 * plain JS, the report downloads are generated as Blob files. The PDF is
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
  Copy,
  Table2,
  ScanLine,
  AlertCircle,
  Loader2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type PageRow = {
  page: number;
  words: number;
  charsNoSpaces: number;
  charsWithSpaces: number;
  empty: boolean;
};

type CountResult = {
  rows: PageRow[];
  totalWords: number;
  totalCharsNoSpaces: number;
  totalCharsWithSpaces: number;
  pagesCounted: number;
  emptyPages: number;
  fileName: string;
};

const FEATURE_CARDS = [
  { icon: Hash, title: 'Words and Characters', desc: 'Every page is counted separately: words, characters without spaces, and characters with spaces. A totals row rolls the whole document up.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Table2, title: 'Per-Page Table', desc: 'A clean table shows every page with its counts. Scroll through long documents and spot thin or empty pages at a glance.', color: 'from-primary to-primary' },
  { icon: ScanLine, title: 'Count Only Some Pages', desc: 'Type a range like 1-3, 5 to count only those pages. Great for chapters, contracts, or a single section of a big report.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Counting runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Writers and Students', desc: 'Check that an essay, thesis, or article hits its word target before you submit it.' },
  { icon: Hash, name: 'Translation Quotes', desc: 'Translators price work per word. Get an exact count per page and for the whole document in seconds.' },
  { icon: Table2, name: 'Editors and Reviewers', desc: 'See which chapters or sections are long or short, and flag image-only pages that need an OCR pass.' },
  { icon: ScanLine, name: 'Scanned Documents', desc: 'Pages that say "Image-only or empty" are scans without a text layer — a hint that you need OCR first.' },
  { icon: Copy, name: 'Content Reports', desc: 'Download a TXT or CSV report for your records, a client, or a content audit spreadsheet.' },
  { icon: Shield, name: 'Confidential Files', desc: 'NDAs, contracts, medical records — files that must never leave your device are safe here.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Pick Pages (Optional)', desc: 'Leave "All pages" or type a range like 1-3, 5. Pages with no text are flagged.' },
  { icon: FileDown, title: '3. Count and Report', desc: 'Click "Count Words". See totals and the per-page table, then copy them or download a TXT or CSV report.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF word counter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Count one PDF or a hundred — same free price forever.' },
  { q: 'How does the word counter count words?', a: 'It reads each page\'s text with pdf.js inside your browser, splits the text on spaces and line breaks, and counts the pieces. It also counts characters with and without spaces. Nothing is sent to a server.' },
  { q: 'Why does a page say "Image-only or empty"?', a: 'That page has no extractable text. Scanned pages are pictures of text rather than real text, so there is nothing to count unless the PDF has an OCR text layer.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Counting runs in your browser. The PDF is never uploaded, stored, or tracked.' },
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

/** Parse a page-range string like "1-3, 5, 8-10" into a sorted page list. */
function parsePageRange(input: string, pageCount: number): number[] | null {
  const trimmed = input.trim();
  if (!trimmed) return null; // all pages
  const pages = new Set<number>();
  for (const part of trimmed.split(/[,\s]+/)) {
    if (!part) continue;
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a) return null;
    for (let p = a; p <= b; p += 1) {
      if (p >= 1 && p <= pageCount) pages.add(p);
    }
  }
  if (pages.size === 0) return null;
  return Array.from(pages).sort((x, y) => x - y);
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

export default function PdfWordCountClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeScope, setRangeScope] = useState<'all' | 'custom'>('all');
  const [rangeInput, setRangeInput] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CountResult | null>(null);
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

  // Range validation state
  const rangeValid =
    rangeScope === 'all' ||
    (rangeInput.trim().length > 0 && parsePageRange(rangeInput, Math.max(pageCount, 1)) !== null);
  const rangeError =
    rangeScope === 'custom' && !rangeValid
      ? pageCount > 0
        ? `Enter valid page numbers like 1-3, 5 — this PDF has ${pageCount} page${pageCount === 1 ? '' : 's'}.`
        : 'Enter valid page numbers like 1-3, 5.'
      : null;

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
      setRangeInput('');
      setRangeScope('all');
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

  // ─── Engine: extract text and count ────────────────────────────────────────
  const handleCount = useCallback(async () => {
    if (isProcessing || !file || !rangeValid) return;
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

      let targetPages: number[];
      if (rangeScope === 'custom') {
        const parsed = parsePageRange(rangeInput, total);
        if (!parsed) {
          setError(`Enter valid page numbers like 1-3, 5 — this PDF has ${total} page${total === 1 ? '' : 's'}.`);
          setIsProcessing(false);
          setProgress(0);
          return;
        }
        targetPages = parsed;
      } else {
        targetPages = Array.from({ length: total }, (_, i) => i + 1);
      }

      const rows: PageRow[] = [];
      let totalWords = 0;
      let totalCharsNoSpaces = 0;
      let totalCharsWithSpaces = 0;
      let emptyPages = 0;

      for (let idx = 0; idx < targetPages.length; idx += 1) {
        const p = targetPages[idx];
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
        const trimmed = text.replace(/\s+/g, ' ').trim();
        const words = trimmed.length === 0 ? [] : trimmed.split(' ').filter((w) => w.length > 0);
        const charsWithSpaces = text.replace(/\n/g, '').length;
        const charsNoSpaces = text.replace(/\s/g, '').length;
        const empty = words.length === 0;
        if (empty) emptyPages += 1;
        totalWords += words.length;
        totalCharsNoSpaces += charsNoSpaces;
        totalCharsWithSpaces += charsWithSpaces;
        rows.push({ page: p, words: words.length, charsNoSpaces, charsWithSpaces, empty });
        page.cleanup();
        setProgress(6 + Math.round(((idx + 1) / targetPages.length) * 88));
        if (idx % 3 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      setResult({
        rows,
        totalWords,
        totalCharsNoSpaces,
        totalCharsWithSpaces,
        pagesCounted: targetPages.length,
        emptyPages,
        fileName: file.name,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while counting. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [file, isProcessing, rangeInput, rangeScope, rangeValid, closeSettingsNow]);

  // ─── Reports ───────────────────────────────────────────────────────────────
  const totalsLine = useCallback((r: CountResult) => {
    return [
      `PDF word count — ${r.fileName}`,
      `Pages counted: ${r.pagesCounted}${r.emptyPages > 0 ? ` (${r.emptyPages} image-only or empty)` : ''}`,
      `Total words: ${r.totalWords}`,
      `Total characters (no spaces): ${r.totalCharsNoSpaces}`,
      `Total characters (with spaces): ${r.totalCharsWithSpaces}`,
    ].join('\n');
  }, []);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = totalsLine(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadTextFile(text, 'pdf-word-count.txt', 'text/plain');
    }
  }, [result, totalsLine]);

  const handleTxt = useCallback(() => {
    if (!result) return;
    const lines = [totalsLine(result), '', 'Page\tWords\tCharacters (no spaces)\tCharacters (with spaces)'];
    for (const row of result.rows) {
      lines.push(
        row.empty
          ? `${row.page}\t— image-only or empty —`
          : `${row.page}\t${row.words}\t${row.charsNoSpaces}\t${row.charsWithSpaces}`,
      );
    }
    downloadTextFile(lines.join('\n'), 'pdf-word-count.txt', 'text/plain');
  }, [result, totalsLine]);

  const handleCsv = useCallback(() => {
    if (!result) return;
    const lines = ['page,words,characters_no_spaces,characters_with_spaces,note'];
    for (const row of result.rows) {
      lines.push(
        row.empty
          ? `${row.page},0,0,0,image-only or empty`
          : `${row.page},${row.words},${row.charsNoSpaces},${row.charsWithSpaces},`,
      );
    }
    downloadTextFile(lines.join('\n'), 'pdf-word-count.csv', 'text/csv');
  }, [result]);

  // ─── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setCopied(false);
    setFile(null);
    setPageCount(0);
    setRangeInput('');
    setRangeScope('all');
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Word Count — Words & Characters per Page"
            tagline="Count words and characters in any PDF, page by page and in total. Count only some pages, flag image-only pages, then copy the totals or download a TXT or CSV report. 100% browser-based — the PDF is never uploaded."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Counting is done</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName} · {result.pagesCounted} page{result.pagesCounted === 1 ? '' : 's'} counted
                        </div>
                      </div>
                      <Button
                        onClick={handleCopy}
                        variant="outline"
                        className="rounded-full px-5 py-2.5 h-auto"
                      >
                        {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? 'Copied' : 'Copy totals'}
                      </Button>
                    </div>

                    {/* Totals */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Total words</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.totalWords)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Chars (no spaces)</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.totalCharsNoSpaces)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Chars (with spaces)</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.totalCharsWithSpaces)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Image-only / empty</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{result.emptyPages}</div>
                      </div>
                    </div>

                    {/* Per-page table */}
                    <div className="rounded-lg border border-border/60 bg-background/70 overflow-hidden">
                      <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-xs sm:text-sm">
                          <thead className="sticky top-0 bg-muted/90 backdrop-blur-sm z-10">
                            <tr className="text-left">
                              <th className="px-3 py-2 font-bold text-foreground">Page</th>
                              <th className="px-3 py-2 font-bold text-foreground text-right">Words</th>
                              <th className="px-3 py-2 font-bold text-foreground text-right">Characters</th>
                              <th className="px-3 py-2 font-bold text-foreground text-right">With spaces</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.rows.map((row) => (
                              <tr key={row.page} className="border-t border-border/40">
                                <td className="px-3 py-1.5 font-semibold text-foreground tabular-nums">{row.page}</td>
                                {row.empty ? (
                                  <td className="px-3 py-1.5 text-muted-foreground italic" colSpan={3}>
                                    Image-only or empty
                                  </td>
                                ) : (
                                  <>
                                    <td className="px-3 py-1.5 text-right tabular-nums text-foreground">{formatNum(row.words)}</td>
                                    <td className="px-3 py-1.5 text-right tabular-nums text-foreground">{formatNum(row.charsNoSpaces)}</td>
                                    <td className="px-3 py-1.5 text-right tabular-nums text-foreground">{formatNum(row.charsWithSpaces)}</td>
                                  </>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Report buttons */}
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleTxt} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <FileDown className="h-4 w-4" /> TXT report
                      </Button>
                      <Button onClick={handleCsv} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <FileDown className="h-4 w-4" /> CSV report
                      </Button>
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Count another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-word-count/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfwc-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfwc-ws button, .pdfwc-ws div, .pdfwc-ws canvas, .pdfwc-ws aside { border-radius: 0 !important; }
                    .pdfwc-ws { overflow: hidden !important; }
                    .pdfwc-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfwc-ws aside { overflow-y: auto !important; }
                    .pdfwc-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfwc-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfwc-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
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
                      .pdf-drawer-backdrop { animation: pdfWcBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfWcBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <PdfToolWorkspace
                    title="Count Words in PDF"
                    icon={<Hash className="h-5 w-5" />}
                    infoText="Counting runs in your browser with pdf.js. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Count Words"
                    onAction={handleCount}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file || !rangeValid}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : !rangeValid
                          ? 'Fix the page range to start.'
                          : `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} · ${rangeScope === 'all' ? 'all pages' : rangeInput.trim()}`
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
                                  <div className="text-[10px] text-muted-foreground">Counting</div>
                                  <div className="text-sm font-bold text-foreground">{rangeScope === 'all' ? 'All pages' : 'Custom range'}</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Counting happens inside this browser tab with pdf.js.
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
                        {/* PAGES TO COUNT */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Pages to count</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Count the whole document, or only the pages you pick.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => { setRangeScope('all'); setRangeInput(''); }}
                              aria-pressed={rangeScope === 'all'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                rangeScope === 'all'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              All pages
                            </button>
                            <button
                              type="button"
                              onClick={() => setRangeScope('custom')}
                              aria-pressed={rangeScope === 'custom'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                rangeScope === 'custom'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Some pages
                            </button>
                          </div>
                        </div>

                        {rangeScope === 'custom' && (
                          <div>
                            <label htmlFor="pdfwc-range" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page range</label>
                            <p className="text-[11px] text-muted-foreground mb-2">Pages to count, like 1-3, 5, 8-10.</p>
                            <Input
                              id="pdfwc-range"
                              type="text"
                              inputMode="numeric"
                              value={rangeInput}
                              onChange={(e) => setRangeInput(e.target.value)}
                              placeholder={pageCount > 0 ? `All ${pageCount} pages — or type like 1-3, 5` : 'Type like 1-3, 5'}
                              className="h-10 text-sm"
                              aria-label="Pages to count"
                            />
                            {rangeError ? (
                              <p className="text-[11px] text-red-500 mt-1">{rangeError}</p>
                            ) : (
                              <p className="text-[11px] text-muted-foreground mt-1">
                                {pageCount > 0
                                  ? `Valid pages: 1 to ${pageCount}. Ranges and single pages can be mixed.`
                                  : 'Ranges and single pages can be mixed.'}
                              </p>
                            )}
                          </div>
                        )}

                        {/* WHAT YOU GET */}
                        <div className="rounded border border-border/60 bg-card p-3">
                          <div className="text-xs font-bold text-foreground mb-2">What you get</div>
                          <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                            <li className="flex items-start gap-1.5"><Hash className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Words per page and in total</li>
                            <li className="flex items-start gap-1.5"><Hash className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Characters without and with spaces</li>
                            <li className="flex items-start gap-1.5"><AlertCircle className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Image-only or empty pages flagged</li>
                            <li className="flex items-start gap-1.5"><FileDown className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> TXT and CSV report downloads</li>
                          </ul>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Reading pages and counting words…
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
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF Word Counter</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Word Counts in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs a PDF Word Count?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Count Your Words?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Per-page table, totals, TXT and CSV reports. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Hash className="h-4 w-4" /> Start Counting
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-metadata/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Metadata</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/text-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Text to PDF</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-word-count/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
