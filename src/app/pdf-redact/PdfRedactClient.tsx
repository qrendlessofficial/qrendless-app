'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { PdfToolWorkspace, PdfAddButton } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  EyeOff,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Search,
  Smartphone,
  Briefcase,
  Lock,
  Eraser,
  Mail,
  X,
  Type,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Search, label: 'Find Any Word', detail: 'Search the whole PDF' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Black Out Fast', detail: 'pdf.js + pdf-lib powered' },
];

const FEATURE_CARDS = [
  { icon: Search, title: 'Find Every Match', desc: 'Type a word or phrase. The tool searches every page of the PDF and finds every match for your keyword. See the count before you redact.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: EyeOff, title: 'Black Out Text', desc: 'Click Find & Redact. The tool draws a solid black rectangle over every match. The text is hidden behind a black box on every page.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js finds the text, pdf-lib draws the boxes — all inside your browser. No uploads, no tracking, no copies.', color: 'from-amber-600 to-amber-500' },
  { icon: Settings2, title: 'Match Options', desc: 'Turn on case-sensitive to match exact case. Turn on whole-word to match only full words. Combine both for precise redaction.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Lock, name: 'Hide Personal Data', desc: 'Black out names, phone numbers, email addresses, or social security numbers before you share a contract or a form.' },
  { icon: Briefcase, name: 'Share Sensitive Reports', desc: 'Cover pricing, salary, or vendor details in a business report before you send it to a partner or client.' },
  { icon: Mail, name: 'Redact Invoices', desc: 'Hide customer names or account numbers on an invoice before you forward it. Keep the rest of the page intact.' },
  { icon: EyeOff, name: 'Censor Drafts', desc: 'Cover unfinished sections of a slide deck or contract so reviewers cannot see them, but the page layout stays the same.' },
  { icon: Eraser, name: 'Quick Black-out', desc: 'Need to cover a name, date, or address in a hurry? Upload the PDF, type the word, click one button, download.' },
  { icon: Smartphone, name: 'On the Go', desc: 'Works on any phone, tablet, or laptop. Redact a PDF right from your browser — no install, no app, no signup.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Type, title: '2. Type a Keyword', desc: 'Type the word or phrase you want to redact. Pick case-sensitive or whole-word mode. The tool searches every page for matches.' },
  { icon: FileDown, title: '3. Find & Redact, then Download', desc: 'Click Find & Redact. See how many matches were found. The tool draws black boxes on every match. Click Download to save the redacted PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF redaction tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Redact one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF redaction tool work?', a: 'The tool loads your PDF twice inside your browser. First it uses pdf.js to read the text on every page and find every match for your keyword (with its position and size). Then it uses pdf-lib to load the same PDF and draw a solid black rectangle on top of every match. The new PDF is saved for you to download. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text search and redaction happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy of your file saved anywhere. 100% private.' },
  { q: 'Does this tool really remove the text from the PDF?', a: 'No. This tool covers the matching text with a solid black rectangle drawn on top of the page. The text itself is still inside the PDF file. Anyone with a PDF editor can move or delete the black boxes and the text shows again. For true redaction that removes the text data from the file, use Adobe Acrobat. This tool is the easy, free way to visually hide text in a PDF.' },
  { q: 'Can I redact a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool searches the text layer inside a real PDF. If the PDF is just photos of pages, there is no text layer to search and no matches will be found. Run an OCR tool first to add a text layer, then use this redaction tool.' },
  { q: 'What is the difference between case-sensitive and whole-word modes?', a: 'By default the tool is case-insensitive (so "john" finds "John" and "JOHN"). Turn on case-sensitive to match only the exact case you typed. Turn on whole-word to match only the full word (so "john" matches "John" but not "Johnson"). Both options can be combined.' },
  { q: 'Will the redaction boxes line up exactly with the text?', a: 'Usually yes. The tool reads the exact position and size of each text item from the PDF and draws a black rectangle that covers it. In rare cases (custom fonts, unusual text spacing) the box may be slightly too small or too large. The tool adds a small padding to make sure the text is fully covered. You can preview the result by opening the downloaded PDF.' },
  { q: 'Can I redact a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then redact that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

interface RedactionRect {
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

// ─── Find all keyword matches in a flat text, return [start, end) offsets ───
function findKeywordMatches(flatStr: string, keyword: string, opts: { caseSensitive: boolean; wholeWord: boolean }): Array<{ start: number; end: number }> {
  const matches: Array<{ start: number; end: number }> = [];
  if (!keyword) return matches;
  const hay = opts.caseSensitive ? flatStr : flatStr.toLowerCase();
  const needle = opts.caseSensitive ? keyword : keyword.toLowerCase();
  let i = 0;
  while (i <= hay.length) {
    const idx = hay.indexOf(needle, i);
    if (idx === -1) break;
    // Whole-word check: char before and char after must not be a word char
    if (opts.wholeWord) {
      const before = idx > 0 ? hay[idx - 1] : ' ';
      const after = idx + needle.length < hay.length ? hay[idx + needle.length] : ' ';
      const isWordChar = (ch: string) => /\w/.test(ch);
      if (isWordChar(before) || isWordChar(after)) {
        i = idx + needle.length;
        continue;
      }
    }
    matches.push({ start: idx, end: idx + needle.length });
    i = idx + needle.length;
  }
  return matches;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfRedactClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [keyword, setKeyword] = useState<string>('');
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false);
  const [wholeWord, setWholeWord] = useState<boolean>(false);
  // Manual rectangles (page, x, y, w, h) added by the user via inputs.
  // These are drawn in addition to any keyword-matched rectangles at processing time.
  const [manualRects, setManualRects] = useState<RedactionRect[]>([]);
  const [newRect, setNewRect] = useState<{ page: string; x: string; y: string; w: string; h: string }>({ page: '1', x: '72', y: '72', w: '120', h: '20' });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [redactionCount, setRedactionCount] = useState<number>(0);
  const [pagesWithMatches, setPagesWithMatches] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Render first page of uploaded PDF to canvas (real preview) ───
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!pdfFile) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const buf = await pdfFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 220;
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
        // pdfjs failed to load or render — blank preview
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [pdfFile]);

  // Add a manual rectangle from the new-rect form inputs.
  const handleAddManualRect = useCallback(() => {
    const page = parseInt(newRect.page, 10);
    const x = parseFloat(newRect.x);
    const y = parseFloat(newRect.y);
    const w = parseFloat(newRect.w);
    const h = parseFloat(newRect.h);
    if (isNaN(page) || page < 1 || isNaN(x) || isNaN(y) || isNaN(w) || isNaN(h)) {
      setError('Type page, X, Y, W, H as numbers to add a redaction box.');
      return;
    }
    if (w <= 0 || h <= 0) {
      setError('Width and height must be greater than 0.');
      return;
    }
    setError(null);
    setManualRects((prev) => [
      ...prev,
      { pageIndex: page - 1, x, y, width: w, height: h },
    ]);
  }, [newRect]);

  const handleRemoveManualRect = useCallback((idx: number) => {
    setManualRects((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleClearAllManual = useCallback(() => {
    setManualRects([]);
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
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setRedactionCount(0);
    setPagesWithMatches(0);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPages(pdf.numPages);
      try { await pdf.cleanup(); } catch { /* ignore */ }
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
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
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

  // ─── Find & Redact (100% browser-based: pdf.js to find text, pdf-lib to draw boxes) ───
  const handleRedact = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!keyword.trim() && manualRects.length === 0) {
      setError('Type a word or phrase to redact, or add at least one manual redaction box.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setRedactionCount(0);
    setPagesWithMatches(0);

    try {
      // Start with the user-added manual rectangles — these are drawn unconditionally.
      const allRects: RedactionRect[] = [...manualRects];
      const manualPages = new Set(manualRects.map((r) => r.pageIndex));
      let pagesHit = manualPages.size;

      // ── Step 1: load with pdf.js and find every match position (only if a keyword is set) ──
      if (keyword.trim()) {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        setProgress(5);
        setProgressLabel('Reading PDF text...');
        const buf = await pdfFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const total = pdf.numPages;

        for (let i = 1; i <= total; i++) {
          setProgressLabel(`Searching page ${i} of ${total}...`);
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];

          // Build a flat string with offsets to find multi-item matches
          let flatStr = '';
          const offsets: Array<{ start: number; end: number }> = [];
          items.forEach((it) => {
            const s = it.str || '';
            offsets.push({ start: flatStr.length, end: flatStr.length + s.length });
            flatStr += s;
          });

          const matches = findKeywordMatches(flatStr, keyword, { caseSensitive, wholeWord });
          if (matches.length > 0 && !manualPages.has(i - 1)) {
            pagesHit += 1;
          } else if (matches.length > 0) {
            // already counted this page in manualPages
          }

          // For each match, find all items that overlap with it and redact them
          const matchedItemIndexes = new Set<number>();
          for (const m of matches) {
            for (let k = 0; k < items.length; k++) {
              const o = offsets[k];
              if (o.end > m.start && o.start < m.end) {
                matchedItemIndexes.add(k);
              }
            }
          }

          // Build rectangles for each matched item
          for (const k of matchedItemIndexes) {
            const it = items[k];
            if (!it.transform || it.transform.length < 6) continue;
            const tx = it.transform[4];
            const ty = it.transform[5];
            // Font height: use item.height if available, else compute from transform
            let fontHeight = it.height;
            if (!fontHeight || fontHeight <= 0) {
              fontHeight = Math.hypot(it.transform[2], it.transform[3]) || 10;
            }
            if (fontHeight <= 0) fontHeight = 10;
            // Descent estimate: ~25% of font height below baseline
            const descent = Math.max(fontHeight * 0.25, 1.5);
            // Padding for safe coverage
            const pad = 1.0;
            const rectX = tx - pad;
            const rectY = ty - descent - pad;
            const rectW = Math.max(it.width || 0, 4) + 2 * pad;
            const rectH = fontHeight + descent + 2 * pad;
            allRects.push({
              pageIndex: i - 1, // pdf-lib uses 0-based page index
              x: rectX,
              y: rectY,
              width: rectW,
              height: rectH,
            });
          }
          setProgress(Math.round((i / total) * 60));
          try { await page.cleanup(); } catch { /* ignore */ }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      }

      setRedactionCount(allRects.length);
      setPagesWithMatches(pagesHit);

      if (allRects.length === 0) {
        setError(`No matches found for "${keyword}". Try a different word, or turn off case-sensitive / whole-word mode.`);
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }

      // ── Step 2: load same PDF with pdf-lib and draw black rectangles ──
      setProgressLabel('Drawing redaction boxes...');
      setProgress(65);
      const { PDFDocument, rgb } = await import('pdf-lib');
      setProgress(75);
      const outBuf = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(outBuf, { ignoreEncryption: true });
      setProgress(82);
      const pages = doc.getPages();
      const blackColor = rgb(0, 0, 0);
      let drawn = 0;
      for (const rect of allRects) {
        const page = pages[rect.pageIndex];
        if (!page) continue;
        try {
          page.drawRectangle({
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            color: blackColor,
          });
          drawn += 1;
        } catch {
          // skip a bad rectangle, keep going
        }
      }
      setProgress(92);
      setProgressLabel('Saving redacted PDF...');
      const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      const outBuf2 = saved.slice().buffer;
      const blob = new Blob([outBuf2], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      resultBlobUrlRef.current = url;
      setResultBlobUrl(url);
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel(`Done. ${drawn} redaction${drawn === 1 ? '' : 's'} drawn on ${pagesHit} page${pagesHit === 1 ? '' : 's'}.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not redact that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, keyword, caseSensitive, wholeWord, manualRects]);

  // ─── Download redacted PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const a = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'document';
    a.href = resultBlobUrl;
    a.download = `${baseName}-redacted.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setPdfFile(null);
    setNumPages(null);
    setKeyword('');
    setCaseSensitive(false);
    setWholeWord(false);
    setManualRects([]);
    setNewRect({ page: '1', x: '72', y: '72', w: '120', h: '20' });
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setRedactionCount(0);
    setPagesWithMatches(0);
    setIsProcessing(false);
    setIsReading(false);
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-border/40 bg-muted/50">
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <Search className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-500" /> Find Any Word
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-600 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Free PDF Redaction
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Search any word or phrase in your PDF. Black out every match with a solid black rectangle on every page. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <EyeOff className="h-4 w-4" /> Start Redacting
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-muted/50 border-2 border-border text-foreground hover:bg-muted text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-border/40 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">100%</span>
                  <span className="text-[10px] text-muted-foreground/70">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">0</span>
                  <span className="text-[10px] text-muted-foreground/70">Uploads</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">$0</span>
                  <span className="text-[10px] text-muted-foreground/70">Cost Forever</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">A–Z</span>
                  <span className="text-[10px] text-muted-foreground/70">Match All Text</span>
                </div>
              </div>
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
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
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
                    {isReading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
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
                    <UploadCloud className="h-4 w-4" /> Select PDF files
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
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (compressor pattern: icon+title+Download row, stats grid, footer) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your redacted PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {redactionCount} redaction{redactionCount === 1 ? '' : 's'} across {pagesWithMatches} page{pagesWithMatches === 1 ? '' : 's'} · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Matches</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{redactionCount}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{pagesWithMatches}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 mb-0.5">New Size</div>
                          <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{formatBytes(resultSize)}</div>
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
                  <PdfToolNavRail activeHref="/pdf-redact/" />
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
                  {/* Persistent file input — always in DOM so post-upload "Add more" works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Redact PDF"
                    icon={<EyeOff className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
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
                    <div className="flex-1 flex flex-col gap-3">
                      <div className="group/card relative rounded-2xl bg-white dark:bg-slate-900 shadow-[0_10px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[300px] mx-auto">
                        <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-4" style={{ aspectRatio: '1/1.414', overflow: 'hidden' }}>
                          <canvas
                            ref={previewCanvasRef}
                            data-file-idx={0}
                            className="bg-white shadow-sm border border-slate-200 dark:border-slate-600"
                            style={{ maxWidth: '100%', maxHeight: '100%' }}
                          />
                          <button
                            type="button"
                            onClick={handleReset}
                            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                            aria-label={`Remove ${pdfFile.name}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                          </button>
                        </div>
                        <div className="px-4 py-3 text-center">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={pdfFile.name}>{pdfFile.name}</p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {formatBytes(pdfFile.size)}
                            {numPages != null ? ` · ${numPages} page${numPages === 1 ? '' : 's'}` : ''}
                          </p>
                        </div>
                      </div>
                      {/* List of manual rectangles */}
                      <div className="rounded-lg border border-border/40 bg-card p-3">
                        <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">
                          Redaction boxes ({manualRects.length})
                        </p>
                        {manualRects.length === 0 ? (
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            No manual boxes yet. Use "Add redaction box" on the right to draw a black box at exact coordinates.
                          </p>
                        ) : (
                          <ul className="space-y-1.5 max-h-[200px] overflow-y-auto">
                            {manualRects.map((r, idx) => (
                              <li key={idx} className="flex items-center gap-2 text-[10px] text-foreground bg-muted/30 rounded-md px-2 py-1">
                                <span className="font-mono text-muted-foreground shrink-0">#{idx + 1}</span>
                                <span className="font-mono tabular-nums">
                                  P{r.pageIndex + 1} · ({Math.round(r.x)}, {Math.round(r.y)}) · {Math.round(r.width)}×{Math.round(r.height)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveManualRect(idx)}
                                  className="ml-auto shrink-0 inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                  aria-label={`Remove box ${idx + 1}`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  }
                  rightPane={
                    <div className="w-full">
                      {/* Keyword search — bordered section */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <label htmlFor="redact-keyword" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Word or phrase to redact (optional)</label>
                        <Input
                          id="redact-keyword"
                          type="text"
                          value={keyword}
                          onChange={(e) => setKeyword(e.target.value)}
                          placeholder="e.g. John Smith, CONFIDENTIAL, 555-1234"
                          className="text-sm h-10"
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                        />
                        <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                          Leave empty to use only manual boxes below. Matching is case-insensitive by default.
                        </p>
                      </div>

                      {/* Match options — bordered section (checkboxes for independent toggles) */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Match options</span>
                        <div className="grid grid-cols-1 gap-2">
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={caseSensitive} onCheckedChange={(v) => setCaseSensitive(v === true)} aria-label="Case-sensitive matching" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Type className="h-3.5 w-3.5" /> Case-sensitive (match exact capital letters)</span>
                          </label>
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={wholeWord} onCheckedChange={(v) => setWholeWord(v === true)} aria-label="Whole word only" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Search className="h-3.5 w-3.5" /> Whole word only (skip partial matches)</span>
                          </label>
                        </div>
                      </div>

                      {/* Add redaction box — bordered section */}
                      <div className="py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Add redaction box</span>
                        <div className="grid grid-cols-5 gap-1.5">
                          <div>
                            <label htmlFor="new-rect-page" className="text-[10px] text-muted-foreground block mb-0.5">Page</label>
                            <Input
                              id="new-rect-page"
                              type="number"
                              min={1}
                              max={numPages ?? undefined}
                              value={newRect.page}
                              onChange={(e) => setNewRect((r) => ({ ...r, page: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-x" className="text-[10px] text-muted-foreground block mb-0.5">X</label>
                            <Input
                              id="new-rect-x"
                              type="number"
                              min={0}
                              value={newRect.x}
                              onChange={(e) => setNewRect((r) => ({ ...r, x: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-y" className="text-[10px] text-muted-foreground block mb-0.5">Y</label>
                            <Input
                              id="new-rect-y"
                              type="number"
                              min={0}
                              value={newRect.y}
                              onChange={(e) => setNewRect((r) => ({ ...r, y: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-w" className="text-[10px] text-muted-foreground block mb-0.5">W</label>
                            <Input
                              id="new-rect-w"
                              type="number"
                              min={1}
                              value={newRect.w}
                              onChange={(e) => setNewRect((r) => ({ ...r, w: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-h" className="text-[10px] text-muted-foreground block mb-0.5">H</label>
                            <Input
                              id="new-rect-h"
                              type="number"
                              min={1}
                              value={newRect.h}
                              onChange={(e) => setNewRect((r) => ({ ...r, h: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                          All values in points (1 pt = 1/72 inch). X/Y from bottom-left.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <PdfAddButton label="Add redaction box" onClick={handleAddManualRect} />
                          <button
                            type="button"
                            onClick={handleClearAllManual}
                            disabled={manualRects.length === 0}
                            className="inline-flex items-center justify-center gap-1.5 border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
                          >
                            <Eraser className="h-3.5 w-3.5" /> Clear all
                          </button>
                        </div>
                      </div>

                      {/* Error */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </div>
                  }
                  actionLabel="Apply Redaction"
                  onAction={handleRedact}
                  isProcessing={isProcessing}
                  actionDisabled={!pdfFile || (!keyword.trim() && manualRects.length === 0)}
                  progress={isProcessing ? progress : null}
                  actionHint={isProcessing && progressLabel ? progressLabel : 'Black boxes drawn over content — underlying text may still be selectable'}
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

        {!pdfFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Redaction Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Find every match, black out every box, see the count before you download. No signup, no watermark, no limits. 100% browser-based.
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
                Redact a PDF in 3 Steps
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
                Black Out Text for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From contracts to invoices — hide the text you do not want anyone to see.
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto">
              <a href="/pdf-compare/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Search className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compare</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Compare two PDFs</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-watermark/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Watermark</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Stamp text on every page</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-protect/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Lock className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Protect</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Add a password to a PDF</p>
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
              Ready to Black Out Text in Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Find every match. Black out every box. See the count before you download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <EyeOff className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compare/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compare</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
